import "server-only";
import { Semaphore, withTimeout } from "@/lib/concurrency";
import { docxToText } from "@/lib/resume/docx";
import type { ResumeKind } from "@/lib/resume/file";

const parsing = new Semaphore(Number(process.env.RESUME_PARSE_CONCURRENCY) || 2);
const WAIT_MS = 8_000;
const READ_MS = 10_000;
const MAX_CHARS = 60_000;
const MAX_PAGES = 6;

type ExtractResult = { ok: true; text: string } | { ok: false; reason: "busy" | "unreadable" };

async function readPdf(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const pages = Math.min(pdf.numPages, MAX_PAGES);
  const lines: string[] = [];
  let size = 0;
  for (let p = 1; p <= pages && size < MAX_CHARS; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    let line = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      line += item.str;
      if (item.hasEOL) {
        lines.push(line);
        size += line.length + 1;
        line = "";
      }
    }
    if (line) lines.push(line);
  }
  if (lines.length > 0) return lines.join("\n");
  const { text } = await extractText(new Uint8Array(bytes), { mergePages: true });
  return text;
}

export async function extractResumeText(
  bytes: Uint8Array,
  kind: ResumeKind,
): Promise<ExtractResult> {
  if (kind === "docx") {
    const text = docxToText(bytes);
    return text
      ? { ok: true, text: text.slice(0, MAX_CHARS) }
      : { ok: false, reason: "unreadable" };
  }

  try {
    const text = await withTimeout(
      parsing.run(() => readPdf(bytes), WAIT_MS),
      WAIT_MS + READ_MS,
    );
    return { ok: true, text: text.slice(0, MAX_CHARS) };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error && err.message === "BUSY" ? "busy" : "unreadable",
    };
  }
}
