import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma, prismaRead } from "@/lib/db";
import { ADMIN_COUNT_CAP, decodeAdminCursor, encodeAdminCursor } from "@/lib/admin/pagination";

export const LEARNER_PAGE_SIZE = 25;

export const LEARNER_FILTERS = [
  "all",
  "registered",
  "level1",
  "level2",
  "level3",
  "level4",
  "level5",
  "level6",
  "none",
  "booked",
] as const;
export type LearnerFilter = (typeof LEARNER_FILTERS)[number];

export function isLearnerFilter(value: unknown): value is LearnerFilter {
  return typeof value === "string" && (LEARNER_FILTERS as readonly string[]).includes(value);
}

/** Everyone who has booked or taken a round. Cancelled-only learners are left out. */
const tookPart: Prisma.UserWhereInput = { bookings: { some: { status: { not: "CANCELLED" } } } };

function filterWhere(filter: LearnerFilter, now: Date): Prisma.UserWhereInput {
  const valid = { validTo: { gt: now }, booking: { level: { not: null } } };
  if (filter === "registered") {
    return {};
  }
  if (filter.startsWith("level")) {
    const level = Number(filter.slice(5));
    if (Number.isInteger(level) && level >= 1 && level <= 6) {
      return { passports: { some: { level, ...valid } } };
    }
  }
  switch (filter) {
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
  booking: { select: { level: true } },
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
  page?: number;
  cursor?: string;
  dir?: "next" | "prev";
  sort?: "newest" | "name_asc";
  now?: Date;
}) {
  const now = opts.now ?? new Date();
  const sort = opts.sort === "name_asc" ? "name_asc" : "newest";
  const dir: "next" | "prev" = opts.dir === "prev" ? "prev" : "next";
  const rawCursor = decodeAdminCursor(opts.cursor);
  const decoded = rawCursor && (sort === "name_asc" || !Number.isNaN(Date.parse(String(rawCursor.s)))) ? rawCursor : null;

  const where: Prisma.UserWhereInput = {
    AND: [filterWhere(opts.filter, now), searchWhere(opts.q)],
  };

  const orderBy: Prisma.UserOrderByWithRelationInput[] =
    sort === "name_asc"
      ? dir === "prev"
        ? [{ name: { sort: "desc", nulls: "first" } }, { id: "desc" }]
        : [{ name: { sort: "asc", nulls: "last" } }, { id: "asc" }]
      : dir === "prev"
        ? [{ createdAt: "asc" }, { id: "asc" }]
        : [{ createdAt: "desc" }, { id: "desc" }];

  const cursorWhere: Prisma.UserWhereInput | undefined = decoded
    ? sort === "name_asc"
      ? decoded.s === 0
        ? { OR: [
            { name: null, id: dir === "prev" ? { lt: decoded.id } : { gt: decoded.id } },
            ...(dir === "prev" ? [{ name: { not: null } }] : []),
          ] }
        : { OR: [
            { name: dir === "prev" ? { lt: String(decoded.s) } : { gt: String(decoded.s) } },
            { name: String(decoded.s), id: dir === "prev" ? { lt: decoded.id } : { gt: decoded.id } },
            ...(dir === "next" ? [{ name: null }] : []),
          ] }
      : (() => {
          const dt = new Date(String(decoded.s));
          if (Number.isNaN(dt.getTime())) return undefined;
          return {
            OR:
              dir === "prev"
                ? [
                    { createdAt: { gt: dt } },
                    { AND: [{ createdAt: dt }, { id: { gt: decoded.id } }] },
                  ]
                : [
                    { createdAt: { lt: dt } },
                    { AND: [{ createdAt: dt }, { id: { lt: decoded.id } }] },
                  ],
          };
        })()
    : undefined;

  const pageWhere: Prisma.UserWhereInput = cursorWhere ? { AND: [where, cursorWhere] } : where;

  const [countedRows, fetchedRows] = await Promise.all([
    prismaRead.user.findMany({ where, select: { id: true }, take: ADMIN_COUNT_CAP + 1 }),
    prismaRead.user.findMany({
      where: pageWhere,
      orderBy,
      take: LEARNER_PAGE_SIZE + 1,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        city: true,
        createdAt: true,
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

  const hasMoreWindow = fetchedRows.length > LEARNER_PAGE_SIZE;
  const sliced = fetchedRows.slice(0, LEARNER_PAGE_SIZE);
  const rows = dir === "prev" && decoded ? [...sliced].reverse() : sliced;

  const cursorFor = (u: (typeof rows)[number]) =>
    sort === "name_asc"
      ? encodeAdminCursor(u.name ?? 0, u.id)
      : encodeAdminCursor(u.createdAt.toISOString(), u.id);

  const hasPrev = dir === "prev" ? hasMoreWindow : Boolean(decoded);
  const hasNext = dir === "prev" ? rows.length > 0 : hasMoreWindow;

  return {
    rows,
    total: Math.min(countedRows.length, ADMIN_COUNT_CAP),
    totalCapped: countedRows.length > ADMIN_COUNT_CAP,
    hasPrev,
    hasNext,
    prevCursor: hasPrev && rows[0] ? cursorFor(rows[0]) : null,
    nextCursor: hasNext && rows.length > 0 ? cursorFor(rows[rows.length - 1]!) : null,
  };
}

/** Counts for the filter chips and the dashboard. */
export async function countLearnersForAdmin(
  now = new Date(),
): Promise<Record<LearnerFilter, number>> {
  const counts = await Promise.all(
    LEARNER_FILTERS.map((f) => prismaRead.user.count({ where: filterWhere(f, now) })),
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
          targetRoles: true,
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
