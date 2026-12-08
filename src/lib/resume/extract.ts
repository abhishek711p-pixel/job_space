import "server-only";
import { Semaphore, withTimeout } from "@/lib/concurrency";
import { docxToText } from "@/lib/resume/docx";
import { ocrPdfText } from "@/lib/resume/ocr";
import { isReadableText } from "@/lib/resume/parse";
import { readPdfText } from "@/lib/resume/pdf";
import type { ResumeKind } from "@/lib/resume/file";

const parsing = new Semaphore(Number(process.env.RESUME_PARSE_CONCURRENCY) || 2);
// OCR is slow and memory hungry, so only one scan is read at a time.
const ocr = new Semaphore(1);
const WAIT_MS = 8_000;
const READ_MS = 10_000;
const OCR_WAIT_MS = 20_000;
const OCR_MS = 45_000;
const MAX_CHARS = 60_000;

type ExtractResult =
  { ok: true; text: string; ocr: boolean } | { ok: false; reason: "busy" | "unreadable" };

export async function extractResumeText(
  bytes: Uint8Array,
  kind: ResumeKind,
): Promise<ExtractResult> {
  if (kind === "docx") {
    const text = docxToText(bytes);
    return text
      ? { ok: true, text: text.slice(0, MAX_CHARS), ocr: false }
      : { ok: false, reason: "unreadable" };
  }

  let text: string;
  try {
    text = await withTimeout(
      parsing.run(() => readPdfText(bytes), WAIT_MS),
      WAIT_MS + READ_MS,
    );
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error && err.message === "BUSY" ? "busy" : "unreadable",
    };
  }
  if (isReadableText(text)) return { ok: true, text: text.slice(0, MAX_CHARS), ocr: false };

  // Little or no text: a scanned or photographed resume. Read the page images instead.
  try {
    const scanned = await withTimeout(
      ocr.run(() => ocrPdfText(bytes), OCR_WAIT_MS),
      OCR_WAIT_MS + OCR_MS,
    );
    if (isReadableText(scanned)) return { ok: true, text: scanned.slice(0, MAX_CHARS), ocr: true };
  } catch (err) {
    if (err instanceof Error && err.message === "BUSY") return { ok: false, reason: "busy" };
  }
  return { ok: true, text: text.slice(0, MAX_CHARS), ocr: false };
}
