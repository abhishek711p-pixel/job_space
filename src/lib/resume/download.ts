import { RESUME_MIME } from "@/lib/resume/file";

const ALLOWED_MIME = new Set<string>(Object.values(RESUME_MIME));

export function headerFileName(name: string): string {
  return (
    name
      .replace(/[^\w .()-]+/g, "")
      .slice(0, 100)
      .trim() || "resume"
  );
}

export function resumeResponse(
  file: { name: string; mime: string; bytes: Uint8Array },
  { inline = false }: { inline?: boolean } = {},
): Response {
  const mime = ALLOWED_MIME.has(file.mime) ? file.mime : "application/octet-stream";
  const show = inline && mime === RESUME_MIME.pdf ? "inline" : "attachment";
  const name = headerFileName(file.name);
  return new Response(Buffer.from(file.bytes), {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `${show}; filename="${name.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
