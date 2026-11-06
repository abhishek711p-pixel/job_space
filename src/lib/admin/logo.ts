/**
 * Company logo checks. The file type is read from the bytes, not trusted from the
 * browser. SVG is not accepted: it can carry scripts.
 */

export const LOGO_MAX_BYTES = 512 * 1024;
export const LOGO_ACCEPT = "image/png,image/jpeg,image/webp";

export type LogoMime = "image/png" | "image/jpeg" | "image/webp";

export function sniffImageType(bytes: Uint8Array): LogoMime | null {
  const at = (i: number) => bytes[i];
  if (
    bytes.length >= 8 &&
    at(0) === 0x89 &&
    at(1) === 0x50 &&
    at(2) === 0x4e &&
    at(3) === 0x47 &&
    at(4) === 0x0d &&
    at(5) === 0x0a &&
    at(6) === 0x1a &&
    at(7) === 0x0a
  ) {
    return "image/png";
  }
  if (bytes.length >= 3 && at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "image/jpeg";
  if (
    bytes.length >= 12 &&
    at(0) === 0x52 &&
    at(1) === 0x49 &&
    at(2) === 0x46 &&
    at(3) === 0x46 &&
    at(8) === 0x57 &&
    at(9) === 0x45 &&
    at(10) === 0x42 &&
    at(11) === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export type LogoCheck = { ok: true; mime: LogoMime } | { ok: false; error: string };

export function checkLogo(bytes: Uint8Array): LogoCheck {
  if (bytes.length === 0) return { ok: false, error: "That file is empty." };
  if (bytes.length > LOGO_MAX_BYTES) {
    return { ok: false, error: "Logo must be 512 KB or smaller. Try a smaller PNG or WEBP." };
  }
  const mime = sniffImageType(bytes);
  if (!mime) return { ok: false, error: "Use a PNG, JPG or WEBP image." };
  return { ok: true, mime };
}

/** Public URL for an uploaded logo. The version busts browser and CDN caches on change. */
export function companyLogoPath(companyId: string, updatedAt: Date): string {
  return `/api/companies/${encodeURIComponent(companyId)}/logo?v=${updatedAt.getTime().toString(36)}`;
}
