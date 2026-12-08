import { createRequire } from "node:module";
import path from "node:path";
import { deflateSync } from "node:zlib";

/**
 * OCR for scanned resumes: PDFs whose pages are pictures of text, with no text layer.
 * Each page's largest embedded image is read with Tesseract (WebAssembly, runs on our
 * server, no outside service). Pages drawn as vector shapes with no image are not
 * covered; those resumes still need a text PDF or Word file.
 */

const MAX_PAGES = 3;
// Images smaller than this are logos or icons, not a scanned page.
const MIN_PAGE_PIXELS = 400 * 400;

type PageImage = { data: Uint8ClampedArray; width: number; height: number; channels: 1 | 3 | 4 };

// Tesseract reads best at about 300 DPI, roughly 2,400 pixels across an A4 page. Phone
// scans and 150 DPI scans are enlarged to that before reading.
const TARGET_WIDTH = 2400;

/** One grey value per pixel. */
function grey(img: PageImage): Uint8Array {
  const { width, height, channels, data } = img;
  const out = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * channels;
    out[p] =
      channels === 1
        ? (data[i] ?? 0)
        : Math.round(
            0.299 * (data[i] ?? 0) + 0.587 * (data[i + 1] ?? 0) + 0.114 * (data[i + 2] ?? 0),
          );
  }
  return out;
}

/** Bilinear enlargement of a grey image. */
function enlarge(src: Uint8Array, w: number, h: number, scale: number) {
  const W = Math.round(w * scale);
  const H = Math.round(h * scale);
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = Math.min(h - 1, y / scale);
    const y0 = Math.floor(fy);
    const y1 = Math.min(h - 1, y0 + 1);
    const dy = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(w - 1, x / scale);
      const x0 = Math.floor(fx);
      const x1 = Math.min(w - 1, x0 + 1);
      const dx = fx - x0;
      const top = (src[y0 * w + x0] ?? 0) * (1 - dx) + (src[y0 * w + x1] ?? 0) * dx;
      const bottom = (src[y1 * w + x0] ?? 0) * (1 - dx) + (src[y1 * w + x1] ?? 0) * dx;
      out[y * W + x] = Math.round(top * (1 - dy) + bottom * dy);
    }
  }
  return { pixels: out, width: W, height: H };
}

/** Grey 8-bit PNG of a decoded page image, enlarged when it is low resolution. */
function toGreyPng(img: PageImage): Buffer {
  let pixels = grey(img);
  let { width, height } = img;
  if (width < TARGET_WIDTH * 0.75) {
    ({ pixels, width, height } = enlarge(pixels, width, height, TARGET_WIDTH / width));
  }
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width + 1);
    raw[row] = 0; // PNG filter type: none
    raw.set(pixels.subarray(y * width, (y + 1) * width), row + 1);
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = (crcTable[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, body: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    const typed = Buffer.concat([Buffer.from(type, "ascii"), body]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(typed));
    return Buffer.concat([len, typed, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 0; // colour type: greyscale
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** The scanned page images of a PDF, largest image per page. */
async function pageImages(bytes: Uint8Array): Promise<PageImage[]> {
  const { extractImages, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const out: PageImage[] = [];
  for (let p = 1; p <= Math.min(pdf.numPages, MAX_PAGES); p++) {
    const images = await extractImages(pdf, p).catch(() => []);
    const largest = images.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (largest && largest.width * largest.height >= MIN_PAGE_PIXELS) out.push(largest);
  }
  return out;
}

/** The English model ships in an npm package so OCR never downloads anything at runtime. */
function langPath(): string {
  const require = createRequire(import.meta.url);
  return path.join(
    path.dirname(require.resolve("@tesseract.js-data/eng/package.json")),
    "4.0.0_best_int",
  );
}

/** Text of a scanned PDF, page by page. Empty when the PDF has no page images. */
export async function ocrPdfText(bytes: Uint8Array): Promise<string> {
  const images = await pageImages(bytes);
  if (images.length === 0) return "";
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    langPath: langPath(),
    gzip: true,
    cacheMethod: "none",
  });
  try {
    // Automatic layout analysis, so a sidebar and a main column are read one after the
    // other instead of line by line across the page.
    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO, preserve_interword_spaces: "1" });
    const pages: string[] = [];
    for (const img of images) {
      const { data } = await worker.recognize(toGreyPng(img), {}, { text: true, blocks: true });
      const lines = (data.blocks ?? []).flatMap((block) =>
        block.paragraphs.flatMap((para) =>
          para.lines.map((line) => ({ text: line.text.trim(), ...line.bbox })),
        ),
      );
      pages.push(cleanOcrText(lines.length > 0 ? joinRows(lines).join("\n") : data.text));
    }
    return pages.join("\n");
  } finally {
    await worker.terminate();
  }
}

type OcrLine = { text: string; x0: number; y0: number; x1: number; y1: number };

const DATE_ONLY_RE =
  /^[(\s]*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*['’]?\s*\d{2,4}|\d{1,2}[/.-]\d{2,4}|(?:19|20)\d{2}|summer|winter|spring|fall|autumn)[\s\d'’]*(?:\s*[-–—~]+\s*|\s+to\s+)?(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*['’]?\s*\d{2,4}|\d{1,2}[/.-]\d{2,4}|(?:19|20)\d{2}|present|current|now|ongoing|till date|today)?[)\s]*$/i;

/**
 * Lines in Tesseract's reading order, except that a date standing alone at the right of the
 * page (laid out apart from its row, so Tesseract reads it as a separate column) is put
 * back at the end of the row it sits on: "CRED, Bengaluru | Sep 2022 – Present".
 */
function joinRows(lines: OcrLine[]): string[] {
  const used = new Set<OcrLine>();
  const extra = new Map<OcrLine, string[]>();
  for (const line of lines) {
    if (!DATE_ONLY_RE.test(line.text)) continue;
    const mid = (line.y0 + line.y1) / 2;
    const row = lines
      .filter(
        (m) =>
          m !== line &&
          !used.has(m) &&
          m.x1 < line.x0 &&
          m.y0 <= mid &&
          mid <= m.y1 &&
          !DATE_ONLY_RE.test(m.text),
      )
      .sort((a, b) => b.x1 - a.x1)[0];
    if (!row) continue;
    used.add(line);
    extra.set(row, [...(extra.get(row) ?? []), line.text]);
  }
  return lines
    .filter((l) => !used.has(l) && l.text)
    .map((l) => [l.text, ...(extra.get(l) ?? [])].join(" | "));
}

/**
 * Fixes the marks OCR gets wrong in almost every scanned resume: bullets read as "+", "e"
 * or "«", runs of dashes in date ranges ("Jan 2023 —- Jun 2023"), and "AI" read as "Al"
 * after a name ("Sarvam Al").
 */
export function cleanOcrText(text: string): string {
  return (
    text
      .replace(/^[ \t]*(?:[+«»°*©®]|e(?=\s+[A-Z]))[ \t]+/gm, "• ")
      .replace(/\s*[-–—]{2,}\s*/g, " – ")
      .replace(/(?<=\b[A-Z][A-Za-z]+\s)Al\b/g, "AI")
      // "Karthik lyer", "Photoshop, lllustrator": a capital I read as a small l, which
      // almost never starts an English word before another consonant.
      .replace(/(?<=\b[A-Z][a-z]+,?\s)l(?=[bcdfghjklmnpqrstvwxyz][a-z]{1,10}\b)/g, "I")
      // A column rule or separator read as a brace or bracket: "Engineer { PhonePe".
      .replace(/(?<=\S)\s+[{}[\]]\s+(?=\S)/g, " | ")
      .replace(/[ \t]{3,}/g, " | ")
  );
}
