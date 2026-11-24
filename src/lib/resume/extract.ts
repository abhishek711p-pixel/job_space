import "server-only";
import { Semaphore, withTimeout } from "@/lib/concurrency";
import { docxToText } from "@/lib/resume/docx";
import { readPdfText } from "@/lib/resume/pdf";
import type { ResumeKind } from "@/lib/resume/file";

const parsing = new Semaphore(Number(process.env.RESUME_PARSE_CONCURRENCY) || 2);
const WAIT_MS = 8_000;
const READ_MS = 10_000;
const MAX_CHARS = 60_000;

type ExtractResult = { ok: true; text: string } | { ok: false; reason: "busy" | "unreadable" };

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
      parsing.run(() => readPdfText(bytes), WAIT_MS),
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
