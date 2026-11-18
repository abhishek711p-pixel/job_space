import { describe, expect, it } from "vitest";
import { headerFileName, resumeResponse } from "@/lib/resume/download";
import { RESUME_MIME } from "@/lib/resume/file";

const pdf = { name: "Aarav CV.pdf", mime: RESUME_MIME.pdf, bytes: new Uint8Array([37, 80]) };

describe("headerFileName", () => {
  it("keeps plain names and strips header breaking characters", () => {
    expect(headerFileName("Aarav Shah (CV).pdf")).toBe("Aarav Shah (CV).pdf");
    expect(headerFileName('a"\r\nSet-Cookie: x=1.pdf')).toBe("aSet-Cookie x1.pdf");
    expect(headerFileName("???")).toBe("resume");
  });
});

describe("resumeResponse", () => {
  it("shows a PDF inline only when asked", () => {
    expect(resumeResponse(pdf, { inline: true }).headers.get("Content-Disposition")).toMatch(
      /^inline;/,
    );
    expect(resumeResponse(pdf).headers.get("Content-Disposition")).toMatch(/^attachment;/);
  });

  it("always downloads a Word file", () => {
    const docx = { ...pdf, name: "cv.docx", mime: RESUME_MIME.docx };
    expect(resumeResponse(docx, { inline: true }).headers.get("Content-Disposition")).toMatch(
      /^attachment;/,
    );
  });

  it("never serves an unexpected type and is never cached", () => {
    const odd = resumeResponse({ ...pdf, mime: "text/html" }, { inline: true });
    expect(odd.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(odd.headers.get("Content-Disposition")).toMatch(/^attachment;/);
    expect(odd.headers.get("Cache-Control")).toBe("private, no-store");
    expect(odd.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
