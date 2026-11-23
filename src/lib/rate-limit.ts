import "server-only";
import { prisma } from "@/lib/db";

export type RateLimitResult = { ok: true } | { ok: false; retryInSeconds: number };

/** Named limits, so every caller uses the same numbers. */
export const LIMITS = {
  /** Sign in codes asked for from one IP. Stops bots running up the SMS bill. */
  otpSendPerIp: { limit: 20, windowSeconds: 60 * 60 },
  /** Code checks from one IP, across all numbers. */
  otpVerifyPerIp: { limit: 60, windowSeconds: 60 * 60 },
  resumeUploadPerUser: { limit: 10, windowSeconds: 60 * 60 },
  bookingPerUser: { limit: 10, windowSeconds: 60 * 60 },
  emailPerUser: { limit: 5, windowSeconds: 60 * 60 },
  /** Passport checks on the recruiters page. Stops scraping Hunter IDs. */
  verifyPerIp: { limit: 60, windowSeconds: 60 * 60 },
  /** Admin password tries from one IP. */
  adminLoginPerIp: { limit: 10, windowSeconds: 15 * 60 },
  /** Google and LinkedIn sign in starts from one IP. */
  oauthStartPerIp: { limit: 30, windowSeconds: 60 * 60 },
  /** Application sends per learner. Passports cap the real number; this stops hammering. */
  applyPerUser: { limit: 30, windowSeconds: 60 * 60 },
  /** Coding profile saves per learner; each one may send them to LineupX. */
  codingSavePerUser: { limit: 20, windowSeconds: 60 * 60 },
  /** LineupX test link requests per booking, when LineupX refuses or is busy. */
  testLinkPerBooking: { limit: 12, windowSeconds: 10 * 60 },
  /** Result checks a learner's own page can start, per booking. */
  resultCheckPerBooking: { limit: 10, windowSeconds: 60 * 60 },
  /** Preference switches (dark mode, WhatsApp updates) per learner. */
  prefsPerUser: { limit: 60, windowSeconds: 60 * 60 },
} as const;

/**
 * Fixed window counter in Postgres: one atomic upsert per hit, safe across many
 * servers. Fine for low frequency actions (codes, uploads, bookings). Page views
 * belong in AWS WAF or Redis, not here.
 */
export async function hitRateLimit(
  key: string,
  { limit, windowSeconds }: { limit: number; windowSeconds: number },
): Promise<RateLimitResult> {
  // Times are UTC to match how Prisma stores DateTime columns.
  let rows: { count: number; windowStart: Date }[];
  try {
    rows = await prisma.$queryRaw<{ count: number; windowStart: Date }[]>`
      INSERT INTO "RateLimit" ("key", "windowStart", "count")
      VALUES (${key}, timezone('utc', now()), 1)
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimit"."windowStart" <= timezone('utc', now()) - (${windowSeconds}::int * interval '1 second') THEN 1
          ELSE "RateLimit"."count" + 1
        END,
        "windowStart" = CASE
          WHEN "RateLimit"."windowStart" <= timezone('utc', now()) - (${windowSeconds}::int * interval '1 second') THEN timezone('utc', now())
          ELSE "RateLimit"."windowStart"
        END
      RETURNING "count", "windowStart"`;
  } catch (err) {
    // A broken limiter must not take sign in or booking down with it. Let the
    // request through and log loudly so it gets fixed.
    console.error("[rate-limit] check failed, allowing request", err);
    return { ok: true };
  }

  // Now and then, clear windows that ended long ago so the table stays small.
  if (Math.random() < 0.01) {
    void prisma.rateLimit
      .deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 2 * 86_400_000) } } })
      .catch(() => undefined);
  }

  const row = rows[0];
  if (!row || Number(row.count) <= limit) return { ok: true };
  const resetAt = row.windowStart.getTime() + windowSeconds * 1000;
  return { ok: false, retryInSeconds: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)) };
}

/** "Try again in 12 minutes" */
export function retryText(seconds: number): string {
  if (seconds < 90) return `Try again in ${seconds} seconds.`;
  const minutes = Math.ceil(seconds / 60);
  return `Try again in ${minutes} minutes.`;
}
