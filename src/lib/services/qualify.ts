import "server-only";
import { cache } from "react";
import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { quickTestSlotMinutes } from "@/lib/env";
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
  isQuickSlot,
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
import { canBookAt, centreSelect } from "@/lib/services/centres";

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
  centre: { select: centreSelect },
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

/** Seats taken per centre and slot start (ISO), in one query however many centres. */
export async function centreSeatsTaken(
  centreIds: string[],
  now = new Date(),
): Promise<Record<string, Record<string, number>>> {
  if (centreIds.length === 0) return {};
  const days = bookableDays(now);
  const rows = await prisma.qualificationBooking.groupBy({
    by: ["centreId", "slotAt"],
    where: {
      mode: "CENTRE",
      status: "BOOKED",
      centreId: { in: centreIds },
      slotAt: {
        gte: istInstant(days[0] ?? "", "00:00"),
        lte: istInstant(days.at(-1) ?? "", "23:59"),
      },
    },
    _count: { _all: true },
  });
  const out: Record<string, Record<string, number>> = {};
  for (const r of rows) {
    if (!r.centreId) continue;
    (out[r.centreId] ??= {})[r.slotAt.toISOString()] = r._count._all;
  }
  return out;
}

export type BookError =
  | "PROFILE_INCOMPLETE"
  | "ALREADY_BOOKED"
  | "TOO_SOON"
  | "BAD_CENTRE"
  | "CENTRE_ONLY"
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

  // Local testing: an online slot minutes away, bookable whatever the account's history.
  const quick =
    quickTestSlotMinutes !== undefined &&
    input.mode === "ONLINE" &&
    isQuickSlot(input.slotAt, now, quickTestSlotMinutes);

  const state = await getQualifyState(input.userId, now);
  if (state.upcoming || state.awaitingResult) return { ok: false, error: "ALREADY_BOOKED" };
  if (!quick && state.passport?.level === 3) return { ok: false, error: "HAS_TOP_LEVEL" };
  if (!quick && state.nextBookableAt) {
    return { ok: false, error: "TOO_SOON", until: state.nextBookableAt };
  }

  const job = input.jobId
    ? await prisma.job.findUnique({ where: { id: input.jobId }, select: { id: true, level: true } })
    : null;
  const jobId = job?.id ?? null;

  // A Level 3 job needs a Level 3 passport, which only a centre round can give.
  if (job?.level === 3 && input.mode !== "CENTRE") return { ok: false, error: "CENTRE_ONLY" };

  // Only the centres the job picked (any active centre when booking without a job).
  const centreId = input.mode === "CENTRE" ? input.centreId : null;
  if (input.mode === "CENTRE" && (!centreId || !(await canBookAt(centreId, jobId)))) {
    return { ok: false, error: "BAD_CENTRE" };
  }

  const format = ROUND_FORMAT[input.mode];
  const slotKey = `booking-slot:${input.mode}:${centreId ?? "online"}:${input.slotAt.toISOString()}`;

  // The checks above give friendly errors. These run again under locks, so two
  // clicks (or two people on the last seat) can't both get through.
  return prisma.$transaction(
    async (tx) => {
      // Always user first, then slot, so two transactions never wait on each other.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`booking-user:${input.userId}`}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${slotKey}))`;

      const active = await tx.qualificationBooking.count({
        where: { userId: input.userId, status: "BOOKED" },
      });
      if (active > 0) return { ok: false as const, error: "ALREADY_BOOKED" as const };

      const taken = await tx.qualificationBooking.count({
        where: {
          mode: input.mode,
          status: "BOOKED",
          slotAt: input.slotAt,
          ...(input.mode === "CENTRE" ? { centreId } : {}),
        },
      });
      if (!quick && !isBookableSlot(input.mode, input.slotAt, now, taken)) {
        return { ok: false as const, error: "SLOT_GONE" as const };
      }

      // A unique code: check first, because a failed insert would end the transaction.
      let passCode = makePassCode(randomInt);
      for (let i = 0; i < 5; i++) {
        const clash = await tx.qualificationBooking.findUnique({
          where: { passCode },
          select: { id: true },
        });
        if (!clash) break;
        passCode = makePassCode(randomInt);
      }

      const booking = await tx.qualificationBooking.create({
        data: {
          passCode,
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
      return { ok: true as const, booking };
    },
    { timeout: 10_000 },
  );
}

/** Cached per request: the page and its side column both ask for the same booking. */
export const getBookingByCode = cache(async function getBookingByCode(
  userId: string,
  passCode: string,
): Promise<Booking | null> {
  const booking = await prisma.qualificationBooking.findUnique({
    where: { passCode: passCode.toUpperCase() },
    select: bookingSelect,
  });
  return booking && booking.userId === userId ? booking : null;
});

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

const passportSelect = {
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
  _count: { select: { applications: true } },
} as const;

type PassportRow = Prisma.PassportGetPayload<{ select: typeof passportSelect }>;

function toPassportView(p: PassportRow): PassportView {
  return {
    hunterId: p.hunterId,
    name: p.user.name ?? "Learner",
    track: p.track,
    level: Math.min(3, Math.max(1, p.level)) as LevelValue,
    score: p.score,
    round: p.round === "CENTRE" ? "centre" : "online",
    areas: readAreaScores(p.areaScores),
    skills: p.skills.slice(0, 4),
    applicationsLeft: Math.max(0, p.applicationsTotal - p._count.applications),
    applicationsTotal: p.applicationsTotal,
    validTo: formatIstDate(p.validTo),
    verified: true,
  };
}

/** The best passport that is still valid: highest level, then the newest. */
export async function getUserPassport(
  userId: string,
  now = new Date(),
): Promise<PassportView | null> {
  const rows = await prisma.passport.findMany({
    where: { userId, validTo: { gt: now } },
    orderBy: [{ level: "desc" }, { issuedAt: "desc" }],
    take: 1,
    select: passportSelect,
  });
  return rows[0] ? toPassportView(rows[0]) : null;
}

export type RoundResult = {
  booking: Booking;
  /** The passport this round issued. Null when not cleared, missed or not declared yet. */
  passport: PassportView | null;
  areas: AreaScore[];
  /** Earliest time the learner can book their next round. Null means now. */
  nextBookableAt: Date | null;
};

/** One round's result, as its owner sees it on /qualify/[code]/result. */
export async function getRoundResult(
  userId: string,
  passCode: string,
  now = new Date(),
): Promise<RoundResult | null> {
  const booking = await getBookingByCode(userId, passCode);
  if (!booking) return null;
  const declared = booking.status === "RESULT_DECLARED" || booking.status === "ABSENT";
  const [passport, state] = declared
    ? await Promise.all([
        booking.level !== null
          ? prisma.passport.findUnique({ where: { bookingId: booking.id }, select: passportSelect })
          : null,
        getQualifyState(userId, now),
      ])
    : [null, null];
  return {
    booking,
    passport: passport ? toPassportView(passport) : null,
    areas: readAreaScores(booking.areaScores),
    nextBookableAt: state?.nextBookableAt ?? null,
  };
}

// ── Results (admin) ──────────────────────────────────────

export type AdminBookingFilter = "awaiting" | "upcoming" | "done";

export const ADMIN_PAGE_SIZE = 50;

export async function listBookingsForAdmin(filter: AdminBookingFilter, page = 1, now = new Date()) {
  // A round that hasn't started yet is "upcoming". Everything else still BOOKED awaits a result.
  const where: Prisma.QualificationBookingWhereInput =
    filter === "upcoming"
      ? { status: "BOOKED", slotAt: { gt: now } }
      : filter === "awaiting"
        ? { status: "BOOKED", slotAt: { lte: now } }
        : { status: { in: ["RESULT_DECLARED", "ABSENT", "CANCELLED"] } };

  const safePage = Math.max(1, Math.floor(page));
  const [total, rows] = await Promise.all([
    prisma.qualificationBooking.count({ where }),
    prisma.qualificationBooking.findMany({
      where,
      orderBy: [{ slotAt: filter === "done" ? "desc" : "asc" }, { id: "asc" }],
      skip: (safePage - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        ...bookingSelect,
        resultNote: true,
        violations: true,
        user: { select: { name: true, phone: true, email: true } },
        passport: { select: { hunterId: true, validTo: true } },
      },
    }),
  ]);
  return { rows, total, page: safePage, pages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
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
      user: { select: { profile: { select: { skills: true } } } },
    },
  });
  if (!booking) return { ok: false, error: "NOT_FOUND" };
  if (booking.status !== "BOOKED") return { ok: false, error: "ALREADY_DECLARED" };

  if ("absent" in outcome) {
    // Only if still BOOKED, so two admins saving at once can't both win.
    const { count } = await prisma.qualificationBooking.updateMany({
      where: { id: booking.id, status: "BOOKED" },
      data: { status: "ABSENT", resultAt: now },
    });
    if (count === 0) return { ok: false, error: "ALREADY_DECLARED" };
    return { ok: true, level: null, score: 0 };
  }

  const areas = AREA_LABELS.map((label, i) => ({
    label,
    score: Math.min(100, Math.max(0, Math.round(outcome.areas[i] ?? 0))),
  }));
  const score = overallScore(areas.map((a) => a.score));
  const level = levelForScore(score, booking.mode);
  const track = booking.job?.title?.trim() || "General";
  const skills = booking.user.profile?.skills ?? [];

  const saved = await prisma.$transaction(async (tx) => {
    // Only if still BOOKED, so two admins saving at once can't both issue a passport.
    const { count } = await tx.qualificationBooking.updateMany({
      where: { id: booking.id, status: "BOOKED" },
      data: {
        status: "RESULT_DECLARED",
        scorePercent: score,
        areaScores: areas,
        level,
        resultAt: now,
      },
    });
    if (count === 0) return false;
    if (level === null) return true;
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
          applicationsTotal: APPLICATIONS_PER_PASSPORT,
          issuedAt: now,
          validTo: addMonths(now, PASSPORT_VALID_MONTHS),
        },
      });
      return true;
    }
    throw new Error("Could not create a unique Hunter ID");
  });

  if (!saved) return { ok: false, error: "ALREADY_DECLARED" };
  return { ok: true, level, score };
}
