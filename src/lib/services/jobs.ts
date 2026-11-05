import "server-only";
import { prisma, prismaRead } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import type { CreateJobInput, JobQuery, UpdateJobInput } from "@/lib/validators/job";
import { buildSearchText } from "@/lib/search-text";
import { PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { expandQuery } from "@/lib/search/smart-search";
import { jobFilterSql, keysetSql, orderBySql } from "@/lib/services/job-sql";
import { COUNT_CAP, encodeCursor, MAX_PAGE } from "@/lib/pagination";
import type { JobSortValue } from "@/lib/constants";

export { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

const jobInclude = {
  company: {
    select: { id: true, name: true, logoColor: true, logoUrl: true, verified: true, rating: true },
  },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.JobInclude;

type IdRow = { id: string; publishedAt: Date | string | null };

/**
 * Public job feed and search. Two light queries do the heavy lifting in Postgres
 * (ids for one page, plus a capped count), then one indexed lookup loads the rows.
 */
export async function listJobs(query: JobQuery) {
  const expanded = query.search ? expandQuery(query.search) : null;
  const sort: JobSortValue = query.sort ?? (expanded ? "relevance" : "recent");
  const keysetSort = sort === "recent" || sort === "oldest" ? sort : null;
  const cursor = keysetSort ? query.cursor : undefined;

  const filters = jobFilterSql(query, expanded, sort);
  const pageWhere =
    keysetSort && cursor ? Prisma.sql`${filters} AND ${keysetSql(keysetSort, cursor)}` : filters;
  const offset = cursor ? 0 : (query.page - 1) * query.limit;

  const [idRows, countRows] = await Promise.all([
    prismaRead.$queryRaw<IdRow[]>`
      SELECT j."id", j."publishedAt" FROM "Job" j
      WHERE ${pageWhere}
      ORDER BY ${orderBySql(sort, expanded)}
      LIMIT ${query.limit + 1} OFFSET ${offset}`,
    prismaRead.$queryRaw<{ count: number }[]>`
      SELECT count(*)::int AS count FROM (
        SELECT 1 FROM "Job" j WHERE ${filters} LIMIT ${COUNT_CAP + 1}
      ) AS matched`,
  ]);

  const hasMore = idRows.length > query.limit;
  const pageRows = idRows.slice(0, query.limit);
  const ids = pageRows.map((r) => r.id);

  const rows = ids.length
    ? await prismaRead.job.findMany({ where: { id: { in: ids } }, include: jobInclude })
    : [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const data = ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });

  const counted = countRows[0]?.count ?? 0;
  const total = Math.min(counted, COUNT_CAP);
  const last = pageRows.at(-1);
  const nextCursor =
    keysetSort && hasMore && last?.publishedAt
      ? encodeCursor({ publishedAt: new Date(last.publishedAt), id: last.id })
      : null;

  return {
    data,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalIsCapped: counted > COUNT_CAP,
      totalPages: Math.min(MAX_PAGE, Math.max(1, Math.ceil(total / query.limit))),
      hasMore,
      nextCursor,
    },
  };
}

export type JobWithRelations = Awaited<ReturnType<typeof listJobs>>["data"][number];

export function getJobById(id: string, includeUnpublished = false) {
  // Admin reads hit the primary so they always see their latest edit.
  const db = includeUnpublished ? prisma : prismaRead;
  return db.job.findFirst({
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
