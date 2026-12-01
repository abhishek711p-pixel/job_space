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
  if (!nextPath || nextPath === "/") return "/signin";
  return `/signin?next=${encodeURIComponent(nextPath)}`;
}

export function compactNextQuery(nextPath: string, defaultPath: string): string {
  if (!nextPath || nextPath === defaultPath) return "";
  const encoded = /[?&#=]/.test(nextPath) ? encodeURIComponent(nextPath) : nextPath;
  return `?next=${encoded}`;
}
