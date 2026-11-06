import "server-only";
import { docxToText } from "@/lib/resume/docx";
import type { ResumeKind } from "@/lib/resume/file";

/**
 * Plain text from a resume file. Returns "" when nothing can be read, for example
 * a scanned PDF (pictures of text) or a password protected file.
 */
export async function extractResumeText(bytes: Uint8Array, kind: ResumeKind): Promise<string> {
  if (kind === "docx") return docxToText(bytes) ?? "";

  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    // pdf.js takes ownership of the buffer, so give it a copy.
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const pages = Math.min(pdf.numPages, 6);
    const lines: string[] = [];
    for (let p = 1; p <= pages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      // Rebuild lines from positioned text: a new line when the item says so.
      let line = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        line += item.str;
        if (item.hasEOL) {
          lines.push(line);
          line = "";
        }
      }
      if (line) lines.push(line);
    }
    if (lines.length > 0) return lines.join("\n");
    const { text } = await extractText(new Uint8Array(bytes), { mergePages: true });
    return text;
  } catch {
    return "";
  }
}
