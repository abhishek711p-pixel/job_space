import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { istInstant } from "@/lib/qualify/rules";
import { ONLINE_SCOPE } from "@/lib/qualify/schedule";

export function schedulesFor(
  scopes: string[],
  days: string[],
  db: Prisma.TransactionClient = prisma,
) {
  return db.qualificationSchedule.findMany({
    where: { scope: { in: scopes }, day: { in: ["", ...days] } },
  });
}

export function lockSchedule(tx: Prisma.TransactionClient, scope: string, writing = false) {
  const key = `qualification-schedule:${scope}`;
  return writing
    ? tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`
    : tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtextextended(${key}, 0))`;
}

export async function saveSchedule(scope: string, day: string, times: string[]) {
  return prisma.$transaction(async (tx) => {
    if (
      scope !== ONLINE_SCOPE &&
      !(await tx.centre.findUnique({ where: { id: scope }, select: { id: true } }))
    )
      return false;
    await lockSchedule(tx, scope, true);
    await tx.qualificationSchedule.upsert({
      where: { scope_day: { scope, day } },
      create: { scope, day, times },
      update: { times },
    });
    return true;
  });
}

export function scheduleCentres() {
  return prisma.centre.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, city: true, active: true },
  });
}

function registrationsWhere(scope: string) {
  return scope === ONLINE_SCOPE
    ? { mode: "ONLINE" as const }
    : { mode: "CENTRE" as const, centreId: scope };
}

export function slotCounts(scope: string, day: string) {
  return prisma.qualificationBooking.groupBy({
    by: ["slotAt", "status"],
    where: {
      ...registrationsWhere(scope),
      slotAt: {
        gte: istInstant(day, "00:00"),
        lt: new Date(istInstant(day, "00:00").getTime() + 86_400_000),
      },
    },
    _count: { _all: true },
  });
}

export const ROSTER_PAGE_SIZE = 50;

export function slotRoster(scope: string, at: Date, page: number) {
  return prisma.qualificationBooking.findMany({
    where: { ...registrationsWhere(scope), slotAt: at },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    skip: (page - 1) * ROSTER_PAGE_SIZE,
    take: ROSTER_PAGE_SIZE,
    select: {
      id: true,
      passCode: true,
      status: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  });
}
