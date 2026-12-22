import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma, prismaRead } from "@/lib/db";
import {
  ADMIN_COUNT_CAP,
  ADMIN_PAGE_SIZE,
  decodeAdminCursor,
  encodeAdminCursor,
  type AdminCursor,
} from "@/lib/admin/pagination";
import { cleanCategoryName, slugifyCategory, type CategoryIconValue } from "@/lib/admin/category";

export const CATEGORIES_CACHE_TAG = "admin-categories";

export const CATEGORY_SORTS = [
  "sortOrder_asc",
  "newest",
  "name_asc",
  "name_desc",
  "jobs_desc",
] as const;
export type CategorySort = (typeof CATEGORY_SORTS)[number];

export const CATEGORY_FILTERS = ["all", "with_jobs", "empty"] as const;
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

export type AdminCategoryRow = {
  id: string;
  slug: string;
  name: string;
  icon: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  totalJobs: number;
  publishedJobs: number;
};

type CategoryQueryRow = {
  id: string;
  slug: string;
  name: string;
  icon: string;
  sortOrder: number;
  createdAt: Date | string;
  updatedAt: Date | string;
};

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

function whereSql(search: string | undefined, filter: CategoryFilter): Prisma.Sql {
  const clauses: Prisma.Sql[] = [Prisma.sql`TRUE`];
  const clean = search?.trim() ?? "";
  if (clean.length > 0) {
    const pattern = `%${escapeLike(clean)}%`;
    clauses.push(Prisma.sql`(c."name" ILIKE ${pattern} OR c."slug" ILIKE ${pattern})`);
  }
  if (filter === "with_jobs") {
    clauses.push(Prisma.sql`EXISTS (SELECT 1 FROM "Job" j WHERE j."categoryId" = c."id")`);
  } else if (filter === "empty") {
    clauses.push(Prisma.sql`NOT EXISTS (SELECT 1 FROM "Job" j WHERE j."categoryId" = c."id")`);
  }
  return Prisma.join(clauses, " AND ");
}

function orderSql(sort: CategorySort, dir: "next" | "prev"): Prisma.Sql {
  const prev = dir === "prev";
  switch (sort) {
    case "newest":
      return prev
        ? Prisma.sql`c."createdAt" ASC, c."id" ASC`
        : Prisma.sql`c."createdAt" DESC, c."id" DESC`;
    case "name_asc":
      return prev
        ? Prisma.sql`lower(c."name") DESC, c."id" DESC`
        : Prisma.sql`lower(c."name") ASC, c."id" ASC`;
    case "name_desc":
      return prev
        ? Prisma.sql`lower(c."name") ASC, c."id" ASC`
        : Prisma.sql`lower(c."name") DESC, c."id" DESC`;
    case "jobs_desc":
      return prev
        ? Prisma.sql`COALESCE(jc."cnt", 0) ASC, c."id" ASC`
        : Prisma.sql`COALESCE(jc."cnt", 0) DESC, c."id" DESC`;
    default:
      return prev
        ? Prisma.sql`c."sortOrder" DESC, c."id" DESC`
        : Prisma.sql`c."sortOrder" ASC, c."id" ASC`;
  }
}

function cursorSql(
  sort: CategorySort,
  dir: "next" | "prev",
  cursor: AdminCursor,
): Prisma.Sql | null {
  const prev = dir === "prev";
  switch (sort) {
    case "newest": {
      const dt = new Date(String(cursor.s));
      if (Number.isNaN(dt.getTime())) return null;
      const op = Prisma.raw(prev ? ">" : "<");
      return Prisma.sql`(c."createdAt", c."id") ${op} (CAST(${dt.toISOString()} AS timestamptz) AT TIME ZONE 'UTC', ${cursor.id})`;
    }
    case "name_asc": {
      const name = String(cursor.s).toLowerCase();
      const op = Prisma.raw(prev ? "<" : ">");
      return Prisma.sql`(lower(c."name"), c."id") ${op} (${name}, ${cursor.id})`;
    }
    case "name_desc": {
      const name = String(cursor.s).toLowerCase();
      const op = Prisma.raw(prev ? ">" : "<");
      return Prisma.sql`(lower(c."name"), c."id") ${op} (${name}, ${cursor.id})`;
    }
    case "jobs_desc": {
      const count = Number(cursor.s);
      if (!Number.isFinite(count)) return null;
      const op = Prisma.raw(prev ? ">" : "<");
      return Prisma.sql`(COALESCE(jc."cnt", 0), c."id") ${op} (${Math.trunc(count)}, ${cursor.id})`;
    }
    default: {
      const ord = Number(cursor.s);
      if (!Number.isFinite(ord)) return null;
      const op = Prisma.raw(prev ? "<" : ">");
      return Prisma.sql`(c."sortOrder", c."id") ${op} (${Math.trunc(ord)}, ${cursor.id})`;
    }
  }
}

function cursorForRow(sort: CategorySort, row: AdminCategoryRow): string {
  switch (sort) {
    case "newest":
      return encodeAdminCursor(row.createdAt, row.id);
    case "name_asc":
    case "name_desc":
      return encodeAdminCursor(row.name.toLowerCase(), row.id);
    case "jobs_desc":
      return encodeAdminCursor(row.totalJobs, row.id);
    default:
      return encodeAdminCursor(row.sortOrder, row.id);
  }
}

async function jobCountsForCategoryIds(ids: string[]) {
  if (ids.length === 0) return new Map<string, { total: number; published: number }>();
  const grouped = await prismaRead.job.groupBy({
    by: ["categoryId", "status"],
    where: { categoryId: { in: ids } },
    _count: { _all: true },
  });
  const map = new Map<string, { total: number; published: number }>();
  for (const g of grouped) {
    const curr = map.get(g.categoryId) ?? { total: 0, published: 0 };
    curr.total += g._count._all;
    if (g.status === "PUBLISHED") curr.published += g._count._all;
    map.set(g.categoryId, curr);
  }
  return map;
}

export async function listCategoriesForAdmin(opts: {
  search?: string;
  filter: CategoryFilter;
  sort: CategorySort;
  cursor?: string;
  dir?: "next" | "prev";
  limit?: number;
}) {
  const limit = opts.limit ?? ADMIN_PAGE_SIZE;
  const dir: "next" | "prev" = opts.dir === "prev" ? "prev" : "next";
  const decoded = decodeAdminCursor(opts.cursor);
  const baseWhere = whereSql(opts.search, opts.filter);
  const cursorPredicate = decoded ? cursorSql(opts.sort, dir, decoded) : null;
  const pageWhere = cursorPredicate ? Prisma.sql`${baseWhere} AND ${cursorPredicate}` : baseWhere;

  const [rawRows, countRows] = await Promise.all([
    opts.sort === "jobs_desc"
      ? prismaRead.$queryRaw<CategoryQueryRow[]>`
          SELECT c."id", c."slug", c."name", c."icon", c."sortOrder", c."createdAt", c."updatedAt"
          FROM "Category" c
          LEFT JOIN (
            SELECT j."categoryId", count(*)::int AS cnt FROM "Job" j GROUP BY j."categoryId"
          ) jc ON jc."categoryId" = c."id"
          WHERE ${pageWhere}
          ORDER BY ${orderSql(opts.sort, dir)}
          LIMIT ${limit + 1}`
      : prismaRead.$queryRaw<CategoryQueryRow[]>`
          SELECT c."id", c."slug", c."name", c."icon", c."sortOrder", c."createdAt", c."updatedAt"
          FROM "Category" c
          WHERE ${pageWhere}
          ORDER BY ${orderSql(opts.sort, dir)}
          LIMIT ${limit + 1}`,
    prismaRead.$queryRaw<{ count: number }[]>`
      SELECT count(*)::int AS count FROM (
        SELECT 1 FROM "Category" c WHERE ${baseWhere} LIMIT ${ADMIN_COUNT_CAP + 1}
      ) AS matched`,
  ]);

  const hasMoreWindow = rawRows.length > limit;
  const sliced = rawRows.slice(0, limit);
  const ordered = dir === "prev" && decoded ? [...sliced].reverse() : sliced;

  const countsMap = await jobCountsForCategoryIds(ordered.map((r) => r.id));
  const rows: AdminCategoryRow[] = ordered.map((r) => {
    const c = countsMap.get(r.id) ?? { total: 0, published: 0 };
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      icon: r.icon,
      sortOrder: r.sortOrder,
      createdAt: new Date(r.createdAt).toISOString(),
      updatedAt: new Date(r.updatedAt).toISOString(),
      totalJobs: c.total,
      publishedJobs: c.published,
    };
  });

  const counted = countRows[0]?.count ?? 0;
  const hasPrev = dir === "prev" ? hasMoreWindow : Boolean(decoded);
  const hasNext = dir === "prev" ? ordered.length > 0 : hasMoreWindow;

  return {
    rows,
    total: Math.min(counted, ADMIN_COUNT_CAP),
    totalCapped: counted > ADMIN_COUNT_CAP,
    hasPrev,
    hasNext,
    prevCursor: hasPrev && rows[0] ? cursorForRow(opts.sort, rows[0]) : null,
    nextCursor: hasNext && rows.length > 0 ? cursorForRow(opts.sort, rows[rows.length - 1]!) : null,
  };
}

export async function getRecentCategoriesForDashboard(limit = 5) {
  const rows = await prismaRead.$queryRaw<CategoryQueryRow[]>`
    SELECT c."id", c."slug", c."name", c."icon", c."sortOrder", c."createdAt", c."updatedAt"
    FROM "Category" c
    ORDER BY c."createdAt" DESC, c."id" DESC
    LIMIT ${limit + 1}`;

  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  const countsMap = await jobCountsForCategoryIds(items.map((r) => r.id));

  return {
    items: items.map((r) => {
      const c = countsMap.get(r.id) ?? { total: 0, published: 0 };
      return {
        id: r.id,
        slug: r.slug,
        name: r.name,
        icon: r.icon,
        sortOrder: r.sortOrder,
        publishedJobs: c.published,
        totalJobs: c.total,
      };
    }),
    hasMore,
  };
}

export async function createCategoryAdmin(input: {
  name: string;
  slug?: string;
  icon?: CategoryIconValue;
  sortOrder: number;
}): Promise<
  | { ok: true; category: { id: string; slug: string; name: string } }
  | { ok: false; message: string }
> {
  const name = cleanCategoryName(input.name);
  const slug = input.slug ? slugifyCategory(input.slug) : slugifyCategory(name);
  if (!slug) {
    return { ok: false, message: "Use letters or numbers in the category name." };
  }

  return prisma.$transaction(async (tx) => {
    const conflict = await tx.category.findFirst({
      where: { OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }] },
      select: { id: true, name: true, slug: true },
    });
    if (conflict) {
      return {
        ok: false as const,
        message: `A category named "${conflict.name}" (${conflict.slug}) already exists.`,
      };
    }

    const created = await tx.category.create({
      data: { name, slug, icon: input.icon, sortOrder: input.sortOrder },
      select: { id: true, slug: true, name: true },
    });
    return { ok: true as const, category: created };
  });
}

export async function updateCategoryAdmin(
  id: string,
  input: {
    name: string;
    slug?: string;
    icon?: CategoryIconValue;
    sortOrder: number;
  },
): Promise<
  | { ok: true; category: { id: string; slug: string; name: string } }
  | { ok: false; message: string }
> {
  const name = cleanCategoryName(input.name);
  const slug = input.slug ? slugifyCategory(input.slug) : slugifyCategory(name);
  if (!slug) {
    return { ok: false, message: "Use letters or numbers in the category name." };
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.category.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return { ok: false as const, message: "Category not found." };
    }

    const conflict = await tx.category.findFirst({
      where: {
        id: { not: id },
        OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }],
      },
      select: { id: true, name: true, slug: true },
    });
    if (conflict) {
      return {
        ok: false as const,
        message: `Another category "${conflict.name}" (${conflict.slug}) already uses that name or slug.`,
      };
    }

    const updated = await tx.category.update({
      where: { id },
      data: { name, slug, icon: input.icon, sortOrder: input.sortOrder },
      select: { id: true, slug: true, name: true },
    });
    return { ok: true as const, category: updated };
  });
}

export async function deleteCategoryAdmin(id: string): Promise<{
  ok: boolean;
  message: string;
}> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.category.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
    if (!existing) {
      return { ok: false, message: "Category no longer exists." };
    }

    const jobsCount = await tx.job.count({ where: { categoryId: id } });
    if (jobsCount > 0) {
      return {
        ok: false,
        message: `Cannot delete "${existing.name}" because ${jobsCount.toLocaleString("en-IN")} ${jobsCount === 1 ? "job uses" : "jobs use"} it. Reassign or delete those jobs first.`,
      };
    }

    await tx.category.delete({ where: { id } });
    return { ok: true, message: `Deleted category "${existing.name}".` };
  });
}
