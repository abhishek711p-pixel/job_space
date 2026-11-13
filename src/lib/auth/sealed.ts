import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Small signed values for short lived cookies (OAuth state, a pending Google or
 * LinkedIn sign in). base64url(JSON).base64url(HMAC-SHA256). Signed, not encrypted:
 * keep secrets out of what you seal.
 */

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function seal(
  data: unknown,
  secret: string,
  ttlSeconds: number,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  const body = Buffer.from(JSON.stringify({ d: data, exp: nowSeconds + ttlSeconds })).toString(
    "base64url",
  );
  return `${body}.${sign(body, secret)}`;
}

export function unseal(
  token: string | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): unknown {
  if (!token || token.length > 4000) return null;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      d?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.exp !== "number" || parsed.exp <= nowSeconds) return null;
    return parsed.d ?? null;
  } catch {
    return null;
  }
}
