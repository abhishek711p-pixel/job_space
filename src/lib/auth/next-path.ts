/**
 * Where to go after sign in. Only paths inside this app are allowed, so a link
 * like /signin?next=https://evil.example can't send people off the site.
 */
export function safeNextPath(raw: string | string[] | null | undefined, fallback = "/"): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f]/.test(value) || value.startsWith("/signin")) return fallback;
  return value;
}

/** True when the user is in the middle of applying, so the sign in page shows the apply steps. */
export function isApplyPath(path: string): boolean {
  return /^\/jobs\/[^/?#]+\/apply(?:[/?#]|$)/.test(path);
}

export function signInHref(nextPath: string): string {
  return `/signin?next=${encodeURIComponent(nextPath)}`;
}
