/** Upload checks for resumes and LinkedIn PDFs. Pure, unit tested. */

export const RESUME_MAX_BYTES = 2 * 1024 * 1024;

export type ResumeKind = "pdf" | "docx";

export const RESUME_MIME: Record<ResumeKind, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** Looks at the bytes, not the file name. */
export function sniffResume(bytes: Uint8Array): ResumeKind | null {
  if (bytes.length >= 5 && String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-") return "pdf";
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return "docx";
  }
  return null;
}

export type ResumeFileCheck = { ok: true; kind: ResumeKind } | { ok: false; error: string };

export function checkResumeFile(
  bytes: Uint8Array,
  size: number,
  allow: ResumeKind[],
): ResumeFileCheck {
  if (size === 0) return { ok: false, error: "That file is empty." };
  if (size > RESUME_MAX_BYTES) return { ok: false, error: "Keep the file under 2 MB." };
  const kind = sniffResume(bytes);
  if (!kind || !allow.includes(kind)) {
    return {
      ok: false,
      error: allow.includes("docx")
        ? "Upload a PDF or Word (.docx) file."
        : "Upload the PDF you saved from LinkedIn.",
    };
  }
  return { ok: true, kind };
}

/** A file name safe to store and show. */
export function cleanFileName(name: string, kind: ResumeKind): string {
  const base = name
    .replace(/\.[^.]+$/, "")
    .replace(/[^\w .()-]+/g, "")
    .replace(/^[.\s]+/, "")
    .trim()
    .slice(0, 80);
  return `${base || "resume"}.${kind}`;
}
