import { inflateRawSync } from "node:zlib";

const MAX_XML_BYTES = 8 * 1024 * 1024;

type ZipEntry = { name: string; read: () => Buffer | null };

/** Lists the files in a .docx (a zip) without unpacking anything it doesn't need. */
function zipEntries(zip: Buffer): ZipEntry[] {
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return [];

  const count = zip.readUInt16LE(eocd + 10);
  let offset = zip.readUInt32LE(eocd + 16);
  const entries: ZipEntry[] = [];

  for (let n = 0; n < count && offset + 46 <= zip.length; n++) {
    if (zip.readUInt32LE(offset) !== 0x02014b50) break;
    const method = zip.readUInt16LE(offset + 10);
    const compressedSize = zip.readUInt32LE(offset + 20);
    const size = zip.readUInt32LE(offset + 24);
    const nameLength = zip.readUInt16LE(offset + 28);
    const extraLength = zip.readUInt16LE(offset + 30);
    const commentLength = zip.readUInt16LE(offset + 32);
    const localOffset = zip.readUInt32LE(offset + 42);
    const name = zip.toString("utf8", offset + 46, offset + 46 + nameLength);

    entries.push({
      name,
      read: () => {
        if (size > MAX_XML_BYTES) return null;
        if (zip.readUInt32LE(localOffset) !== 0x04034b50) return null;
        const localName = zip.readUInt16LE(localOffset + 26);
        const localExtra = zip.readUInt16LE(localOffset + 28);
        const start = localOffset + 30 + localName + localExtra;
        const data = zip.subarray(start, start + compressedSize);
        if (method === 0) return Buffer.from(data);
        if (method === 8) return inflateRawSync(data, { maxOutputLength: MAX_XML_BYTES });
        return null;
      },
    });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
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

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Relationship id -> external link, whatever order Word or Google Docs wrote the attributes in. */
function externalLinks(relsXml: string): Map<string, string> {
  const links = new Map<string, string>();
  for (const tag of relsXml.match(/<Relationship\b[^>]*>/g) ?? []) {
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
    if (attr("TargetMode") !== "External" || !/hyperlink$/.test(attr("Type"))) continue;
    const target = decodeEntities(attr("Target")).trim();
    if (/^(?:https?:\/\/|www\.)/i.test(target)) links.set(attr("Id"), target);
  }
  return links;
}

const sameLink = (a: string, b: string) => {
  const key = (u: string) =>
    u
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/+$/, "");
  return key(a) === key(b);
};

/** A plain paragraph holding one line of text, so later steps treat it like any other. */
const asParagraph = (line: string) => `<w:p><w:r><w:t>${escapeXml(line)}</w:t></w:r></w:p>`;

function runText(xml: string): string {
  return decodeEntities(
    xml
      .replace(/<w:tab\/>/g, " | ")
      .replace(/<w:(?:br|cr)\b[^>]*\/>/g, "\n")
      .replace(/<w:noBreakHyphen\/>/g, "-")
      .replace(/<[^>]+>/g, ""),
  );
}

function paragraphLines(xml: string): string[] {
  return (
    (xml.match(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g) ?? [])
      .flatMap((p) => runText(p).split("\n"))
      // Runs of spaces are kept: a wide gap is how letter-spaced names mark a new word.
      .map((l) => l.replace(/\t/g, " ").trim())
      .filter(Boolean)
  );
}

/**
 * Tables are either data (an education grid: one fact per cell) or page layout (a
 * sidebar next to the main column, each cell holding many paragraphs). A data row stays
 * one line with " | " between cells. A layout row is read cell by cell, paragraph by
 * paragraph, so a sidebar and the main column never run into one long line.
 */
function flattenTable(tableXml: string): string {
  const rows = tableXml.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) ?? [];
  const out: string[] = [];
  for (const row of rows) {
    const cells = (row.match(/<w:tc[ >][\s\S]*?<\/w:tc>/g) ?? []).map(paragraphLines);
    const layout = cells.some((lines) => lines.length >= 3);
    if (layout) out.push(...cells.flat());
    else {
      const line = cells
        .map((lines) => lines.join(" "))
        .filter(Boolean)
        .join(" | ");
      if (line) out.push(line);
    }
  }
  return out.map(asParagraph).join("");
}

/** Turns one Word part (body, header or footer) into lines of text. */
function partToLines(xml: string, links: Map<string, string>): string[] {
  let body = xml
    // Word keeps a second copy of text boxes for old readers.
    .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "")
    // Tracked deletions are not part of the resume.
    .replace(/<w:del\b[^>]*>[\s\S]*?<\/w:del>/g, "")
    .replace(/<w:delText\b[^>]*>[\s\S]*?<\/w:delText>/g, "")
    // Field codes: keep the address of a HYPERLINK field, drop the rest (PAGE, TOC, ...).
    .replace(/<w:instrText\b[^>]*>([\s\S]*?)<\/w:instrText>/g, (_, code: string) => {
      const target = decodeEntities(code).match(/HYPERLINK\s+"([^"]+)"/)?.[1];
      return target && /^(?:https?:\/\/|www\.)/i.test(target)
        ? `<w:t xml:space="preserve">${escapeXml(target)} </w:t>`
        : "";
    })
    // A link hidden behind words ("LinkedIn", "GitHub") keeps its address right next to them.
    .replace(
      /<w:hyperlink\b([^>]*)>([\s\S]*?)<\/w:hyperlink>/g,
      (all, attrs: string, inner: string) => {
        const id = attrs.match(/r:id="([^"]+)"/)?.[1];
        const target = id ? links.get(id) : undefined;
        if (!target) return inner;
        const shown = runText(inner).trim();
        return sameLink(shown, target) || shown.includes(target)
          ? inner
          : `${inner}<w:r><w:t xml:space="preserve"> ${escapeXml(target)}</w:t></w:r>`;
      },
    );

  // Innermost tables first, so a table inside a table cell is flattened before its parent.
  const innermost = /<w:tbl>(?:(?!<w:tbl>)[\s\S])*?<\/w:tbl>/;
  for (let guard = 0; guard < 200 && innermost.test(body); guard++) {
    body = body.replace(innermost, flattenTable);
  }
  return paragraphLines(body);
}

const partOrder = (prefix: string) => (a: ZipEntry, b: ZipEntry) =>
  Number(a.name.slice(prefix.length).match(/\d+/)?.[0] ?? 0) -
  Number(b.name.slice(prefix.length).match(/\d+/)?.[0] ?? 0);

export function docxToText(bytes: Uint8Array): string | null {
  const zip = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    const entries = zipEntries(zip);
    const byName = new Map(entries.map((e) => [e.name, e]));
    const body = byName.get("word/document.xml");
    if (!body) return null;

    const read = (entry: ZipEntry): string[] => {
      const xml = entry.read()?.toString("utf8");
      if (!xml) return [];
      const relsName = entry.name.replace(/^word\//, "word/_rels/") + ".rels";
      const rels = byName.get(relsName)?.read()?.toString("utf8") ?? "";
      return partToLines(xml, externalLinks(rels));
    };

    // Templates often put the name and contact details in the page header, and some put
    // links or the phone number in the footer.
    const headers = entries
      .filter((e) => /^word\/header\d*\.xml$/.test(e.name))
      .sort(partOrder("word/header"));
    const footers = entries
      .filter((e) => /^word\/footer\d*\.xml$/.test(e.name))
      .sort(partOrder("word/footer"));

    const seen = new Set<string>();
    const lines: string[] = [];
    for (const part of [...headers, body, ...footers]) {
      for (const line of read(part)) {
        // The same header often repeats for first, even and odd pages.
        const key = `${part.name.startsWith("word/document") ? "b" : "h"}:${line}`;
        if (part.name !== "word/document.xml" && seen.has(key)) continue;
        seen.add(key);
        lines.push(line);
      }
    }
    return lines.join("\n");
  } catch {
    return null;
  }
}
