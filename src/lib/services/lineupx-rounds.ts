import "server-only";
import { prisma } from "@/lib/db";
import { env, sessionSecret } from "@/lib/env";
import { createHmac } from "node:crypto";
import { hitRateLimit, LIMITS } from "@/lib/rate-limit";
import { lineupxConfig } from "@/lib/services/coding";

import { getPublishedCmsConfig } from "@/lib/services/cms";
import { roundFormatFor, roundWindow, type RoundModeValue } from "@/lib/qualify/rules";
import {
  sectionScoresFrom,
  attemptInWindow,
  fetchResult,
  listAssessments,
  passportSkillsFromAssessment,
  pickAssessmentIdForJob,
  requestTestLink,
  type AssessmentSummary,
  type JobAssessmentHint,
} from "@/lib/lineupx/assessments";
import type { LineupxConfig } from "@/lib/lineupx/client";
import { releaseLease, takeLease } from "@/lib/lease";

const LEASE = "lease:lineupx-results";

const TEST_IDS: Record<RoundModeValue, string | undefined> = {
  ONLINE: env.LINEUPX_ONLINE_TEST_ID,
  CENTRE: env.LINEUPX_CENTRE_TEST_ID,
};

const DISCOVERY_TTL_MS = 5 * 60_000;
let cachedDiscovery: {
  key: string;
  expiresAt: number;
  assessments: AssessmentSummary[];
} | null = null;
let inflightDiscovery: { key: string; promise: Promise<AssessmentSummary[] | null> } | null = null;

async function discoverAssessments(
  cfg: LineupxConfig,
  opts?: { fresh?: boolean },
): Promise<AssessmentSummary[] | null> {
  const key = `${cfg.baseUrl.replace(/\/$/, "")}|${cfg.agencyId}`;
  const nowMs = Date.now();
  if (!opts?.fresh && cachedDiscovery && cachedDiscovery.key === key && cachedDiscovery.expiresAt > nowMs) {
    return cachedDiscovery.assessments;
  }
  if (!opts?.fresh && inflightDiscovery && inflightDiscovery.key === key) {
    return inflightDiscovery.promise;
  }
  const promise = (async () => {
    const answer = await listAssessments(cfg, { limit: 100 });
    if (answer.kind !== "ok") {
      console.warn(`[lineupx] assessment discovery (${answer.kind}): ${answer.message}`);
      return null;
    }
    cachedDiscovery = {
      key,
      expiresAt: Date.now() + DISCOVERY_TTL_MS,
      assessments: answer.assessments,
    };
    return answer.assessments;
  })();
  if (!opts?.fresh) {
    inflightDiscovery = { key, promise };
  }
  try {
    return await promise;
  } finally {
    if (inflightDiscovery?.promise === promise) {
      inflightDiscovery = null;
    }
  }
}

export type LineupxAssessmentOption = {
  assessmentId: string;
  name: string;
  domains: string[];
  type: string;
  durationMinutes: number | null;
};

export async function listLineupxAssessmentOptions(opts?: {
  fresh?: boolean;
}): Promise<{ available: boolean; assessments: LineupxAssessmentOption[] }> {
  const cfg = lineupxConfig();
  if (!cfg) return { available: false, assessments: [] };
  const assessments = await discoverAssessments(cfg, opts);
  if (!assessments) return { available: false, assessments: [] };
  return {
    available: true,
    assessments: assessments
      .filter((a) => a.ready && !a.expired)
      .map((a) => ({
        assessmentId: a.assessmentId,
        name: a.name,
        domains: a.domains,
        type: a.type,
        durationMinutes: a.durationMinutes,
      })),
  };
}

export async function assessedSkillsForLineupxAssessment(
  assessmentId: string | null | undefined,
): Promise<string[]> {
  const id = assessmentId?.trim();
  if (!id) return [];
  const cfg = lineupxConfig();
  if (!cfg) return [];
  let assessments = await discoverAssessments(cfg);
  let match = assessments?.find((a) => a.assessmentId === id);
  if (!match) {
    assessments = await discoverAssessments(cfg, { fresh: true });
    match = assessments?.find((a) => a.assessmentId === id);
  }
  return passportSkillsFromAssessment(match);
}

export async function lineupxRound(
  mode: RoundModeValue,
  job?: JobAssessmentHint | null,
): Promise<{ cfg: LineupxConfig; assessmentId: string } | null> {
  const cfg = lineupxConfig();
  if (!cfg) return null;
  const explicitJobAssessmentId = job?.assessmentId?.trim();
  if (explicitJobAssessmentId) {
    return { cfg, assessmentId: explicitJobAssessmentId };
  }
  const configured = TEST_IDS[mode];
  if (configured) return { cfg, assessmentId: configured };

  const assessments = await discoverAssessments(cfg);
  if (!assessments) return null;
  const discovered = pickAssessmentIdForJob(assessments, mode, job);
  return discovered ? { cfg, assessmentId: discovered } : null;
}

// An unverified contact email cannot identify an external account. Assign a private,
// deterministic candidate identity instead; LineupX creates that assessment account.
function candidateEmail(userId: string, user: { email: string | null; emailVerifiedAt: Date | null }): string {
  if (user.email && user.emailVerifiedAt) return user.email.toLowerCase();
  const id = createHmac("sha256", sessionSecret).update(`lineupx-candidate:${userId}`).digest("hex").slice(0, 40);
  return `candidate-${id}@jobspace.invalid`;
}

export function lineupxReturnUrl(passCode: string): string | undefined {
  const origin = env.APP_URL?.replace(/\/$/, "");
  return origin?.startsWith("https://") ? `${origin}/qualify/${passCode}/result` : undefined;
}

export type TestLinkView =
  | { kind: "submitted" }
  | { kind: "off" }
  | { kind: "ok"; url: string }
  | { kind: "no_account"; email: string }
  | { kind: "error"; message: string };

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
      scorePercent: true,
      resultNote: true,
      lineupxEmail: true,
      lineupxAssessmentId: true,
      testUrl: true,
      testUrlUntil: true,
      user: { select: { name: true, email: true, emailVerifiedAt: true } },
      job: {
        select: {
          title: true,
          skills: true,
          lineupxAssessmentId: true,
          category: { select: { name: true } },
        },
      },
    },
  });
  if (!booking) return { kind: "error", message: "This booking can't be started." };
  if (booking.scorePercent !== null || booking.resultNote?.startsWith("Submitted:")) return { kind: "submitted" };
  const jobHint: JobAssessmentHint | null = booking.job
    ? {
        assessmentId: booking.job.lineupxAssessmentId ?? null,
        title: booking.job.title,
        category: booking.job.category?.name ?? null,
        skills: booking.job.skills,
      }
    : null;
  const cfg = lineupxConfig();
  const round = booking.lineupxAssessmentId && cfg ? { cfg, assessmentId: booking.lineupxAssessmentId } : await lineupxRound(booking.mode, jobHint);
  if (!round) return { kind: "off" };

  const email = booking.lineupxEmail ?? candidateEmail(userId, booking.user);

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
    name: booking.user.name ?? undefined,
    assessmentId: round.assessmentId,
    slotStart: booking.slotAt,
    slotEnd,
    returnUrl: lineupxReturnUrl(booking.passCode),
    createIfMissing: true,
  });

  if (answer.kind === "ok") {
    await prisma.qualificationBooking.update({
      where: { id: booking.id },
      data: { lineupxEmail: email, lineupxAssessmentId: round.assessmentId, testUrl: answer.url, testUrlUntil: answer.validUntil ?? slotEnd, resultNote: null },
    });
    return { kind: "ok", url: answer.url };
  }
  if (answer.kind === "no_account") {
    await prisma.qualificationBooking.update({
      where: { id: booking.id },
      data: { resultNote: `No assessment account for ${email} (${answer.code})` },
    });
    return { kind: "no_account", email };
  }
  console.warn(`[lineupx] test link for ${booking.passCode}: ${answer.kind} ${answer.message}`);
  return {
    kind: "error",
    message:
      answer.kind === "retry"
        ? "Assessment service is busy. Refresh this page in a minute."
        : answer.kind === "auth"
          ? "Assessment authentication failed (unauthorised)."
          : `We couldn't get your test link (${answer.code}: ${answer.message}).`,
  };
}

const ABSENT_AFTER_MINUTES = 30;
const CHECK_FOR_DAYS = 3;

type CheckOutcome =
  "declared" | "absent" | "waiting" | "left_for_admin" | "skipped" | "retry" | "auth";

export async function checkBookingResult(bookingId: string, now = new Date()): Promise<CheckOutcome> {
  const booking = await prisma.qualificationBooking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      status: true,
      scorePercent: true,
      userId: true,
      lineupxEmail: true,
      lineupxAssessmentId: true,
      mode: true,
      slotAt: true,
      durationMin: true,
      user: { select: { email: true, emailVerifiedAt: true } },
      job: {
        select: {
          title: true,
          skills: true,
          lineupxAssessmentId: true,
          category: { select: { name: true } },
        },
      },
    },
  });
  if (!booking || booking.status !== "BOOKED" || booking.scorePercent !== null) return "skipped";
  const jobHint: JobAssessmentHint | null = booking.job
    ? {
        assessmentId: booking.job.lineupxAssessmentId ?? null,
        title: booking.job.title,
        category: booking.job.category?.name ?? null,
        skills: booking.job.skills,
      }
    : null;
  const cfg = lineupxConfig();
  const round = booking.lineupxAssessmentId && cfg ? { cfg, assessmentId: booking.lineupxAssessmentId } : await lineupxRound(booking.mode, jobHint);
  if (!round) return "skipped";

  const cms = await getPublishedCmsConfig();
  const { opensAt, endsAt } = roundWindow(booking.slotAt, booking.durationMin, cms.rules.linkOpensEarlyMinutes);
  if (now < opensAt) return "skipped";
  const note = (resultNote: string) =>
    prisma.qualificationBooking.updateMany({
      where: { id: booking.id, status: "BOOKED", scorePercent: null },
      data: { resultCheckedAt: now, resultNote },
    });

  const email = booking.lineupxEmail ?? candidateEmail(booking.userId, booking.user);

  const answer = await fetchResult(round.cfg, email, round.assessmentId);
  if (answer.kind === "retry") return "retry";
  if (answer.kind === "auth") {
    console.error(`[lineupx] results: ${answer.message}`);
    return "auth";
  }
  if (answer.kind === "no_account") {
    await note(`No assessment account for ${email}. Declare by hand.`);
    return "left_for_admin";
  }
  if (answer.kind === "bad") {
    await note(`Result request refused: ${answer.code}`);
    return "left_for_admin";
  }

  const attempt = attemptInWindow(answer.attempts, opensAt, endsAt);
  const over = now.getTime() > endsAt.getTime() + ABSENT_AFTER_MINUTES * 60_000;

  if (attempt) {
    if (answer.state !== "completed") {
      await note(
        attempt.submittedAt || answer.state === "evaluating" ? "Submitted: evaluation pending" : "Attempt not finished yet",
      );
      return "waiting";
    }
    const scores = sectionScoresFrom(attempt);
    if (!scores) {
      await note("Submitted: no percentage returned. Declare by hand.");
      return "left_for_admin";
    }
    await prisma.qualificationBooking.updateMany({
      where: { id: booking.id, status: "BOOKED", scorePercent: null },
      data: { scorePercent: scores.overall, areaScores: scores.areas, resultCheckedAt: now, violations: attempt.violations, resultNote: "Submitted: result ready for admin publication" },
    });
    return "left_for_admin";

  }

  if (answer.state === "in_progress" || answer.state === "evaluating") {
    await note("Attempt in progress");
    return "waiting";
  }
  if (answer.attempts.some((a) => !a.startedAt)) {
    await note("Attempt has no start time. Declare by hand.");
    return "left_for_admin";
  }
  if (!over) {
    await note("No attempt yet");
    return "waiting";
  }
  await note("No matching attempt in slot. Review attendance manually.");
  return "left_for_admin";
}

export async function checkOwnResultSoon(userId: string, passCode: string, now = new Date()) {
  const booking = await prisma.qualificationBooking.findFirst({
    where: { passCode, userId, status: "BOOKED", scorePercent: null },
    select: { id: true, mode: true, resultCheckedAt: true },
  });
  if (!booking) return;
  if (booking.resultCheckedAt && now.getTime() - booking.resultCheckedAt.getTime() < 60_000) return;
  if (!(await hitRateLimit(`resultcheck:${booking.id}`, LIMITS.resultCheckPerBooking)).ok) return;
  await checkBookingResult(booking.id, now);
}

type ResultRun = {
  status: "done" | "busy" | "off" | "waiting" | "auth";
  checked: number;
  declared: number;
  absent: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const minutesAgo = (now: Date, m: number) => new Date(now.getTime() - m * 60_000);

export async function runResultChecks({ maxMs = 240_000 } = {}): Promise<ResultRun> {
  const run: ResultRun = { status: "done", checked: 0, declared: 0, absent: 0 };
  const resolvedModes = await Promise.all(
    (Object.keys(TEST_IDS) as RoundModeValue[]).map(async (m) => ((await lineupxRound(m)) ? m : null)),
  );
  const modes = resolvedModes.filter((m): m is RoundModeValue => m !== null);
  if (modes.length === 0) return { ...run, status: "off" };
  if (!(await takeLease(LEASE, 6 * 60))) return { ...run, status: "busy" };

  const started = Date.now();
  const seen = new Set<string>();
  try {
    const cms = await getPublishedCmsConfig();
    const format = roundFormatFor(cms.rules, cms.levels);
    while (Date.now() - started < maxMs) {
      const now = new Date();
      const recent = minutesAgo(now, 6 * 60);
      const due = await prisma.qualificationBooking.findMany({
        where: {
          status: "BOOKED",
          scorePercent: null,
          id: { notIn: [...seen] },
          OR: modes.map((mode) => ({
            mode,
            slotAt: {
              lte: minutesAgo(now, format[mode].minutes),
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
        await sleep(250);
      }
    }
  } finally {
    await releaseLease(LEASE);
  }
  return run;
}
