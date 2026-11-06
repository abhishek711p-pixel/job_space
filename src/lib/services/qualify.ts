import "server-only";
import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { LevelValue } from "@/lib/constants";
import type { PassportView } from "@/lib/passport/types";
import {
  addDays,
  addMonths,
  APPLICATIONS_PER_PASSPORT,
  AREA_LABELS,
  bookableDays,
  formatIstDate,
  isBookableSlot,
  istInstant,
  levelForScore,
  makeHunterId,
  makePassCode,
  overallScore,
  PASSPORT_VALID_MONTHS,
  REATTEMPT_DAYS,
  ROUND_FORMAT,
  roundWindow,
  type RoundModeValue,
} from "@/lib/qualify/rules";
import { findCentre } from "@/lib/qualify/centres";

const bookingSelect = {
  id: true,
  passCode: true,
  userId: true,
  jobId: true,
  mode: true,
  centreId: true,
  slotAt: true,
  durationMin: true,
  questions: true,
  status: true,
  scorePercent: true,
  areaScores: true,
  level: true,
  resultAt: true,
  createdAt: true,
  job: { select: { id: true, title: true, company: { select: { name: true } } } },
} as const;

export type Booking = Prisma.QualificationBookingGetPayload<{ select: typeof bookingSelect }>;

export type AreaScore = { label: string; score: number };

export function readAreaScores(value: unknown): AreaScore[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    return typeof r.label === "string" && typeof r.score === "number"
      ? [{ label: r.label, score: r.score }]
      : [];
  });
}

export type QualifyState = {
  passport: PassportView | null;
  /** Booked and not over yet. */
  upcoming: Booking | null;
  /** The round is over and the result isn't in yet. */
  awaitingResult: Booking | null;
  /** The newest declared result, for "didn't qualify" messages. */
  lastResult: Booking | null;
  /** Earliest time a new round can be booked. Null means now. */
  nextBookableAt: Date | null;
};

export async function getQualifyState(userId: string, now = new Date()): Promise<QualifyState> {
  const [bookings, passport] = await Promise.all([
    prisma.qualificationBooking.findMany({
      where: { userId, status: { not: "CANCELLED" } },
      orderBy: { slotAt: "desc" },
      take: 10,
      select: bookingSelect,
    }),
    getUserPassport(userId, now),
  ]);

  let upcoming: Booking | null = null;
  let awaitingResult: Booking | null = null;
  for (const b of bookings) {
    if (b.status !== "BOOKED") continue;
    if (roundWindow(b.slotAt, b.durationMin).endsAt > now) upcoming ??= b;
    else awaitingResult ??= b;
  }

  const lastResult = bookings.find((b) => b.status === "RESULT_DECLARED") ?? null;
  const lastAttempt = bookings.find((b) => b.status !== "BOOKED") ?? null;
  const reopen = lastAttempt ? addDays(lastAttempt.slotAt, REATTEMPT_DAYS) : null;

  return {
    passport,
    upcoming,
    awaitingResult,
    lastResult,
    nextBookableAt: reopen && reopen > now ? reopen : null,
  };
}

/** Seats taken per slot start (ISO), for the bookable days. */
export async function seatsTaken(
  mode: RoundModeValue,
  centreId: string | null,
  now = new Date(),
): Promise<Record<string, number>> {
  const days = bookableDays(now);
  const from = istInstant(days[0] ?? "", "00:00");
  const to = istInstant(days.at(-1) ?? "", "23:59");
  const rows = await prisma.qualificationBooking.groupBy({
    by: ["slotAt"],
    where: {
      mode,
      status: "BOOKED",
      slotAt: { gte: from, lte: to },
      ...(mode === "CENTRE" ? { centreId } : {}),
    },
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((r) => [r.slotAt.toISOString(), r._count._all]));
}

export type BookError =
  | "PROFILE_INCOMPLETE"
  | "ALREADY_BOOKED"
  | "TOO_SOON"
  | "BAD_CENTRE"
  | "SLOT_GONE"
  | "HAS_TOP_LEVEL";

export async function createBooking(input: {
  userId: string;
  mode: RoundModeValue;
  centreId: string | null;
  slotAt: Date;
  jobId: string | null;
  now?: Date;
}): Promise<{ ok: true; booking: Booking } | { ok: false; error: BookError; until?: Date }> {
  const now = input.now ?? new Date();

  const profile = await prisma.learnerProfile.findUnique({
    where: { userId: input.userId },
    select: { completedAt: true },
  });
  if (!profile?.completedAt) return { ok: false, error: "PROFILE_INCOMPLETE" };

  const state = await getQualifyState(input.userId, now);
  if (state.upcoming || state.awaitingResult) return { ok: false, error: "ALREADY_BOOKED" };
  if (state.passport?.level === 3) return { ok: false, error: "HAS_TOP_LEVEL" };
  if (state.nextBookableAt) return { ok: false, error: "TOO_SOON", until: state.nextBookableAt };

  const centreId = input.mode === "CENTRE" ? input.centreId : null;
  if (input.mode === "CENTRE" && !findCentre(centreId)) return { ok: false, error: "BAD_CENTRE" };

  const taken = await prisma.qualificationBooking.count({
    where: {
      mode: input.mode,
      status: "BOOKED",
      slotAt: input.slotAt,
      ...(input.mode === "CENTRE" ? { centreId } : {}),
    },
  });
  if (!isBookableSlot(input.mode, input.slotAt, now, taken))
    return { ok: false, error: "SLOT_GONE" };

  const jobId = input.jobId
    ? ((await prisma.job.findUnique({ where: { id: input.jobId }, select: { id: true } }))?.id ??
      null)
    : null;

  const format = ROUND_FORMAT[input.mode];
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const booking = await prisma.qualificationBooking.create({
        data: {
          passCode: makePassCode(randomInt),
          userId: input.userId,
          jobId,
          mode: input.mode,
          centreId,
          slotAt: input.slotAt,
          durationMin: format.minutes,
          questions: format.questions,
        },
        select: bookingSelect,
      });
      return { ok: true, booking };
    } catch (err) {
      const clash = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!clash) throw err;
    }
  }
  throw new Error("Could not create a unique booking code");
}

export async function getBookingByCode(userId: string, passCode: string): Promise<Booking | null> {
  const booking = await prisma.qualificationBooking.findUnique({
    where: { passCode: passCode.toUpperCase() },
    select: bookingSelect,
  });
  return booking && booking.userId === userId ? booking : null;
}

export async function cancelBooking(userId: string, passCode: string, now = new Date()) {
  const booking = await getBookingByCode(userId, passCode);
  if (!booking || booking.status !== "BOOKED" || booking.slotAt <= now) return false;
  await prisma.qualificationBooking.update({
    where: { id: booking.id },
    data: { status: "CANCELLED" },
  });
  return true;
}

// ── Passport ─────────────────────────────────────────────

/** The best passport that is still valid: highest level, then the newest. */
export async function getUserPassport(
  userId: string,
  now = new Date(),
): Promise<PassportView | null> {
  const rows = await prisma.passport.findMany({
    where: { userId, validTo: { gt: now } },
    orderBy: [{ level: "desc" }, { issuedAt: "desc" }],
    take: 1,
    select: {
      hunterId: true,
      track: true,
      level: true,
      score: true,
      round: true,
      areaScores: true,
      skills: true,
      applicationsTotal: true,
      validTo: true,
      user: { select: { name: true } },
    },
  });
  const p = rows[0];
  if (!p) return null;
  return {
    hunterId: p.hunterId,
    name: p.user.name ?? "Learner",
    track: p.track,
    level: Math.min(3, Math.max(1, p.level)) as LevelValue,
    score: p.score,
    round: p.round === "CENTRE" ? "centre" : "online",
    areas: readAreaScores(p.areaScores),
    skills: p.skills.slice(0, 4),
    // Applications aren't counted yet, so every pass shows its full allowance.
    applicationsLeft: p.applicationsTotal,
    applicationsTotal: p.applicationsTotal,
    validTo: formatIstDate(p.validTo),
    verified: true,
  };
}

export async function hasExpiredPassport(userId: string, now = new Date()): Promise<boolean> {
  const count = await prisma.passport.count({ where: { userId, validTo: { lte: now } } });
  return count > 0;
}

// ── Results (admin) ──────────────────────────────────────

export type AdminBookingFilter = "awaiting" | "upcoming" | "done";

export async function listBookingsForAdmin(filter: AdminBookingFilter, now = new Date()) {
  // A round that hasn't started yet is "upcoming". Everything else still BOOKED awaits a result.
  const where: Prisma.QualificationBookingWhereInput =
    filter === "upcoming"
      ? { status: "BOOKED", slotAt: { gt: now } }
      : filter === "awaiting"
        ? { status: "BOOKED", slotAt: { lte: now } }
        : { status: { in: ["RESULT_DECLARED", "ABSENT", "CANCELLED"] } };

  return prisma.qualificationBooking.findMany({
    where,
    orderBy: { slotAt: filter === "done" ? "desc" : "asc" },
    take: 100,
    select: {
      ...bookingSelect,
      user: { select: { name: true, phone: true, email: true } },
      passport: { select: { hunterId: true, validTo: true } },
    },
  });
}

export type DeclareResult =
  | { ok: true; level: LevelValue | null; score: number }
  | { ok: false; error: "NOT_FOUND" | "ALREADY_DECLARED" };

/** Records the scores. A qualifying score issues a passport valid for 3 months. */
export async function declareResult(
  bookingId: string,
  outcome: { absent: true } | { areas: number[] },
  now = new Date(),
): Promise<DeclareResult> {
  const booking = await prisma.qualificationBooking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      userId: true,
      mode: true,
      status: true,
      job: { select: { title: true, skills: true } },
      user: { select: { profile: { select: { targetRole: true, skills: true } } } },
    },
  });
  if (!booking) return { ok: false, error: "NOT_FOUND" };
  if (booking.status !== "BOOKED") return { ok: false, error: "ALREADY_DECLARED" };

  if ("absent" in outcome) {
    await prisma.qualificationBooking.update({
      where: { id: booking.id },
      data: { status: "ABSENT", resultAt: now },
    });
    return { ok: true, level: null, score: 0 };
  }

  const areas = AREA_LABELS.map((label, i) => ({
    label,
    score: Math.min(100, Math.max(0, Math.round(outcome.areas[i] ?? 0))),
  }));
  const score = overallScore(areas.map((a) => a.score));
  const level = levelForScore(score, booking.mode);
  const track = booking.user.profile?.targetRole?.trim() || booking.job?.title?.trim() || "General";
  const skills = booking.user.profile?.skills ?? [];

  await prisma.$transaction(async (tx) => {
    await tx.qualificationBooking.update({
      where: { id: booking.id },
      data: {
        status: "RESULT_DECLARED",
        scorePercent: score,
        areaScores: areas,
        level,
        resultAt: now,
      },
    });
    if (level === null) return;
    for (let attempt = 0; attempt < 5; attempt++) {
      const hunterId = makeHunterId(track, now, randomInt);
      const clash = await tx.passport.findUnique({ where: { hunterId }, select: { id: true } });
      if (clash) continue;
      await tx.passport.create({
        data: {
          hunterId,
          userId: booking.userId,
          bookingId: booking.id,
          track: track.slice(0, 60),
          level,
          score,
          round: booking.mode,
          areaScores: areas,
          skills,
          applicationsTotal: APPLICATIONS_PER_PASSPORT[booking.mode],
          issuedAt: now,
          validTo: addMonths(now, PASSPORT_VALID_MONTHS),
        },
      });
      return;
    }
    throw new Error("Could not create a unique Hunter ID");
  });

  return { ok: true, level, score };
}
