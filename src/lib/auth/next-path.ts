export function safeNextPath(raw: string | string[] | null | undefined, fallback = "/"): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f]/.test(value) || value.startsWith("/signin")) return fallback;
  return value;
}

export function isApplyPath(path: string): boolean {
  return /^\/jobs\/[^/?#]+\/apply(?:[/?#]|$)/.test(path);
}

export function signInHref(nextPath: string): string {
  return `/signin?next=${encodeURIComponent(nextPath)}`;
}
