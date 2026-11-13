export type OAuthProfile = { sub: string; email: string; name: string | null };

/**
 * Checks a Google or LinkedIn userinfo response. Only a verified email is
 * accepted, because the email is what links the sign in to an account.
 */
export function readProfile(raw: unknown): OAuthProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sub = typeof r.sub === "string" ? r.sub.trim() : "";
  const email = typeof r.email === "string" ? r.email.trim().toLowerCase() : "";
  const verified = r.email_verified === true || r.email_verified === "true";
  if (!sub || sub.length > 255 || !email || email.length > 254 || !verified) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const name = typeof r.name === "string" && r.name.trim() ? r.name.trim().slice(0, 100) : null;
  return { sub, email, name };
}
