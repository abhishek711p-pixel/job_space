import { inflateRawSync } from "node:zlib";

const MAX_XML_BYTES = 8 * 1024 * 1024;

function readEntry(zip: Buffer, wanted: string): Buffer | null {
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;

  const count = zip.readUInt16LE(eocd + 10);
  let offset = zip.readUInt32LE(eocd + 16);

  for (let n = 0; n < count && offset + 46 <= zip.length; n++) {
    if (zip.readUInt32LE(offset) !== 0x02014b50) return null;
    const method = zip.readUInt16LE(offset + 10);
    const compressedSize = zip.readUInt32LE(offset + 20);
    const size = zip.readUInt32LE(offset + 24);
    const nameLength = zip.readUInt16LE(offset + 28);
    const extraLength = zip.readUInt16LE(offset + 30);
    const commentLength = zip.readUInt16LE(offset + 32);
    const localOffset = zip.readUInt32LE(offset + 42);
    const name = zip.toString("utf8", offset + 46, offset + 46 + nameLength);

    if (name === wanted) {
      if (size > MAX_XML_BYTES) return null;
      if (zip.readUInt32LE(localOffset) !== 0x04034b50) return null;
      const localName = zip.readUInt16LE(localOffset + 26);
      const localExtra = zip.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localName + localExtra;
      const data = zip.subarray(start, start + compressedSize);
      if (method === 0) return Buffer.from(data);
      if (method === 8) return inflateRawSync(data, { maxOutputLength: MAX_XML_BYTES });
      return null;
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

function paragraphsToText(xml: string): string {
  return xml
    .replace(/<w:tab\/>/g, " | ")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "");
}

function documentXmlToText(xml: string): string {
  const body = xml
    // Word keeps a second copy of text boxes for old readers.
    .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "")
    // One table row becomes one line, cells set apart with " | ".
    .replace(/<w:tr[ >][\s\S]*?<\/w:tr>/g, (row) => {
      const cells = row.match(/<w:tc[ >][\s\S]*?<\/w:tc>/g) ?? [];
      const text = cells
        .map((cell) => paragraphsToText(cell).replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join(" | ");
      return `${text}\n`;
    });
  return decodeEntities(paragraphsToText(body));
}

const HEADERS = ["word/header1.xml", "word/header2.xml", "word/header3.xml"];

export function docxToText(bytes: Uint8Array): string | null {
  const zip = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    const body = readEntry(zip, "word/document.xml");
    if (!body) return null;
    // Templates often put the name and contact details in the page header.
    const parts = [...HEADERS.map((name) => readEntry(zip, name)), body].filter((x) => x !== null);
    const text = parts.map((xml) => documentXmlToText(xml.toString("utf8"))).join("\n");
    // Links hidden behind words like "LinkedIn" live in the relationships file.
    const rels = readEntry(zip, "word/_rels/document.xml.rels")?.toString("utf8") ?? "";
    const links = [...rels.matchAll(/Target="(https?:\/\/[^"]+)"[^>]*TargetMode="External"/g)];
    return [text, ...links.map((m) => decodeEntities(m[1] ?? ""))].join("\n");
  } catch {
    return null;
  }
}
