import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { CreateJobInput, JobQuery, UpdateJobInput } from "@/lib/validators/job";
import { buildSearchText } from "@/lib/search-text";
import { PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { expandQuery, scoreJob, type ExpandedQuery } from "@/lib/search/smart-search";
import type { JobSortValue } from "@/lib/constants";

export { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

const jobInclude = {
  company: {
    select: { id: true, name: true, logoColor: true, logoUrl: true, verified: true, rating: true },
  },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.JobInclude;

/** Max jobs scored in memory per search. Plenty for MVP scale; move to Postgres FTS past this. */
const SEARCH_CANDIDATE_LIMIT = 500;

function buildSearchWhere(expanded: ExpandedQuery): Prisma.JobWhereInput {
  return {
    OR: [
      ...expanded.phrases.map((phrase) => ({ searchText: { contains: phrase } })),
      { AND: expanded.tokens.map((token) => ({ searchText: { contains: token } })) },
    ],
  };
}

function buildJobWhere(query: JobQuery, expanded: ExpandedQuery | null): Prisma.JobWhereInput {
  const and: Prisma.JobWhereInput[] = [];

  if (expanded) and.push(buildSearchWhere(expanded));

  if (query.location) {
    const loc = query.location.toLowerCase();
    if (loc === "remote") and.push({ workMode: "REMOTE" });
    else if (loc !== "anywhere") {
      and.push({ city: { contains: query.location, mode: "insensitive" } });
    }
  }

  if (query.experience === "fresher") {
    and.push({ fresher: true });
  } else if (query.experience) {
    const [min, max] =
      query.experience === "5+" ? [5, 99] : query.experience.split("-").map(Number);
    and.push({ expMin: { lte: max } }, { expMax: { gte: min } });
  }

  if (query.type) and.push({ type: query.type });
  if (query.workMode) and.push({ workMode: query.workMode });
  if (query.category) and.push({ category: { slug: query.category } });
  if (query.sort === "salary_asc" || query.sort === "salary_desc") {
    and.push({ salaryMin: { not: null } });
  }

  return and.length ? { ...PUBLIC_JOB_WHERE, AND: and } : PUBLIC_JOB_WHERE;
}

function buildOrderBy(sort: JobSortValue): Prisma.JobOrderByWithRelationInput[] {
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

function paginate(total: number, page: number, limit: number) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function listJobs(query: JobQuery) {
  const expanded = query.search ? expandQuery(query.search) : null;
  const sort: JobSortValue = query.sort ?? (expanded ? "relevance" : "recent");
  const where = buildJobWhere(query, expanded);

  if (expanded && sort === "relevance") {
    const candidates = await prisma.job.findMany({
      where,
      include: jobInclude,
      orderBy: { publishedAt: "desc" },
      take: SEARCH_CANDIDATE_LIMIT,
    });

    const ranked = candidates
      .map((job) => ({
        job,
        score: scoreJob(
          { title: job.title, companyName: job.company.name, city: job.city, skills: job.skills },
          expanded,
        ),
      }))
      .sort(
        (a, b) =>
          b.score - a.score ||
          (b.job.publishedAt?.getTime() ?? 0) - (a.job.publishedAt?.getTime() ?? 0),
      );

    const start = (query.page - 1) * query.limit;
    return {
      data: ranked.slice(start, start + query.limit).map((r) => r.job),
      pagination: paginate(ranked.length, query.page, query.limit),
    };
  }

  const [total, data] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      include: jobInclude,
      orderBy: buildOrderBy(sort),
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return { data, pagination: paginate(total, query.page, query.limit) };
}

export type JobWithRelations = Awaited<ReturnType<typeof listJobs>>["data"][number];

export function getJobById(id: string, includeUnpublished = false) {
  return prisma.job.findFirst({
    where: includeUnpublished ? { id } : { id, ...PUBLIC_JOB_WHERE },
    include: jobInclude,
  });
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
