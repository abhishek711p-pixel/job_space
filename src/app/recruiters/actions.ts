"use server";

import { prismaRead as prisma } from "@/lib/db";
import { clientIp } from "@/lib/client-ip";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import { SAMPLE_PASSPORT } from "@/lib/passport/sample";

export type VerifyResult =
  | {
      ok: true;
      sample: boolean;
      hunterId: string;
      name: string;
      track: string;
      level: number;
      score: number;
      validTo: string;
      valid: boolean;
    }
  | { ok: false; message: string };

/** HNT, two letter track, two digit year, four digit number. See makeHunterId. */
const HUNTER_ID = /^HNT-[A-Z]{2}-\d{2}-\d{4}$/;

function istDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/** Checks a Hunter ID is a real passport. Public, so it is rate limited per IP. */
export async function verifyHunterIdAction(raw: string): Promise<VerifyResult> {
  const id = String(raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  if (!HUNTER_ID.test(id)) {
    return { ok: false, message: "Hunter IDs look like HNT-FE-26-1048." };
  }

  if (id === SAMPLE_PASSPORT.hunterId) {
    const s = SAMPLE_PASSPORT;
    return {
      ok: true,
      sample: true,
      hunterId: s.hunterId,
      name: s.name,
      track: s.track,
      level: s.level,
      score: s.score,
      validTo: s.validTo,
      valid: true,
    };
  }

  const limit = await hitRateLimit(`verify:ip:${await clientIp()}`, LIMITS.verifyPerIp);
  if (!limit.ok)
    return { ok: false, message: `Too many checks. ${retryText(limit.retryInSeconds)}` };

  const passport = await prisma.passport.findUnique({
    where: { hunterId: id },
    select: {
      hunterId: true,
      track: true,
      level: true,
      score: true,
      validTo: true,
      user: { select: { name: true } },
    },
  });
  if (!passport) return { ok: false, message: "No passport has this Hunter ID." };

  return {
    ok: true,
    sample: false,
    hunterId: passport.hunterId,
    name: passport.user.name ?? "Name not added",
    track: passport.track,
    level: passport.level,
    score: passport.score,
    validTo: istDate(passport.validTo),
    valid: passport.validTo.getTime() > Date.now(),
  };
}
