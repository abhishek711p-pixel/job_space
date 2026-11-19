import "server-only";
import { jobLevel, type JobPay } from "@/lib/jobs/level";
import { existingActiveCentreIds, jobCentreIds } from "@/lib/services/centres";
import { cacheLife, cacheTag } from "next/cache";
import { prisma, prismaRead } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import type { CreateJobInput, JobQuery, UpdateJobInput } from "@/lib/validators/job";
import { buildSearchText } from "@/lib/search-text";
import { companyLogoPath } from "@/lib/admin/logo";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { expandQuery } from "@/lib/search/smart-search";
import { jobFilterSql, keysetSql, orderBySql } from "@/lib/services/job-sql";
import { COUNT_CAP, encodeCursor, MAX_PAGE } from "@/lib/pagination";
import type { JobSortValue } from "@/lib/constants";
import { toJobCard, type JobCardData } from "@/lib/jobs/card";
import { JOB_CARD_SELECT } from "@/lib/services/job-card";

export { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

const jobInclude = {
  company: {
    select: {
      id: true,
      name: true,
      logoColor: true,
      logoUrl: true,
      verified: true,
      rating: true,
      description: true,
      foundedYear: true,
      teamSize: true,
      stage: true,
      website: true,
    },
  },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.JobInclude;

type IdRow = { id: string; publishedAt: Date | string | null };

/**
 * Public job feed and search. Two light queries do the heavy lifting in Postgres
 * (ids for one page, plus a capped count), then one indexed lookup loads the rows.
 */
/**
 * listJobs, cached per filter combination for a couple of minutes and cleared
 * whenever an admin changes a job. Every visitor sees the same list, so one
 * database trip serves everyone.
 */
export async function listJobsCached(query: JobQuery) {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");
  return listJobs(query);
}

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
    ? await prismaRead.job.findMany({ where: { id: { in: ids } }, select: JOB_CARD_SELECT })
    : [];
  const now = Date.now();
  const byId = new Map(rows.map((row) => [row.id, row]));
  const data: JobCardData[] = ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [toJobCard(row, now)] : [];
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

export type JobListResult = Awaited<ReturnType<typeof listJobs>>;

export function getJobById(id: string, includeUnpublished = false) {
  // Admin reads hit the primary so they always see their latest edit.
  const db = includeUnpublished ? prisma : prismaRead;
  return db.job.findFirst({
    where: includeUnpublished ? { id } : { id, ...PUBLIC_JOB_WHERE },
    include: jobInclude,
  });
}

type CompanyInput = CreateJobInput["company"];

/** Creates the company or updates its public profile with whatever the admin filled in. */
function upsertCompany(company: CompanyInput) {
  const profile = {
    logoColor: company.logoColor,
    rating: company.rating,
    description: company.description,
    foundedYear: company.foundedYear,
    teamSize: company.teamSize,
    stage: company.stage,
    website: company.website,
  };
  return prisma.company.upsert({
    where: { name: company.name },
    create: { name: company.name, ...profile, verified: company.verified ?? false },
    update: { ...profile, verified: company.verified },
    select: { id: true, name: true },
  });
}

/** Prisma needs DbNull, not null, to clear a JSON column. */
function benefitsValue(benefits: CreateJobInput["benefits"]) {
  if (benefits === null) return Prisma.DbNull;
  return benefits;
}

/**
 * The centres a job will use, checked: only active centres count, and a Level 3 job
 * (centre only) needs at least one. Throws CENTRES_REQUIRED otherwise.
 * `ids` undefined means "keep what the job has", which still has to satisfy Level 3.
 */
async function resolveCentres(
  level: number,
  ids: string[] | undefined,
  jobId?: string,
): Promise<string[] | undefined> {
  const chosen =
    ids !== undefined
      ? await existingActiveCentreIds([...new Set(ids)])
      : jobId
        ? await existingActiveCentreIds(await jobCentreIds(jobId))
        : [];
  if (level === 3 && chosen.length === 0) throw new Error("CENTRES_REQUIRED");
  return ids !== undefined ? chosen : undefined;
}

/** The level for this pay. Throws PAY_REQUIRED when the pay the type needs is missing. */
function levelFromPay(pay: JobPay): number {
  const result = jobLevel(pay);
  if (!result) throw new Error("PAY_REQUIRED");
  return result.level;
}

const PAY_FIELDS = [
  "type",
  "salaryMin",
  "salaryMax",
  "stipendMin",
  "stipendMax",
  "ppoCtcMin",
  "ppoCtcMax",
] as const;

export async function createJob(input: CreateJobInput) {
  const { company, categorySlug, benefits, centreIds, ...fields } = input;
  const level = levelFromPay(fields);
  const centres = (await resolveCentres(level, centreIds)) ?? [];

  const category = await prisma.category.findUnique({
    where: { slug: categorySlug },
    select: { id: true },
  });
  if (!category) throw new Error("CATEGORY_NOT_FOUND");

  const companyRow = await upsertCompany(company);

  return prisma.job.create({
    data: {
      ...fields,
      level,
      benefits: benefitsValue(benefits),
      searchText: buildSearchText({
        title: fields.title,
        companyName: companyRow.name,
        city: fields.city,
        skills: fields.skills ?? [],
      }),
      status: "PUBLISHED",
      publishedAt: new Date(),
      category: { connect: { id: category.id } },
      company: { connect: { id: companyRow.id } },
      centres: { create: centres.map((centreId) => ({ centreId })) },
    },
    include: jobInclude,
  });
}

export async function updateJob(id: string, input: UpdateJobInput) {
  const existing = await prisma.job.findUnique({
    where: { id },
    include: { company: { select: { name: true } } },
  });
  if (!existing) return null;

  const { company, categorySlug, status, benefits, centreIds, ...fields } = input;
  // The level follows the pay: worked out again whenever the type or any pay changes.
  const payChanged = PAY_FIELDS.some((k) => fields[k] !== undefined);
  const level = payChanged
    ? levelFromPay({
        type: fields.type ?? existing.type,
        salaryMin: fields.salaryMin !== undefined ? fields.salaryMin : existing.salaryMin,
        salaryMax: fields.salaryMax !== undefined ? fields.salaryMax : existing.salaryMax,
        stipendMin: fields.stipendMin !== undefined ? fields.stipendMin : existing.stipendMin,
        stipendMax: fields.stipendMax !== undefined ? fields.stipendMax : existing.stipendMax,
        ppoCtcMin: fields.ppoCtcMin !== undefined ? fields.ppoCtcMin : existing.ppoCtcMin,
        ppoCtcMax: fields.ppoCtcMax !== undefined ? fields.ppoCtcMax : existing.ppoCtcMax,
      })
    : existing.level;
  // Checked only when the level or the centres change, so closing an old job always works.
  const centres =
    centreIds !== undefined || level !== existing.level
      ? await resolveCentres(level, centreIds, id)
      : undefined;

  let categoryId: string | undefined;
  if (categorySlug) {
    const category = await prisma.category.findUnique({
      where: { slug: categorySlug },
      select: { id: true },
    });
    if (!category) throw new Error("CATEGORY_NOT_FOUND");
    categoryId = category.id;
  }

  const companyRow = company ? await upsertCompany(company) : null;

  return prisma.job.update({
    where: { id },
    data: {
      ...fields,
      level,
      ...(benefits !== undefined ? { benefits: benefitsValue(benefits) } : {}),
      ...(status ? { status } : {}),
      ...(status === "PUBLISHED" && !existing.publishedAt ? { publishedAt: new Date() } : {}),
      ...(categoryId ? { category: { connect: { id: categoryId } } } : {}),
      ...(companyRow ? { company: { connect: { id: companyRow.id } } } : {}),
      // Replaced as a whole, in the same write as the rest of the job.
      ...(centres !== undefined
        ? { centres: { deleteMany: {}, create: centres.map((centreId) => ({ centreId })) } }
        : {}),
      searchText: buildSearchText({
        title: fields.title ?? existing.title,
        companyName: companyRow?.name ?? existing.company.name,
        city: fields.city ?? existing.city,
        skills: fields.skills ?? existing.skills,
      }),
    },
    include: jobInclude,
  });
}

/** Saves an uploaded logo on the company and points logoUrl at it. */
export async function setCompanyLogo(companyId: string, bytes: Uint8Array, mime: string) {
  const updatedAt = new Date();
  await prisma.company.update({
    where: { id: companyId },
    data: {
      logoData: Buffer.from(bytes),
      logoMime: mime,
      logoUpdatedAt: updatedAt,
      logoUrl: companyLogoPath(companyId, updatedAt),
    },
  });
}

export async function clearCompanyLogo(companyId: string) {
  await prisma.company.update({
    where: { id: companyId },
    data: { logoData: null, logoMime: null, logoUpdatedAt: null, logoUrl: null },
  });
}
