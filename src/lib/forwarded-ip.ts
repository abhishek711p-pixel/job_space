// Proxies append to X-Forwarded-For, so the real client is `trustedHops` entries from the right; anything further left can be forged.
export function pickForwardedIp(
  xff: string | null | undefined,
  trustedHops: number,
): string | null {
  if (!xff || trustedHops < 1) return null;
  const parts = xff
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  return parts[Math.max(0, parts.length - trustedHops)] ?? null;
}
