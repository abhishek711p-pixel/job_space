export type OAuthProfile = {
  sub: string;
  email: string;
  name: string | null;
  /** The account picture, https only. */
  picture: string | null;
};

function readPicture(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 1000) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function readProfile(raw: unknown): OAuthProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sub = typeof r.sub === "string" ? r.sub.trim() : "";
  const email = typeof r.email === "string" ? r.email.trim().toLowerCase() : "";
  const verified = r.email_verified === true || r.email_verified === "true";
  if (!sub || sub.length > 255 || !email || email.length > 254 || !verified) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const name = typeof r.name === "string" && r.name.trim() ? r.name.trim().slice(0, 100) : null;
  return { sub, email, name, picture: readPicture(r.picture) };
}
