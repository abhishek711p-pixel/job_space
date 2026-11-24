import "server-only";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { hitRateLimit, LIMITS } from "@/lib/rate-limit";
import { lineupxConfig } from "@/lib/services/coding";
import { declareResult } from "@/lib/services/qualify";
import { AREA_LABELS, ROUND_FORMAT, roundWindow, type RoundModeValue } from "@/lib/qualify/rules";
import {
  areaScoresFrom,
  attemptInWindow,
  fetchResult,
  requestTestLink,
} from "@/lib/lineupx/assessments";
import type { LineupxConfig } from "@/lib/lineupx/client";

/**
 * Qualification rounds on LineupX (Assessments API): each learner gets their own test
 * link for their slot, and results are read back from LineupX instead of typed in.
 * Per round type: on when LINEUPX_SSO_KEY and that round's test id are set.
 */

const TEST_IDS: Record<RoundModeValue, string | undefined> = {
  ONLINE: env.LINEUPX_ONLINE_TEST_ID,
  CENTRE: env.LINEUPX_CENTRE_TEST_ID,
};

export function lineupxRound(
  mode: RoundModeValue,
): { cfg: LineupxConfig; assessmentId: string } | null {
  const cfg = lineupxConfig();
  const assessmentId = TEST_IDS[mode];
  return cfg && assessmentId ? { cfg, assessmentId } : null;
}

/** Where LineupX sends the learner after they submit. Only an https site can be used. */
function returnUrl(passCode: string): string | undefined {
  const origin = env.APP_URL?.replace(/\/$/, "");
  return origin?.startsWith("https://") ? `${origin}/qualify/${passCode}/result` : undefined;
}

// ── Test link ────────────────────────────────────────────

export type TestLinkView =
  | { kind: "off" }
  | { kind: "ok"; url: string }
  /** LineupX finds the learner by email, so it has to be verified first. */
  | { kind: "verify_email"; email: string | null }
  | { kind: "no_account"; email: string }
  | { kind: "error"; message: string };

/**
 * The learner's own link for this booking. Asked for once and kept, so refreshing the
 * page doesn't call LineupX again. Call only for the signed in owner of the booking.
 */
export async function getTestLink(
  userId: string,
  bookingId: string,
  now = new Date(),
): Promise<TestLinkView> {
  const booking = await prisma.qualificationBooking.findFirst({
    where: { id: bookingId, userId, status: "BOOKED" },
    select: {
      id: true,
      passCode: true,
      mode: true,
      slotAt: true,
      durationMin: true,
      testUrl: true,
      testUrlUntil: true,
      user: { select: { email: true, emailVerifiedAt: true } },
    },
  });
  if (!booking) return { kind: "error", message: "This booking can't be started." };
  const round = lineupxRound(booking.mode);
  if (!round) return { kind: "off" };

  const email = booking.user.email?.toLowerCase() ?? null;
  // An unverified email could be someone else's, and the link signs in as that account.
  if (!email || !booking.user.emailVerifiedAt) return { kind: "verify_email", email };

  if (booking.testUrl && (!booking.testUrlUntil || booking.testUrlUntil > now)) {
    return { kind: "ok", url: booking.testUrl };
  }

  const limited = await hitRateLimit(`testlink:${booking.id}`, LIMITS.testLinkPerBooking);
  if (!limited.ok) {
    return { kind: "error", message: "Too many tries. Wait a few minutes and refresh." };
  }

  const slotEnd = roundWindow(booking.slotAt, booking.durationMin).endsAt;
  const answer = await requestTestLink(round.cfg, {
    email,
    assessmentId: round.assessmentId,
    slotStart: booking.slotAt,
    slotEnd,
    returnUrl: returnUrl(booking.passCode),
  });

  if (answer.kind === "ok") {
    await prisma.qualificationBooking.update({
      where: { id: booking.id },
      data: { testUrl: answer.url, testUrlUntil: answer.validUntil ?? slotEnd, resultNote: null },
    });
    return { kind: "ok", url: answer.url };
  }
  if (answer.kind === "no_account") {
    await prisma.qualificationBooking.update({
      where: { id: booking.id },
      data: { resultNote: `No LineupX account for ${email} (${answer.code})` },
    });
    return { kind: "no_account", email };
  }
  console.error(`[lineupx] test link for ${booking.passCode}: ${answer.kind} ${answer.message}`);
  return {
    kind: "error",
    message:
      answer.kind === "retry"
        ? "LineupX is busy. Refresh this page in a minute."
        : answer.kind === "auth"
          ? "LineupX didn't accept our key (LineupX said: unauthorised)."
          : `We couldn't get your test link from LineupX (${answer.code}: ${answer.message}).`,
  };
}

// ── Results ──────────────────────────────────────────────

/** After the slot ends, how long to wait before calling a learner absent. */
const ABSENT_AFTER_MINUTES = 30;
/** Results are read for this long after a slot. After that an admin decides. */
const CHECK_FOR_DAYS = 3;

export type CheckOutcome =
  "declared" | "absent" | "waiting" | "left_for_admin" | "skipped" | "retry" | "auth";

/** Asks LineupX about one booking and declares the result when it's final. */
export async function checkBookingResult(
  bookingId: string,
  now = new Date(),
): Promise<CheckOutcome> {
  const booking = await prisma.qualificationBooking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      status: true,
      mode: true,
      slotAt: true,
      durationMin: true,
      user: { select: { email: true, emailVerifiedAt: true } },
    },
  });
  if (!booking || booking.status !== "BOOKED") return "skipped";
  const round = lineupxRound(booking.mode);
  if (!round) return "skipped";

  const { opensAt, endsAt } = roundWindow(booking.slotAt, booking.durationMin);
  if (now < booking.slotAt) return "skipped";
  const note = (resultNote: string) =>
    prisma.qualificationBooking.update({
      where: { id: booking.id },
      data: { resultCheckedAt: now, resultNote },
    });

  const email = booking.user.email?.toLowerCase();
  if (!email || !booking.user.emailVerifiedAt) {
    await note("Email not verified, so LineupX can't be asked. Declare by hand.");
    return "left_for_admin";
  }

  const answer = await fetchResult(round.cfg, email, round.assessmentId);
  if (answer.kind === "retry") return "retry";
  if (answer.kind === "auth") {
    console.error(`[lineupx] results: ${answer.message}`);
    return "auth";
  }
  if (answer.kind === "no_account") {
    await note(`No LineupX account for ${email}. Declare by hand.`);
    return "left_for_admin";
  }
  if (answer.kind === "bad") {
    await note(`LineupX refused the result request: ${answer.code}`);
    return "left_for_admin";
  }

  const attempt = attemptInWindow(answer.attempts, opensAt, endsAt);
  const over = now.getTime() > endsAt.getTime() + ABSENT_AFTER_MINUTES * 60_000;

  if (attempt) {
    // A score is final once LineupX says completed (AI-scored answers come in a bit later).
    if (answer.state !== "completed") {
      await note(
        answer.state === "evaluating" ? "LineupX is evaluating" : "Attempt not finished yet",
      );
      return "waiting";
    }
    const areas = areaScoresFrom(attempt, AREA_LABELS);
    if (!areas) {
      await note("LineupX sent no percentage. Declare by hand.");
      return "left_for_admin";
    }
    const done = await declareResult(booking.id, { areas }, now);
    await prisma.qualificationBooking.update({
      where: { id: booking.id },
      data: {
        resultCheckedAt: now,
        violations: attempt.violations,
        resultNote: `From LineupX: ${attempt.percent ?? "?"}%${
          attempt.violations ? `, ${attempt.violations} proctoring violations` : ""
        }`,
      },
    });
    return done.ok ? "declared" : "skipped";
  }

  // No attempt in this slot.
  if (answer.state === "in_progress" || answer.state === "evaluating") {
    await note("LineupX shows an attempt in progress");
    return "waiting";
  }
  // Attempts we couldn't place in time: don't guess, an admin checks.
  if (answer.attempts.some((a) => !a.startedAt)) {
    await note("LineupX attempts have no start time. Declare by hand.");
    return "left_for_admin";
  }
  if (!over) {
    await note("No attempt yet");
    return "waiting";
  }
  const done = await declareResult(booking.id, { absent: true }, now);
  await note("No attempt in the slot on LineupX: marked absent");
  return done.ok ? "absent" : "skipped";
}

/**
 * For the learner's result page: after they submit, LineupX sends them there, so a
 * quick check shows the result without waiting for the scheduled run.
 */
export async function checkOwnResultSoon(userId: string, passCode: string, now = new Date()) {
  const booking = await prisma.qualificationBooking.findFirst({
    where: { passCode, userId, status: "BOOKED", slotAt: { lte: now } },
    select: { id: true, mode: true, resultCheckedAt: true },
  });
  if (!booking || !lineupxRound(booking.mode)) return;
  if (booking.resultCheckedAt && now.getTime() - booking.resultCheckedAt.getTime() < 60_000) return;
  if (!(await hitRateLimit(`resultcheck:${booking.id}`, LIMITS.resultCheckPerBooking)).ok) return;
  await checkBookingResult(booking.id, now);
}

const LEASE_KEY = "lease:lineupx-results";
const LEASE_SECONDS = 6 * 60;

async function takeLease(): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ key: string }[]>`
    INSERT INTO "RateLimit" ("key", "windowStart", "count")
    VALUES (${LEASE_KEY}, timezone('utc', now()), 1)
    ON CONFLICT ("key") DO UPDATE SET "windowStart" = timezone('utc', now()), "count" = "RateLimit"."count" + 1
    WHERE "RateLimit"."windowStart" < timezone('utc', now()) - (${LEASE_SECONDS}::int * interval '1 second')
    RETURNING "key"`;
  return rows.length === 1;
}

async function releaseLease(): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "RateLimit" SET "windowStart" = TIMESTAMP '2000-01-01' WHERE "key" = ${LEASE_KEY}`;
}

export type ResultRun = {
  status: "done" | "busy" | "off" | "waiting" | "auth";
  checked: number;
  declared: number;
  absent: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const minutesAgo = (now: Date, m: number) => new Date(now.getTime() - m * 60_000);

/**
 * Reads results for every finished slot that is still waiting. Recent slots are asked
 * every 5 minutes, older ones every hour, for 3 days. One caller at a time.
 */
export async function runResultChecks({ maxMs = 240_000 } = {}): Promise<ResultRun> {
  const run: ResultRun = { status: "done", checked: 0, declared: 0, absent: 0 };
  const modes = (Object.keys(TEST_IDS) as RoundModeValue[]).filter((m) => lineupxRound(m));
  if (modes.length === 0) return { ...run, status: "off" };
  if (!(await takeLease())) return { ...run, status: "busy" };

  const started = Date.now();
  const seen = new Set<string>();
  try {
    while (Date.now() - started < maxMs) {
      const now = new Date();
      const recent = minutesAgo(now, 6 * 60);
      const due = await prisma.qualificationBooking.findMany({
        where: {
          status: "BOOKED",
          id: { notIn: [...seen] },
          // The slot has ended (lengths are fixed per round type).
          OR: modes.map((mode) => ({
            mode,
            slotAt: {
              lte: minutesAgo(now, ROUND_FORMAT[mode].minutes),
              gte: minutesAgo(now, CHECK_FOR_DAYS * 24 * 60),
            },
          })),
          AND: [
            {
              OR: [
                { resultCheckedAt: null },
                { slotAt: { gte: recent }, resultCheckedAt: { lte: minutesAgo(now, 5) } },
                { slotAt: { lt: recent }, resultCheckedAt: { lte: minutesAgo(now, 60) } },
              ],
            },
          ],
        },
        orderBy: [{ resultCheckedAt: { sort: "asc", nulls: "first" } }, { slotAt: "asc" }],
        take: 50,
        select: { id: true },
      });
      if (due.length === 0) break;

      for (const { id } of due) {
        if (Date.now() - started >= maxMs) break;
        seen.add(id);
        const outcome = await checkBookingResult(id);
        run.checked++;
        if (outcome === "declared") run.declared++;
        if (outcome === "absent") run.absent++;
        if (outcome === "retry") return { ...run, status: "waiting" };
        if (outcome === "auth") return { ...run, status: "auth" };
        // Gentle on LineupX until its limits are known.
        await sleep(250);
      }
    }
  } finally {
    await releaseLease();
  }
  return run;
}
