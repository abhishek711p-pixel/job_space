import "server-only";
import { mergeSkills } from "@/lib/passport/skills";
import { cache } from "react";
import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { lockSchedule, schedulesFor } from "@/lib/services/qualification-schedule";
import { ONLINE_SCOPE, timesForSchedule } from "@/lib/qualify/schedule";
import { prisma } from "@/lib/db";
import { quickTestSlotMinutes } from "@/lib/env";
import type { LevelValue } from "@/lib/constants";
import type { PassportView } from "@/lib/passport/types";
import { photoUrlFor } from "@/lib/services/photo";
import { CAREER_STAGE_LABELS } from "@/lib/validators/account";
import { getPublishedCmsConfig, readPublishedCmsConfig } from "@/lib/services/cms";
import { clampCmsLevel } from "@/lib/cms/helpers";
import type { CmsLevelConfig } from "@/lib/cms/types";
import {
  addMonths,
  bookableDays,
  formatIstDate,
  isBookableSlot,
  isQuickSlot,
  quickSlotAt,
  istInstant,
  istDayKey,
  levelForAttempt,
  modesForJob,
  modesForLevel,
  roundFormatFor,
  toLevel,
  makeHunterId,
  makePassCode,
  overallScore,
  reattemptOpensAt,
  roundWindow,
  LINK_OPENS_EARLY_MINUTES,
  type RoundModeValue,
} from "@/lib/qualify/rules";
import { canBookAt, centreSelect } from "@/lib/services/centres";

const bookingSelect = {
  id: true,
  passCode: true,
  userId: true,
  jobId: true,
  mode: true,
  targetLevel: true,
  requestedSkills: true,
  lineupxAssessmentId: true,
  centreId: true,
  slotAt: true,
  durationMin: true,
  questions: true,
  status: true,
  scorePercent: true,
  resultNote: true,
  areaScores: true,
  level: true,
  resultAt: true,
  createdAt: true,
  job: { select: { id: true, title: true, company: { select: { name: true } } } },
  centre: { select: centreSelect },
} as const;

export type Booking = Prisma.QualificationBookingGetPayload<{ select: typeof bookingSelect }>;

type AreaScore = { label: string; score: number };

export function readAreaScores(value: unknown): AreaScore[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    return typeof r.label === "string" && typeof r.score === "number"
      ? [{ label: r.label, score: r.score }]
      : [];
  });
}

type QualifyState = {
  passport: PassportView | null;
  upcoming: Booking | null;
  awaitingResult: Booking | null;
  lastResult: Booking | null;
  nextBookableAt: Date | null;
};

async function nextReattemptAt(
  db: Prisma.TransactionClient,
  userId: string,
  days: number,
  now: Date,
) {
  if (days === 0) return null;
  const [row] = await db.$queryRaw<{ resultAt: Date | null }[]>`
    SELECT MAX(COALESCE("resultAt", "slotAt")) AS "resultAt"
    FROM "QualificationBooking"
    WHERE "userId" = ${userId} AND "status" IN ('RESULT_DECLARED', 'ABSENT')
  `;
  if (!row?.resultAt) return null;
  const opens = reattemptOpensAt(row.resultAt, days);
  return opens > now ? opens : null;
}

export async function getQualifyState(userId: string, now = new Date()): Promise<QualifyState> {
  const [cms, bookings, passport] = await Promise.all([
    readPublishedCmsConfig(),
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
    if (b.scorePercent === null && !b.resultNote?.startsWith("Submitted:") &&
      roundWindow(b.slotAt, b.durationMin, cms.rules.linkOpensEarlyMinutes).endsAt > now)
      upcoming ??= b;
    else awaitingResult ??= b;
  }

  const lastResult = bookings.find((b) => b.status === "RESULT_DECLARED") ?? null;
  const nextBookableAt = await nextReattemptAt(prisma, userId, cms.rules.reattemptDays, now);

  return {
    passport,
    upcoming,
    awaitingResult,
    lastResult,
    nextBookableAt,
  };
}

export async function seatsTaken(
  mode: RoundModeValue,
  centreId: string | null,
  now = new Date(),
): Promise<Record<string, number>> {
  const cms = await getPublishedCmsConfig();
  const days = bookableDays(now, cms.rules.bookingWindowDays);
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

export async function centreSeatsTaken(
  centreIds: string[],
  now = new Date(),
): Promise<Record<string, Record<string, number>>> {
  if (centreIds.length === 0) return {};
  const cms = await getPublishedCmsConfig();
  const days = bookableDays(now, cms.rules.bookingWindowDays);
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

type BookError =
  | "PROFILE_INCOMPLETE"
  | "ALREADY_BOOKED"
  | "TOO_SOON"
  | "BAD_CENTRE"
  | "CENTRE_ONLY"
  | "ONLINE_ONLY"
  | "SLOT_GONE"
  | "ALREADY_COVERED";

export async function createBooking(input: {
  userId: string;
  mode: RoundModeValue;
  centreId: string | null;
  slotAt: Date;
  jobId: string | null;
  /** Used only when there is no job. A job's own level always wins. */
  targetLevel?: number | null;
  lineupxAssessmentId?: string;
  now?: Date;
}): Promise<{ ok: true; booking: Booking } | { ok: false; error: BookError; until?: Date }> {
  const now = input.now ?? new Date();

  const profile = await prisma.learnerProfile.findUnique({
    where: { userId: input.userId },
    select: { completedAt: true },
  });
  if (!profile?.completedAt) return { ok: false, error: "PROFILE_INCOMPLETE" };

  // Development can offer a quick slot and let users test levels they already hold.
  const testing = quickTestSlotMinutes !== undefined;
  const quick =
    quickTestSlotMinutes !== undefined &&
    input.mode === "ONLINE" &&
    isQuickSlot(input.slotAt, now, quickTestSlotMinutes);
  // A test slot that slipped into the past while the form was open moves to the next mark.
  const slotAt =
    quick && input.slotAt.getTime() - now.getTime() < 60_000 ? quickSlotAt(now, 2) : input.slotAt;

  const [cms, state, job] = await Promise.all([
    readPublishedCmsConfig(),
    getQualifyState(input.userId, now),
    input.jobId
      ? prisma.job.findUnique({
          where: { id: input.jobId },
          select: { id: true, level: true, roundMode: true, lineupxAssessmentId: true },
        })
      : null,
  ]);
  const jobId = job?.id ?? null;
  // The job poster's level decides the round. With no job, the learner's pick does.
  const targetLevel: LevelValue =
    toLevel(job?.level, cms.levels) ?? toLevel(input.targetLevel, cms.levels) ?? 1;
  // A passport with no applications left covers nothing, so its holder can take a new round.
  const held = state.passport && state.passport.applicationsLeft > 0 ? state.passport.level : 0;

  if (state.upcoming || state.awaitingResult) return { ok: false, error: "ALREADY_BOOKED" };
  if (job) {
    if (!modesForJob(job.roundMode).includes(input.mode)) {
      return { ok: false, error: job.roundMode === "CENTRE" ? "CENTRE_ONLY" : "ONLINE_ONLY" };
    }
  } else if (
    !(input.lineupxAssessmentId && targetLevel <= 3) &&
    !modesForLevel(targetLevel, cms.levels).includes(input.mode)
  ) {
    return { ok: false, error: "CENTRE_ONLY" };
  }
  if (!testing && held >= targetLevel) return { ok: false, error: "ALREADY_COVERED" };
  if (state.nextBookableAt) {
    return { ok: false, error: "TOO_SOON", until: state.nextBookableAt };
  }

  const centreId = input.mode === "CENTRE" ? input.centreId : null;
  if (input.mode === "CENTRE" && (!centreId || !(await canBookAt(centreId, jobId)))) {
    return { ok: false, error: "BAD_CENTRE" };
  }

  const format = roundFormatFor(cms.rules, cms.levels)[input.mode];
  const slotKey = `booking-slot:${input.mode}:${centreId ?? "online"}:${slotAt.toISOString()}`;

  return prisma.$transaction(
    async (tx) => {
      // Always lock user, then slot, so two bookings can't deadlock or both take the last seat.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`booking-user:${input.userId}`}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${slotKey}))`;

      const active = await tx.qualificationBooking.count({
        where: { userId: input.userId, status: "BOOKED" },
      });
      if (active > 0) return { ok: false as const, error: "ALREADY_BOOKED" as const };

      const currentRules = (await readPublishedCmsConfig(tx)).rules;
      const until = await nextReattemptAt(
        tx,
        input.userId,
        currentRules.reattemptDays,
        input.now ?? new Date(),
      );
      if (until) return { ok: false as const, error: "TOO_SOON" as const, until };

      const taken = await tx.qualificationBooking.count({
        where: {
          mode: input.mode,
          status: "BOOKED",
          slotAt,
          ...(input.mode === "CENTRE" ? { centreId } : {}),
        },
      });
      if (!quick) {
        const scope = centreId ?? ONLINE_SCOPE;
        const day = istDayKey(slotAt);
        await lockSchedule(tx, scope);
        const schedule = await schedulesFor([scope], [day], tx);
        const times = timesForSchedule(schedule, scope, day, currentRules);
        if (!isBookableSlot(input.mode, slotAt, now, taken, currentRules, times)) {
          return { ok: false as const, error: "SLOT_GONE" as const };
        }
      }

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
          targetLevel,
          lineupxAssessmentId: job?.lineupxAssessmentId ?? input.lineupxAssessmentId ?? null,
          centreId,
          slotAt,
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
  const cutoff = new Date(now.getTime() + LINK_OPENS_EARLY_MINUTES * 60_000);
  if (!booking || booking.status !== "BOOKED" || booking.slotAt <= cutoff || booking.scorePercent !== null || booking.resultNote?.startsWith("Submitted:")) return false;
  const changed = await prisma.qualificationBooking.updateMany({
    where: { id: booking.id, userId, status: "BOOKED", scorePercent: null, slotAt: { gt: cutoff }, OR: [{ resultNote: null }, { NOT: { resultNote: { startsWith: "Submitted:" } } }] },
    data: { status: "CANCELLED" },
  });
  return changed.count === 1;
}

const passportSelect = {
  hunterId: true,
  booking: { select: { level: true } },
  track: true,
  level: true,
  score: true,
  round: true,
  areaScores: true,
  skills: true,
  assessedSkills: true,
  applicationsTotal: true,
  validTo: true,
  user: {
    select: {
      id: true,
      name: true,
      careerStage: true,
      photoVersion: true,
    },
  },
  _count: { select: { applications: true } },
} as const;

type PassportRow = Prisma.PassportGetPayload<{ select: typeof passportSelect }>;

function toPassportView(p: PassportRow, levels: readonly CmsLevelConfig[]): PassportView {
  return {
    hunterId: p.hunterId,
    name: p.user.name ?? "Learner",
    track: p.track,
    stage: p.user.careerStage ? CAREER_STAGE_LABELS[p.user.careerStage].title : null,
    level: clampCmsLevel(p.level, levels),
    score: p.score,
    round: p.round === "CENTRE" ? "centre" : "online",
    areas: readAreaScores(p.areaScores),
    skills: p.skills,
    assessedSkills: p.assessedSkills,
    applicationsLeft: Math.max(0, p.applicationsTotal - p._count.applications),
    applicationsTotal: p.applicationsTotal,
    validTo: formatIstDate(p.validTo),
    verified: p.booking.level !== null,
    photoUrl: photoUrlFor(p.user),
  };
}

async function getUserPassport(userId: string, now = new Date()): Promise<PassportView | null> {
  const [cms, rows] = await Promise.all([
    getPublishedCmsConfig(),
    prisma.passport.findMany({
      where: { userId, validTo: { gt: now }, booking: { level: { not: null } } },
      orderBy: [{ level: "desc" }, { issuedAt: "desc" }],
      take: 1,
      select: passportSelect,
    }),
  ]);
  return rows[0] ? toPassportView(rows[0], cms.levels) : null;
}

/**
 * A passport by its Passport ID, for its public share page. No photo: the photo endpoint
 * is private, so the page shows initials.
 */
export async function getSharedPassport(
  hunterId: string,
  now = new Date(),
): Promise<{ passport: PassportView; valid: boolean } | null> {
  const [cms, row] = await Promise.all([
    getPublishedCmsConfig(),
    prisma.passport.findUnique({ where: { hunterId }, select: passportSelect }),
  ]);
  if (!row) return null;
  return {
    passport: { ...toPassportView(row, cms.levels), photoUrl: null },
    valid: row.validTo > now && row.booking.level !== null,
  };
}

type RoundResult = {
  booking: Booking;
  passport: PassportView | null;
  areas: AreaScore[];
  nextBookableAt: Date | null;
};

export async function getRoundResult(
  userId: string,
  passCode: string,
  now = new Date(),
): Promise<RoundResult | null> {
  const booking = await getBookingByCode(userId, passCode);
  if (!booking) return null;
  const declared = booking.status === "RESULT_DECLARED" || booking.status === "ABSENT";
  const [cms, passport, state] = declared
    ? await Promise.all([
        getPublishedCmsConfig(),
        booking.level !== null
          ? prisma.passport.findFirst({
              where: { userId: booking.userId, booking: { level: { not: null } } },
              orderBy: [{ issuedAt: "desc" }, { id: "desc" }],
              select: passportSelect,
            })
          : null,
        getQualifyState(userId, now),
      ])
    : [null, null, null];
  return {
    booking,
    passport: passport && cms ? toPassportView(passport, cms.levels) : null,
    areas: readAreaScores(booking.areaScores),
    nextBookableAt: state?.nextBookableAt ?? null,
  };
}

export const ADMIN_PAGE_SIZE = 50;

export type AdminBookingFilter = "open" | "awaiting" | "upcoming" | "done";

function adminBookingWhere(
  filter: AdminBookingFilter,
  now: Date,
): Prisma.QualificationBookingWhereInput {
  if (filter === "open" || filter === "upcoming") {
    return {
      status: "BOOKED",
      slotAt: { gt: now },
      scorePercent: null,
      OR: [{ resultNote: null }, { NOT: { resultNote: { startsWith: "Submitted:" } } }],
    };
  }
  if (filter === "awaiting") {
    return {
      status: "BOOKED",
      OR: [
        { slotAt: { lte: now } },
        { scorePercent: { not: null } },
        { resultNote: { startsWith: "Submitted:" } },
      ],
    };
  }
  return { status: { in: ["RESULT_DECLARED", "ABSENT", "CANCELLED"] } };
}

export async function listBookingsForAdmin(filter: AdminBookingFilter, page = 1, now = new Date()) {
  const where = adminBookingWhere(filter, now);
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

/** Counts for the admin round tabs. Each is one indexed count. */
export async function countBookingsForAdmin(
  now = new Date(),
): Promise<Record<AdminBookingFilter, number>> {
  const filters: AdminBookingFilter[] = ["open", "awaiting", "upcoming", "done"];
  const counts = await Promise.all(
    filters.map((f) => prisma.qualificationBooking.count({ where: adminBookingWhere(f, now) })),
  );
  return Object.fromEntries(filters.map((f, i) => [f, counts[i] ?? 0])) as Record<
    AdminBookingFilter,
    number
  >;
}

/** The newest open bookings, for the dashboard and the applications page. */
export async function recentBookingsForAdmin(
  limit = 5,
  opts: { jobId?: string; forJobsOnly?: boolean } = {},
) {
  const where: Prisma.QualificationBookingWhereInput = {
    status: "BOOKED",
    ...(opts.jobId ? { jobId: opts.jobId } : opts.forJobsOnly ? { jobId: { not: null } } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.qualificationBooking.count({ where }),
    prisma.qualificationBooking.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
      select: {
        id: true,
        passCode: true,
        mode: true,
        slotAt: true,
        createdAt: true,
        user: { select: { name: true, phone: true } },
        centre: { select: { name: true } },
        job: { select: { id: true, title: true, company: { select: { name: true } } } },
      },
    }),
  ]);
  return { total, rows };
}

type DeclareResult =
  | {
      ok: true;
      level: LevelValue | null;
      score: number;
      target: LevelValue;
      /** What happened to the learner's passport. */
      passport: "issued" | "upgraded" | "kept" | null;
    }
  | { ok: false; error: "NOT_FOUND" | "ALREADY_DECLARED" | "SKILL_ASSESSMENT_REQUIRED" };

export async function declareResult(
  bookingId: string,
  outcome:
    | { absent: true }
    /** Scored by hand in admin, one number per area named in CMS Rules. */
    | { areas: number[]; assessedSkills?: string[] }
    /** Scored by the test itself: its own section names and its overall percentage. */
    | {
        sections: {
          areas: { label: string; score: number }[];
          overall: number;
          assessedSkills?: string[];
        };
      },
  now = new Date(),
): Promise<DeclareResult> {
  const [cms, booking] = await Promise.all([
    readPublishedCmsConfig(),
    prisma.qualificationBooking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        userId: true,
        mode: true,
        targetLevel: true,
        requestedSkills: true,
        status: true,
        job: { select: { category: { select: { name: true } } } },
        user: { select: { profile: { select: { skills: true } } } },
      },
    }),
  ]);
  if (!booking) return { ok: false, error: "NOT_FOUND" };
  if (booking.status !== "BOOKED") return { ok: false, error: "ALREADY_DECLARED" };
  if (booking.requestedSkills.length && "areas" in outcome) return { ok: false, error: "SKILL_ASSESSMENT_REQUIRED" };

  if ("absent" in outcome) {
    const { count } = await prisma.qualificationBooking.updateMany({
      where: { id: booking.id, status: "BOOKED" },
      data: { status: "ABSENT", resultAt: now },
    });
    if (count === 0) return { ok: false, error: "ALREADY_DECLARED" };
    return {
      ok: true,
      level: null,
      score: 0,
      target: toLevel(booking.targetLevel, cms.levels) ?? 1,
      passport: null,
    };
  }

  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
  const areas =
    "sections" in outcome
      ? outcome.sections.areas.map((a) => ({ label: a.label.slice(0, 40), score: clamp(a.score) }))
      : cms.rules.areaLabels.map((label, i) => ({ label, score: clamp(outcome.areas[i] ?? 0) }));
  const score =
    "sections" in outcome
      ? clamp(outcome.sections.overall)
      : overallScore(areas.map((a) => a.score));
  const target = toLevel(booking.targetLevel, cms.levels) ?? 1;
  const level = levelForAttempt(score, target, cms.levels);
  // The passport names the job's category (Tech, Sales and ops, ...), not one job's title,
  // so it reads as the learner's area. Rounds booked without a job say General.
  const track = booking.job?.category?.name?.trim() || "General";
  const rawAssessedSkills =
    "sections" in outcome ? outcome.sections.assessedSkills : outcome.assessedSkills;
  const assessedSkills = mergeSkills(rawAssessedSkills ?? [], [], 20);
  const skills = booking.user.profile?.skills ?? [];

  const saved = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`apply:${booking.userId}`}))`;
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
    if (level === null) return "none" as const;

    const fresh = {
      bookingId: booking.id,
      track: track.slice(0, 60),
      level,
      score,
      round: booking.mode,
      areaScores: areas,
      skills,
      assessedSkills,
      issuedAt: now,
      validTo: addMonths(now, cms.rules.passportValidMonths),
    };
    const current = await tx.passport.findFirst({
      where: { userId: booking.userId },
      orderBy: [{ issuedAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        level: true,
        validTo: true,
        skills: true,
        booking: { select: { level: true } },
        applicationsTotal: true,
        _count: { select: { applications: true } },
      },
    });
    // Historical skill-only rounds cannot modify an issued passport.
    if (booking.requestedSkills.length) return "none" as const;
    if (current) {
      const stillValid = current.validTo > now && current.booking.level !== null;
      const usedUp = current._count.applications >= current.applicationsTotal;
      if (stillValid && current.level > level && !usedUp) return "kept" as const;
      await tx.passport.update({
        where: { id: current.id },
        data: {
          ...fresh,
          skills: current.skills,
          applicationsTotal: current._count.applications + cms.rules.applicationsPerPassport,
        },
      });
      return "upgraded" as const;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const hunterId = makeHunterId(track, now, randomInt);
      const clash = await tx.passport.findUnique({ where: { hunterId }, select: { id: true } });
      if (clash) continue;
      await tx.passport.create({
        data: {
          ...fresh,
          hunterId,
          userId: booking.userId,
          applicationsTotal: cms.rules.applicationsPerPassport,
        },
      });
      return "issued" as const;
    }
    throw new Error("Could not create a unique Passport ID");
  });

  if (!saved) return { ok: false, error: "ALREADY_DECLARED" };
  return { ok: true, level, score, target, passport: saved === "none" ? null : saved };
}
