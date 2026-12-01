import "server-only";
import { extractResumeText } from "@/lib/resume/extract";
import { sniffResume } from "@/lib/resume/file";

export async function extractJdFileText(
  bytes: Uint8Array,
  fileName: string,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (bytes.length === 0) return { ok: false, error: "The uploaded file is empty." };
  if (bytes.length > 5 * 1024 * 1024)
    return { ok: false, error: "Please upload a file under 5 MB." };

  const lowerName = fileName.toLowerCase();
  const sniffed = sniffResume(bytes);

  if (sniffed === "pdf" || lowerName.endsWith(".pdf")) {
    const extracted = await extractResumeText(bytes, "pdf");
    if (!extracted.ok) {
      return {
        ok: false,
        error: "Could not read the PDF text. Please ensure it is not scanned/image-only.",
      };
    }
    return { ok: true, text: extracted.text };
  }

  if (sniffed === "docx" || lowerName.endsWith(".docx")) {
    const extracted = await extractResumeText(bytes, "docx");
    if (!extracted.ok) {
      return { ok: false, error: "Could not read the Word document text." };
    }
    return { ok: true, text: extracted.text };
  }

  if (lowerName.endsWith(".txt") || lowerName.endsWith(".md") || lowerName.endsWith(".text")) {
    try {
      const text = new TextDecoder("utf-8").decode(bytes);
      return { ok: true, text };
    } catch {
      return { ok: false, error: "Could not read plain text file." };
    }
  }

  return {
    ok: false,
    error:
      "Unsupported file format. Please upload a PDF (.pdf), Word (.docx), or text (.txt) file.",
  };
}
