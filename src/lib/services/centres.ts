import "server-only";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { prisma } from "@/lib/db";
import type { Centre, CentreInput } from "@/lib/qualify/centres";

const CENTRES_CACHE_TAG = "centres";

export const centreSelect = {
  id: true,
  name: true,
  brand: true,
  address: true,
  city: true,
  state: true,
  pincode: true,
  latitude: true,
  longitude: true,
} as const;

export async function activeCentres(): Promise<Centre[]> {
  "use cache";
  cacheTag(CENTRES_CACHE_TAG);
  cacheLife("hours");
  return prisma.centre.findMany({
    where: { active: true },
    orderBy: [{ state: "asc" }, { city: "asc" }, { name: "asc" }],
    select: centreSelect,
  });
}

export async function centresForBooking(jobId: string | null): Promise<Centre[]> {
  if (!jobId) return activeCentres();
  return prisma.centre.findMany({
    where: { active: true, jobs: { some: { jobId } } },
    orderBy: [{ state: "asc" }, { city: "asc" }, { name: "asc" }],
    select: centreSelect,
  });
}

export async function canBookAt(centreId: string, jobId: string | null): Promise<boolean> {
  const count = await prisma.centre.count({
    where: { id: centreId, active: true, ...(jobId ? { jobs: { some: { jobId } } } : {}) },
  });
  return count > 0;
}

export async function jobCentreIds(jobId: string): Promise<string[]> {
  const rows = await prisma.jobCentre.findMany({ where: { jobId }, select: { centreId: true } });
  return rows.map((r) => r.centreId);
}

export async function existingActiveCentreIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await prisma.centre.findMany({
    where: { id: { in: ids }, active: true },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}

const ADMIN_CENTRES_PAGE_SIZE = 100;

export async function listCentresForAdmin({
  q = "",
  state = "",
  show = "active",
  page = 1,
}: {
  q?: string;
  state?: string;
  show?: "active" | "off" | "all";
  page?: number;
}) {
  const term = q.trim().slice(0, 80);
  const where = {
    ...(show === "all" ? {} : { active: show === "active" }),
    ...(state ? { state } : {}),
    ...(term
      ? {
          OR: [
            { name: { contains: term, mode: "insensitive" as const } },
            { city: { contains: term, mode: "insensitive" as const } },
            { address: { contains: term, mode: "insensitive" as const } },
            { pincode: { startsWith: term } },
          ],
        }
      : {}),
  };
  const [total, rows, states] = await Promise.all([
    prisma.centre.count({ where }),
    prisma.centre.findMany({
      where,
      orderBy: [{ state: "asc" }, { city: "asc" }, { name: "asc" }],
      skip: (Math.max(1, page) - 1) * ADMIN_CENTRES_PAGE_SIZE,
      take: ADMIN_CENTRES_PAGE_SIZE,
      select: {
        ...centreSelect,
        active: true,
        _count: { select: { jobs: true, bookings: true } },
      },
    }),
    prisma.centre.findMany({
      distinct: ["state"],
      select: { state: true },
      orderBy: { state: "asc" },
    }),
  ]);
  return {
    rows,
    total,
    pages: Math.max(1, Math.ceil(total / ADMIN_CENTRES_PAGE_SIZE)),
    states: states.map((s) => s.state).filter(Boolean),
  };
}

export async function getCentreForAdmin(id: string) {
  return prisma.centre.findUnique({ where: { id }, select: { ...centreSelect, active: true } });
}

export async function createCentre(input: CentreInput): Promise<string> {
  const row = await prisma.centre.create({ data: input, select: { id: true } });
  updateTag(CENTRES_CACHE_TAG);
  return row.id;
}

export async function updateCentre(id: string, input: CentreInput): Promise<boolean> {
  const { count } = await prisma.centre.updateMany({ where: { id }, data: input });
  updateTag(CENTRES_CACHE_TAG);
  return count > 0;
}

export async function setCentreActive(id: string, active: boolean): Promise<void> {
  await prisma.centre.updateMany({ where: { id }, data: { active } });
  updateTag(CENTRES_CACHE_TAG);
}

export async function importCentres(
  centres: CentreInput[],
): Promise<{ added: number; skipped: number }> {
  const key = (c: { name: string; city: string }) =>
    `${c.name.toLowerCase()}|${c.city.toLowerCase()}`;
  const existing = await prisma.centre.findMany({
    where: { name: { in: [...new Set(centres.map((c) => c.name))], mode: "insensitive" } },
    select: { name: true, city: true },
  });
  const seen = new Set(existing.map(key));
  const fresh = centres.filter((c) => {
    const k = key(c);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (fresh.length > 0) await prisma.centre.createMany({ data: fresh });
  updateTag(CENTRES_CACHE_TAG);
  return { added: fresh.length, skipped: centres.length - fresh.length };
}
