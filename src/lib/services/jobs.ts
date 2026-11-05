import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { CreateJobInput, JobQuery, UpdateJobInput } from "@/lib/validators/job";
import { buildSearchText } from "@/lib/search-text";

export const JOBS_CACHE_TAG = "jobs";

const PUBLIC_JOB: Prisma.JobWhereInput = { status: "PUBLISHED", audience: "PUBLIC" };

const jobInclude = {
  company: {
    select: { id: true, name: true, logoColor: true, logoUrl: true, verified: true, rating: true },
  },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.JobInclude;

function buildJobWhere(query: JobQuery): Prisma.JobWhereInput {
  const and: Prisma.JobWhereInput[] = [];

  if (query.search) and.push({ searchText: { contains: query.search.toLowerCase() } });

  if (query.location) {
    const loc = query.location.toLowerCase();
    if (loc === "remote") and.push({ workMode: "REMOTE" });
    else if (loc !== "anywhere") and.push({ city: { contains: query.location, mode: "insensitive" } });
  }

  if (query.experience === "fresher") {
    and.push({ fresher: true });
  } else if (query.experience) {
    const [min, max] = query.experience === "5+" ? [5, 99] : query.experience.split("-").map(Number);
    and.push({ expMin: { lte: max } }, { expMax: { gte: min } });
  }

  if (query.type) and.push({ type: query.type });
  if (query.workMode) and.push({ workMode: query.workMode });
  if (query.category) and.push({ category: { slug: query.category } });
  if (query.sort === "salary_asc" || query.sort === "salary_desc") {
    and.push({ salaryMin: { not: null } });
  }

  return and.length ? { ...PUBLIC_JOB, AND: and } : PUBLIC_JOB;
}

function buildOrderBy(sort: JobQuery["sort"]): Prisma.JobOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [{ publishedAt: "asc" }];
    case "salary_asc":
      return [{ salaryMin: { sort: "asc", nulls: "last" } }, { publishedAt: "desc" }];
    case "salary_desc":
      return [{ salaryMax: { sort: "desc", nulls: "last" } }, { publishedAt: "desc" }];
    default:
      return [{ publishedAt: "desc" }];
  }
}

export async function listJobs(query: JobQuery) {
  const where = buildJobWhere(query);
  const [total, data] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      include: jobInclude,
      orderBy: buildOrderBy(query.sort),
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    data,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export type JobWithRelations = Awaited<ReturnType<typeof listJobs>>["data"][number];

export function getJobById(id: string, includeUnpublished = false) {
  return prisma.job.findFirst({
    where: includeUnpublished ? { id } : { id, ...PUBLIC_JOB },
    include: jobInclude,
  });
}

export async function getLandingData() {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("hours");

  const [total, freshJobs, categories, internships, freshers, remote, cityRows] = await Promise.all([
    prisma.job.count({ where: PUBLIC_JOB }),
    prisma.job.findMany({
      where: PUBLIC_JOB,
      include: jobInclude,
      orderBy: { publishedAt: "desc" },
      take: 6,
    }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true,
        name: true,
        icon: true,
        _count: { select: { jobs: { where: PUBLIC_JOB } } },
      },
    }),
    prisma.job.count({ where: { ...PUBLIC_JOB, type: "INTERNSHIP" } }),
    prisma.job.count({ where: { ...PUBLIC_JOB, fresher: true } }),
    prisma.job.count({ where: { ...PUBLIC_JOB, workMode: "REMOTE" } }),
    prisma.job.findMany({
      where: { ...PUBLIC_JOB, workMode: { not: "REMOTE" } },
      distinct: ["city"],
      select: { city: true },
      orderBy: { city: "asc" },
    }),
  ]);

  return {
    total,
    freshJobs,
    categories: categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      icon: c.icon,
      count: c._count.jobs,
    })),
    counts: { internships, freshers, remote },
    cities: cityRows.map((r) => r.city),
  };
}

export async function createJob(input: CreateJobInput) {
  const { company, categorySlug, ...fields } = input;

  const category = await prisma.category.findUnique({
    where: { slug: categorySlug },
    select: { id: true },
  });
  if (!category) throw new Error("CATEGORY_NOT_FOUND");

  return prisma.job.create({
    data: {
      ...fields,
      searchText: buildSearchText({
        title: fields.title,
        companyName: company.name,
        city: fields.city,
        skills: fields.skills ?? [],
      }),
      status: "PUBLISHED",
      publishedAt: new Date(),
      category: { connect: { id: category.id } },
      company: {
        connectOrCreate: {
          where: { name: company.name },
          create: {
            name: company.name,
            logoColor: company.logoColor,
            verified: company.verified ?? false,
            rating: company.rating,
          },
        },
      },
    },
    include: jobInclude,
  });
}

export async function updateJob(id: string, input: UpdateJobInput) {
  const existing = await prisma.job.findUnique({ where: { id }, include: { company: true } });
  if (!existing) return null;

  const { company, categorySlug, status, ...fields } = input;

  let categoryId: string | undefined;
  if (categorySlug) {
    const category = await prisma.category.findUnique({
      where: { slug: categorySlug },
      select: { id: true },
    });
    if (!category) throw new Error("CATEGORY_NOT_FOUND");
    categoryId = category.id;
  }

  return prisma.job.update({
    where: { id },
    data: {
      ...fields,
      ...(status ? { status } : {}),
      ...(status === "PUBLISHED" && !existing.publishedAt ? { publishedAt: new Date() } : {}),
      ...(categoryId ? { category: { connect: { id: categoryId } } } : {}),
      ...(company
        ? {
            company: {
              connectOrCreate: {
                where: { name: company.name },
                create: {
                  name: company.name,
                  logoColor: company.logoColor,
                  verified: company.verified ?? false,
                  rating: company.rating,
                },
              },
            },
          }
        : {}),
      searchText: buildSearchText({
        title: fields.title ?? existing.title,
        companyName: company?.name ?? existing.company.name,
        city: fields.city ?? existing.city,
        skills: fields.skills ?? existing.skills,
      }),
    },
    include: jobInclude,
  });
}