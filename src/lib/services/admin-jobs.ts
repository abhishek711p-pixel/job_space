import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma, prismaRead } from "@/lib/db";
import type { JobStatusValue, JobTypeValue, WorkModeValue } from "@/lib/constants";
import {
  ADMIN_COUNT_CAP,
  ADMIN_PAGE_SIZE,
  decodeAdminCursor,
  encodeAdminCursor,
  type AdminCursor,
} from "@/lib/admin/pagination";
import {
  CATEGORIES_CACHE_TAG,
  getRecentCategoriesForDashboard,
} from "@/lib/services/admin-categories";
import { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

export { ADMIN_PAGE_SIZE };
export const ADMIN_DASHBOARD_CACHE_TAG = "admin-dashboard";

export const ADMIN_JOB_SORTS = [
  "updated_desc",
  "created_desc",
  "applicants_desc",
  "title_asc",
] as const;
export type AdminJobSort = (typeof ADMIN_JOB_SORTS)[number];

export const ADMIN_JOB_DATE_RANGES = ["all", "7d", "30d", "90d"] as const;
export type AdminJobDateRange = (typeof ADMIN_JOB_DATE_RANGES)[number];

const DASHBOARD_PREVIEW_LIMIT = 5;

export async function getAdminStats() {
  "use cache";
  cacheTag(ADMIN_DASHBOARD_CACHE_TAG, JOBS_CACHE_TAG, CATEGORIES_CACHE_TAG);
  cacheLife("minutes");

  const [
    statusCounts,
    applicationsCount,
    totalCategories,
    recentJobsRaw,
    categoryPreview,
    recentUsersRaw,
    recentAppsRaw,
  ] = await Promise.all([
    prismaRead.$queryRaw<{ status: string; count: number }[]>`
      SELECT j."status"::text AS status, count(*)::int AS count
      FROM "Job" j
      GROUP BY j."status"`,
    prismaRead.application.count(),
    prismaRead.category.count(),
    prismaRead.job.findMany({
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: DASHBOARD_PREVIEW_LIMIT + 1,
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        updatedAt: true,
        company: { select: { name: true, logoColor: true, logoUrl: true } },
        category: { select: { name: true } },
      },
    }),
    getRecentCategoriesForDashboard(DASHBOARD_PREVIEW_LIMIT),
    prismaRead.user.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: DASHBOARD_PREVIEW_LIMIT + 1,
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
          select: { level: true, validTo: true, booking: { select: { level: true } } },
        },
      },
    }),
    prismaRead.application.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: DASHBOARD_PREVIEW_LIMIT + 1,
      select: {
        id: true,
        status: true,
        createdAt: true,
        user: { select: { name: true, phone: true } },
        job: { select: { id: true, title: true, company: { select: { name: true } } } },
      },
    }),
  ]);

  const countByStatus = new Map(statusCounts.map((r) => [r.status, r.count]));
  const published = countByStatus.get("PUBLISHED") ?? 0;
  const closed = countByStatus.get("CLOSED") ?? 0;
  const drafts = countByStatus.get("DRAFT") ?? 0;

  return {
    published,
    closed,
    drafts,
    applicants: applicationsCount,
    totalCategories,
    categories: categoryPreview.items,
    hasMoreCategories: categoryPreview.hasMore,
    recent: recentJobsRaw.slice(0, DASHBOARD_PREVIEW_LIMIT),
    hasMoreJobs: recentJobsRaw.length > DASHBOARD_PREVIEW_LIMIT,
    recentUsers: recentUsersRaw.slice(0, DASHBOARD_PREVIEW_LIMIT),
    hasMoreUsers: recentUsersRaw.length > DASHBOARD_PREVIEW_LIMIT,
    recentApplications: recentAppsRaw.slice(0, DASHBOARD_PREVIEW_LIMIT),
    hasMoreApplications: recentAppsRaw.length > DASHBOARD_PREVIEW_LIMIT,
  };
}

export type AdminJobRow = {
  id: string;
  slug: string;
  title: string;
  city: string;
  workMode: WorkModeValue;
  type: JobTypeValue;
  salaryMin: number | null;
  salaryMax: number | null;
  stipendMin: number | null;
  stipendMax: number | null;
  openings: number | null;
  applicantsCount: number;
  status: JobStatusValue;
  level: number;
  updatedAt: string;
  createdAt: string;
  company: { name: string; logoColor: string | null; logoUrl: string | null };
  category: { name: string; slug: string };
};

type RawAdminJobRow = {
  id: string;
  slug: string;
  title: string;
  city: string;
  workMode: WorkModeValue;
  type: JobTypeValue;
  salaryMin: number | null;
  salaryMax: number | null;
  stipendMin: number | null;
  stipendMax: number | null;
  openings: number | null;
  applicantsCount: number;
  status: JobStatusValue;
  level: number;
  updatedAt: Date | string;
  createdAt: Date | string;
  companyName: string;
  logoColor: string | null;
  logoUrl: string | null;
  categoryName: string;
  categorySlug: string;
};

export type AdminJobFilters = {
  status?: JobStatusValue;
  category?: string;
  workMode?: WorkModeValue;
  type?: JobTypeValue;
  dateRange?: AdminJobDateRange;
  sort?: AdminJobSort;
  search?: string;
  cursor?: string;
  dir?: "next" | "prev";
};

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

function jobsWhereSql(f: AdminJobFilters): Prisma.Sql {
  const clauses: Prisma.Sql[] = [Prisma.sql`TRUE`];
  if (f.status) clauses.push(Prisma.sql`j."status" = CAST(${f.status} AS "JobStatus")`);
  if (f.workMode) clauses.push(Prisma.sql`j."workMode" = CAST(${f.workMode} AS "WorkMode")`);
  if (f.type) clauses.push(Prisma.sql`j."type" = CAST(${f.type} AS "JobType")`);
  if (f.category) {
    clauses.push(
      Prisma.sql`j."categoryId" = (SELECT c."id" FROM "Category" c WHERE c."slug" = ${f.category})`,
    );
  }
  if (f.dateRange && f.dateRange !== "all") {
    const days = f.dateRange === "7d" ? 7 : f.dateRange === "30d" ? 30 : 90;
    const cutoff = new Date(Date.now() - days * 86_400_000);
    clauses.push(Prisma.sql`j."updatedAt" >= ${cutoff}`);
  }
  const cleanSearch = f.search?.trim() ?? "";
  if (cleanSearch.length > 0) {
    const lower = cleanSearch.toLowerCase();
    const pattern = `%${escapeLike(lower)}%`;
    clauses.push(
      Prisma.sql`(j."searchVector" @@ plainto_tsquery('english', ${cleanSearch}) OR j."searchText" ILIKE ${pattern})`,
    );
  }
  return Prisma.join(clauses, " AND ");
}

function jobsOrderSql(sort: AdminJobSort, dir: "next" | "prev"): Prisma.Sql {
  const prev = dir === "prev";
  switch (sort) {
    case "created_desc":
      return prev
        ? Prisma.sql`j."createdAt" ASC, j."id" ASC`
        : Prisma.sql`j."createdAt" DESC, j."id" DESC`;
    case "applicants_desc":
      return prev
        ? Prisma.sql`j."applicantsCount" ASC, j."id" ASC`
        : Prisma.sql`j."applicantsCount" DESC, j."id" DESC`;
    case "title_asc":
      return prev ? Prisma.sql`j."title" DESC, j."id" DESC` : Prisma.sql`j."title" ASC, j."id" ASC`;
    default:
      return prev
        ? Prisma.sql`j."updatedAt" ASC, j."id" ASC`
        : Prisma.sql`j."updatedAt" DESC, j."id" DESC`;
  }
}

function jobsCursorSql(
  sort: AdminJobSort,
  dir: "next" | "prev",
  cursor: AdminCursor,
): Prisma.Sql | null {
  const prev = dir === "prev";
  switch (sort) {
    case "created_desc": {
      const dt = new Date(String(cursor.s));
      if (Number.isNaN(dt.getTime())) return null;
      const op = Prisma.raw(prev ? ">" : "<");
      return Prisma.sql`(j."createdAt", j."id") ${op} (CAST(${dt.toISOString()} AS timestamptz) AT TIME ZONE 'UTC', ${cursor.id})`;
    }
    case "applicants_desc": {
      const n = Number(cursor.s);
      if (!Number.isFinite(n)) return null;
      const op = Prisma.raw(prev ? ">" : "<");
      return Prisma.sql`(j."applicantsCount", j."id") ${op} (${Math.trunc(n)}, ${cursor.id})`;
    }
    case "title_asc": {
      const title = String(cursor.s);
      const op = Prisma.raw(prev ? "<" : ">");
      return Prisma.sql`(j."title", j."id") ${op} (${title}, ${cursor.id})`;
    }
    default: {
      const dt = new Date(String(cursor.s));
      if (Number.isNaN(dt.getTime())) return null;
      const op = Prisma.raw(prev ? ">" : "<");
      return Prisma.sql`(j."updatedAt", j."id") ${op} (CAST(${dt.toISOString()} AS timestamptz) AT TIME ZONE 'UTC', ${cursor.id})`;
    }
  }
}

function jobCursorForRow(sort: AdminJobSort, row: AdminJobRow): string {
  switch (sort) {
    case "created_desc":
      return encodeAdminCursor(row.createdAt, row.id);
    case "applicants_desc":
      return encodeAdminCursor(row.applicantsCount, row.id);
    case "title_asc":
      return encodeAdminCursor(row.title, row.id);
    default:
      return encodeAdminCursor(row.updatedAt, row.id);
  }
}

export async function listAdminJobs(filters: AdminJobFilters) {
  const sort: AdminJobSort = filters.sort ?? "updated_desc";
  const dir: "next" | "prev" = filters.dir === "prev" ? "prev" : "next";
  const decoded = decodeAdminCursor(filters.cursor);
  const baseWhere = jobsWhereSql(filters);
  const cursorPred = decoded ? jobsCursorSql(sort, dir, decoded) : null;
  const pageWhere = cursorPred ? Prisma.sql`${baseWhere} AND ${cursorPred}` : baseWhere;

  const [rawRows, countRows] = await Promise.all([
    prismaRead.$queryRaw<RawAdminJobRow[]>`
      SELECT
        j."id", j."slug", j."title", j."city", j."workMode", j."type",
        j."salaryMin", j."salaryMax", j."stipendMin", j."stipendMax",
        j."openings", j."applicantsCount", j."status", j."level",
        j."updatedAt", j."createdAt",
        comp."name" AS "companyName", comp."logoColor", comp."logoUrl",
        cat."name" AS "categoryName", cat."slug" AS "categorySlug"
      FROM "Job" j
      INNER JOIN "Company" comp ON comp."id" = j."companyId"
      INNER JOIN "Category" cat ON cat."id" = j."categoryId"
      WHERE ${pageWhere}
      ORDER BY ${jobsOrderSql(sort, dir)}
      LIMIT ${ADMIN_PAGE_SIZE + 1}`,
    prismaRead.$queryRaw<{ count: number }[]>`
      SELECT count(*)::int AS count FROM (
        SELECT 1 FROM "Job" j WHERE ${baseWhere} LIMIT ${ADMIN_COUNT_CAP + 1}
      ) AS matched`,
  ]);

  const hasMoreWindow = rawRows.length > ADMIN_PAGE_SIZE;
  const sliced = rawRows.slice(0, ADMIN_PAGE_SIZE);
  const ordered = dir === "prev" && decoded ? [...sliced].reverse() : sliced;

  const jobs: AdminJobRow[] = ordered.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    city: r.city,
    workMode: r.workMode,
    type: r.type,
    salaryMin: r.salaryMin,
    salaryMax: r.salaryMax,
    stipendMin: r.stipendMin,
    stipendMax: r.stipendMax,
    openings: r.openings,
    applicantsCount: r.applicantsCount,
    status: r.status,
    level: r.level,
    updatedAt: new Date(r.updatedAt).toISOString(),
    createdAt: new Date(r.createdAt).toISOString(),
    company: { name: r.companyName, logoColor: r.logoColor, logoUrl: r.logoUrl },
    category: { name: r.categoryName, slug: r.categorySlug },
  }));

  const counted = countRows[0]?.count ?? 0;
  const hasPrev = dir === "prev" ? hasMoreWindow : Boolean(decoded);
  const hasNext = dir === "prev" ? jobs.length > 0 : hasMoreWindow;

  return {
    jobs,
    total: Math.min(counted, ADMIN_COUNT_CAP),
    totalCapped: counted > ADMIN_COUNT_CAP,
    hasPrev,
    hasNext,
    prevCursor: hasPrev && jobs[0] ? jobCursorForRow(sort, jobs[0]) : null,
    nextCursor: hasNext && jobs.length > 0 ? jobCursorForRow(sort, jobs[jobs.length - 1]!) : null,
  };
}

export function getCategoryOptions() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    take: 500,
    select: { slug: true, name: true },
  });
}

export async function ensureCategory(name: string, slug: string) {
  const existing = await prisma.category.findFirst({
    where: {
      OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }],
    },
    select: { slug: true },
  });
  if (existing) return existing.slug;

  const last = await prisma.category.findFirst({
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  const created = await prisma.category.upsert({
    where: { slug },
    create: { slug, name, sortOrder: (last?.sortOrder ?? 0) + 1 },
    update: {},
    select: { slug: true },
  });
  return created.slug;
}

export async function deleteJobAdmin(id: string): Promise<{ ok: boolean; message: string }> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.job.findUnique({
      where: { id },
      select: { id: true, title: true },
    });
    if (!existing) {
      return { ok: false, message: "This job no longer exists." };
    }
    await tx.$queryRaw`SELECT id FROM "Job" WHERE id = ${id} FOR UPDATE`;
    const applications = await tx.application.count({ where: { jobId: id } });
    const bookings = await tx.qualificationBooking.count({ where: { jobId: id } });
    if (applications > 0 || bookings > 0) {
      await tx.job.update({ where: { id }, data: { status: "CLOSED" } });
      return { ok: true, message: `Archived job "${existing.title}" and retained its application and qualification history.` };
    }
    await tx.job.delete({ where: { id } });
    return { ok: true, message: `Deleted job "${existing.title}".` };
  });
}
