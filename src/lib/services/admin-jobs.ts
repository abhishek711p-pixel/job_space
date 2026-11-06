import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { JobStatusValue } from "@/lib/constants";

export const ADMIN_PAGE_SIZE = 20;

export async function getAdminStats() {
  const [published, closed, drafts, applicants, categories, recent] = await Promise.all([
    prisma.job.count({ where: { status: "PUBLISHED" } }),
    prisma.job.count({ where: { status: "CLOSED" } }),
    prisma.job.count({ where: { status: "DRAFT" } }),
    prisma.job.aggregate({ _sum: { applicantsCount: true } }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true,
        name: true,
        _count: { select: { jobs: { where: { status: "PUBLISHED" } } } },
      },
    }),
    prisma.job.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { company: { select: { name: true, logoColor: true, logoUrl: true } } },
    }),
  ]);

  return {
    published,
    closed,
    drafts,
    applicants: applicants._sum.applicantsCount ?? 0,
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, count: c._count.jobs })),
    recent,
  };
}

export type AdminJobFilters = {
  status?: JobStatusValue;
  search?: string;
  page: number;
};

export async function listAdminJobs({ status, search, page }: AdminJobFilters) {
  const where: Prisma.JobWhereInput = {
    ...(status ? { status } : {}),
    ...(search ? { searchText: { contains: search.trim().toLowerCase() } } : {}),
  };

  const [total, jobs] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      include: {
        company: { select: { name: true, logoColor: true, logoUrl: true } },
        category: { select: { name: true } },
      },
    }),
  ]);

  return { jobs, total, totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export function getCategoryOptions() {
  return prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true },
  });
}

/** Returns the category for this slug, creating it at the end of the list if it's new. */
export async function ensureCategory(name: string, slug: string) {
  const existing = await prisma.category.findUnique({ where: { slug }, select: { slug: true } });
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
