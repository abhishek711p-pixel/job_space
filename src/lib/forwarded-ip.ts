/**
 * The visitor's IP from X-Forwarded-For.
 *
 * Every proxy appends the address it received the request from, so only the last
 * `trustedHops` entries were written by our own infrastructure. Anything before
 * them came from the visitor and can be made up, which would let one person look
 * like thousands and slip past the per-IP limits on sign in codes.
 *
 * AWS load balancer alone: 1. CloudFront in front of the load balancer: 2.
 * 0 ignores the header (server reached directly, nothing trustworthy to read).
 */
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
  // The entry our outermost trusted proxy appended is the real visitor.
  return parts[Math.max(0, parts.length - trustedHops)] ?? null;
}
