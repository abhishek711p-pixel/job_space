import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { sessionSecret } from "@/lib/env";

/**
 * A passport's public link is its Passport ID plus a signature, so the link can be
 * shared but not guessed: Passport IDs follow a pattern, and walking through them must
 * not show anyone else's passport.
 */
function signature(hunterId: string): string {
  return createHmac("sha256", sessionSecret)
    .update(`passport-share:${hunterId}`)
    .digest("base64url")
    .slice(0, 16);
}

export function passportSharePath(hunterId: string): string {
  return `/p/${hunterId}.${signature(hunterId)}`;
}

/** The Passport ID a share token stands for, or null when it was not issued by us. */
export function readPassportShareToken(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0 || token.length > 80) return null;
  const hunterId = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(signature(hunterId));
  return given.length === expected.length && timingSafeEqual(given, expected) ? hunterId : null;
}
