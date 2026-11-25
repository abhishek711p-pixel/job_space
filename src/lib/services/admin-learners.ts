import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export const LEARNER_PAGE_SIZE = 25;

export const LEARNER_FILTERS = ["all", "level1", "level2", "level3", "none", "booked"] as const;
export type LearnerFilter = (typeof LEARNER_FILTERS)[number];

export function isLearnerFilter(value: unknown): value is LearnerFilter {
  return typeof value === "string" && (LEARNER_FILTERS as readonly string[]).includes(value);
}

/** Everyone who has booked or taken a round. Cancelled-only learners are left out. */
const tookPart: Prisma.UserWhereInput = { bookings: { some: { status: { not: "CANCELLED" } } } };

function filterWhere(filter: LearnerFilter, now: Date): Prisma.UserWhereInput {
  const valid = { validTo: { gt: now } };
  switch (filter) {
    case "level1":
      return { passports: { some: { level: 1, ...valid } } };
    case "level2":
      return { passports: { some: { level: 2, ...valid } } };
    case "level3":
      return { passports: { some: { level: 3, ...valid } } };
    case "none":
      return { AND: [tookPart, { passports: { none: valid } }] };
    case "booked":
      return { bookings: { some: { status: "BOOKED" } } };
    default:
      return tookPart;
  }
}

function searchWhere(q: string): Prisma.UserWhereInput {
  const text = q.trim().slice(0, 80);
  if (!text) return {};
  const digits = text.replace(/\D/g, "");
  return {
    OR: [
      { name: { contains: text, mode: "insensitive" } },
      { email: { contains: text, mode: "insensitive" } },
      ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
      { passports: { some: { hunterId: { equals: text.toUpperCase() } } } },
    ],
  };
}

const passportSummary = {
  id: true,
  hunterId: true,
  level: true,
  score: true,
  round: true,
  issuedAt: true,
  validTo: true,
  applicationsTotal: true,
  _count: { select: { applications: true } },
} as const;

export async function listLearnersForAdmin(opts: {
  filter: LearnerFilter;
  q: string;
  page: number;
  now?: Date;
}) {
  const now = opts.now ?? new Date();
  const where: Prisma.UserWhereInput = {
    AND: [filterWhere(opts.filter, now), searchWhere(opts.q)],
  };
  const page = Math.max(1, Math.floor(opts.page) || 1);

  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * LEARNER_PAGE_SIZE,
      take: LEARNER_PAGE_SIZE,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        city: true,
        passports: {
          orderBy: [{ issuedAt: "desc" }, { id: "desc" }],
          take: 1,
          select: passportSummary,
        },
        bookings: {
          where: { status: { not: "CANCELLED" } },
          orderBy: [{ slotAt: "desc" }, { id: "desc" }],
          take: 1,
          select: {
            slotAt: true,
            status: true,
            mode: true,
            targetLevel: true,
            scorePercent: true,
            level: true,
          },
        },
        _count: {
          select: { bookings: { where: { status: { in: ["RESULT_DECLARED", "ABSENT"] } } } },
        },
      },
    }),
  ]);

  return {
    rows,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / LEARNER_PAGE_SIZE)),
  };
}

/** Counts for the filter chips and the dashboard. One indexed count each. */
export async function countLearnersForAdmin(
  now = new Date(),
): Promise<Record<LearnerFilter, number>> {
  const counts = await Promise.all(
    LEARNER_FILTERS.map((f) => prisma.user.count({ where: filterWhere(f, now) })),
  );
  return Object.fromEntries(LEARNER_FILTERS.map((f, i) => [f, counts[i] ?? 0])) as Record<
    LearnerFilter,
    number
  >;
}

export async function getLearnerForAdmin(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      city: true,
      college: true,
      gradYear: true,
      careerStage: true,
      createdAt: true,
      profile: {
        select: {
          skills: true,
          targetRole: true,
          totalExpYears: true,
          expectedCtc: true,
          noticePeriod: true,
          completedAt: true,
        },
      },
      passports: {
        orderBy: [{ issuedAt: "desc" }, { id: "desc" }],
        select: { ...passportSummary, track: true },
      },
      bookings: {
        orderBy: [{ slotAt: "desc" }, { id: "desc" }],
        take: 100,
        select: {
          id: true,
          passCode: true,
          mode: true,
          targetLevel: true,
          slotAt: true,
          status: true,
          scorePercent: true,
          areaScores: true,
          level: true,
          resultAt: true,
          centre: { select: { name: true } },
          job: { select: { title: true, company: { select: { name: true } } } },
        },
      },
      applications: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 100,
        select: {
          id: true,
          status: true,
          level: true,
          createdAt: true,
          job: { select: { id: true, title: true, company: { select: { name: true } } } },
        },
      },
    },
  });
}
