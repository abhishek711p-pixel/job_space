import "server-only";
import { Semaphore, withTimeout } from "@/lib/concurrency";
import { docxToText } from "@/lib/resume/docx";
import type { ResumeKind } from "@/lib/resume/file";

/** PDFs read at the same time in one server. Reading is CPU heavy. */
const parsing = new Semaphore(Number(process.env.RESUME_PARSE_CONCURRENCY) || 2);
/** Longest we wait for a free slot, then for the read itself. */
const WAIT_MS = 8_000;
const READ_MS = 10_000;
/** More text than this is not a resume; it also bounds the parser's work. */
const MAX_CHARS = 60_000;
const MAX_PAGES = 6;

export type ExtractResult =
  { ok: true; text: string } | { ok: false; reason: "busy" | "unreadable" };

async function readPdf(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  // pdf.js takes ownership of the buffer, so give it a copy.
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const pages = Math.min(pdf.numPages, MAX_PAGES);
  const lines: string[] = [];
  let size = 0;
  for (let p = 1; p <= pages && size < MAX_CHARS; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    // Rebuild lines from positioned text: a new line when the item says so.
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

/**
 * Plain text from a resume file. "unreadable" covers scanned PDFs (pictures of
 * text), password protected files and files that take too long; "busy" means the
 * server is already reading as many files as it should.
 */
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
    // The slot stays taken until pdf.js really finishes, even if the learner has
    // already been told it took too long, so slow files can't pile up.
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
