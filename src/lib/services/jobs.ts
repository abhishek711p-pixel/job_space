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
import { CMS_CACHE_TAG, readPublishedCmsConfig } from "@/lib/services/cms";
import type { CmsLevelConfig } from "@/lib/cms/types";
import { expandQuery } from "@/lib/search/smart-search";
import { jobFilterSql, keysetSql, orderBySql } from "@/lib/services/job-sql";
import { COUNT_CAP, encodeCursor, MAX_PAGE } from "@/lib/pagination";
import type { JobRoundModeValue, JobSortValue } from "@/lib/constants";
import { toJobCard } from "@/lib/jobs/card";
import { jobCardProjection, type JobCardRow } from "@/lib/services/job-card";

export { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

const jobInclude = {
  company: {
    select: {
      id: true,
      name: true,
      logoColor: true,
      logoUrl: true,
      verified: true,
      description: true,
      foundedYear: true,
      teamSize: true,
      stage: true,
      website: true,
    },
  },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.JobInclude;

export async function listJobsCached(query: JobQuery) {
  "use cache";
  cacheTag(JOBS_CACHE_TAG, CMS_CACHE_TAG);
  cacheLife("minutes");
  return listJobs(query);
}

// Page, cursor and page size do not affect the total. Reuse it across pages
// and count previews, keeping salary sorts separate because they exclude null pay.
export async function getJobCount(query: JobQuery) {
  const { search, location, experience, type, workMode, category, minSalary, sort } = query;
  return countMatches({ search, location, experience, type, workMode, category, minSalary, sort });
}

async function countMatches(query: Omit<JobQuery, "page" | "cursor" | "limit">) {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");

  const expanded = query.search ? expandQuery(query.search) : null;
  const sort = query.sort ?? (expanded ? "relevance" : "recent");
  const filters = jobFilterSql(query, expanded, sort);
  const [row] = await prismaRead.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count FROM (
      SELECT 1 FROM "Job" j WHERE ${filters} LIMIT ${COUNT_CAP + 1}
    ) AS matched`;
  return { total: Math.min(row.count, COUNT_CAP), totalIsCapped: row.count > COUNT_CAP };
}

async function listJobs(query: JobQuery) {
  const expanded = query.search ? expandQuery(query.search) : null;
  const sort: JobSortValue = query.sort ?? (expanded ? "relevance" : "recent");
  const keysetSort = sort === "recent" || sort === "oldest" ? sort : null;
  const cursor = keysetSort ? query.cursor : undefined;

  const filters = jobFilterSql(query, expanded, sort);
  const pageWhere =
    keysetSort && cursor ? Prisma.sql`${filters} AND ${keysetSql(keysetSort, cursor)}` : filters;
  const offset = cursor ? 0 : (query.page - 1) * query.limit;

  const [rows, { total, totalIsCapped }] = await Promise.all([
    prismaRead.$queryRaw<JobCardRow[]>`
      SELECT ${jobCardProjection}
      FROM "Job" j JOIN "Company" c ON c."id" = j."companyId"
      WHERE ${pageWhere}
      ORDER BY ${orderBySql(sort, expanded)}
      LIMIT ${query.limit + 1} OFFSET ${offset}`,
    getJobCount(query),
  ]);

  const hasMore = rows.length > query.limit;
  const pageRows = rows.slice(0, query.limit);
  const now = Date.now();
  const data = pageRows.map((row) => toJobCard(row, now));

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
      totalIsCapped,
      totalPages: Math.min(MAX_PAGE, Math.max(1, Math.ceil(total / query.limit))),
      hasMore,
      nextCursor,
    },
  };
}

export function getJobById(id: string, includeUnpublished = false) {
  const db = includeUnpublished ? prisma : prismaRead;
  return db.job.findFirst({
    where: includeUnpublished ? { OR: [{ id }, { slug: id }] } : { id, ...PUBLIC_JOB_WHERE },
    include: jobInclude,
  });
}

type CompanyInput = CreateJobInput["company"];

function upsertCompany(company: CompanyInput) {
  const profile = {
    logoColor: company.logoColor,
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

function benefitsValue(benefits: CreateJobInput["benefits"]) {
  if (benefits === null) return Prisma.DbNull;
  return benefits;
}

async function resolveCentres(
  roundMode: JobRoundModeValue,
  ids: string[] | undefined,
  jobId?: string,
): Promise<string[] | undefined> {
  if (roundMode === "ONLINE") {
    return ids !== undefined || jobId ? [] : undefined;
  }
  const chosen =
    ids !== undefined
      ? await existingActiveCentreIds([...new Set(ids)])
      : jobId
        ? await existingActiveCentreIds(await jobCentreIds(jobId))
        : [];
  if (chosen.length === 0) throw new Error("CENTRES_REQUIRED");
  return ids !== undefined ? chosen : undefined;
}

function levelFromPay(pay: JobPay, levels: readonly CmsLevelConfig[]): number {
  return jobLevel(pay, levels).level;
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

export const JOB_DESCRIPTION_REQUIRED = "Add a clear job description or responsibilities before publishing.";

function validatePublishedDescription(job: {
  summary: string;
  description?: string | null;
  responsibilities?: string[] | null;
}) {
  const detail = [...new Set([job.description, job.summary, ...(job.responsibilities ?? [])])]
    .filter(Boolean).join(" ").trim();
  if (detail.length < 60 || detail.split(/\s+/).length < 10) {
    throw new Error(JOB_DESCRIPTION_REQUIRED);
  }
}

export async function createJob(input: CreateJobInput, draftId?: string) {
  const {
    company,
    categorySlug,
    benefits,
    centreIds,
    roundMode: rawRoundMode,
    status = "PUBLISHED",
    ...fields
  } = input;
  if (status === "PUBLISHED") validatePublishedDescription(fields);
  const cms = await readPublishedCmsConfig();
  const level = levelFromPay(fields, cms.levels);
  const roundMode: JobRoundModeValue = rawRoundMode ?? (centreIds?.length ? "BOTH" : "ONLINE");
  const centres = (await resolveCentres(roundMode, centreIds)) ?? [];

  const category = await prisma.category.findUnique({
    where: { slug: categorySlug },
    select: { id: true },
  });
  if (!category) throw new Error("CATEGORY_NOT_FOUND");

  const companyRow = await upsertCompany(company);

  const save = (tx: Prisma.TransactionClient) => tx.job.create({
    data: {
      ...fields,
      roundMode,
      level,
      benefits: benefitsValue(benefits),
      searchText: buildSearchText({
        title: fields.title,
        companyName: companyRow.name,
        city: fields.city,
        skills: fields.skills ?? [],
      }),
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      category: { connect: { id: category.id } },
      company: { connect: { id: companyRow.id } },
      centres: { create: centres.map((centreId) => ({ centreId })) },
    },
    include: jobInclude,
  });
  if (!draftId) return save(prisma);
  return prisma.$transaction(async (tx) => {
    await tx.adminJobDraft.delete({ where: { id: draftId } });
    return save(tx);
  });
}

export async function updateJob(id: string, input: UpdateJobInput, draftId?: string) {
  const existing = await prisma.job.findUnique({
    where: { id },
    include: { company: { select: { name: true } } },
  });
  if (!existing) return null;

  const {
    company,
    categorySlug,
    status,
    benefits,
    centreIds,
    roundMode: rawRoundMode,
    ...fields
  } = input;
  const cms = await readPublishedCmsConfig();
  if ((status ?? existing.status) === "PUBLISHED") {
    validatePublishedDescription({
      summary: fields.summary ?? existing.summary,
      description: fields.description === undefined ? existing.description : fields.description,
      responsibilities: fields.responsibilities === undefined ? existing.responsibilities : fields.responsibilities,
    });
  }
  const payChanged = PAY_FIELDS.some((k) => fields[k] !== undefined);
  const level = payChanged
    ? levelFromPay(
        {
          type: fields.type ?? existing.type,
          salaryMin: fields.salaryMin !== undefined ? fields.salaryMin : existing.salaryMin,
          salaryMax: fields.salaryMax !== undefined ? fields.salaryMax : existing.salaryMax,
          stipendMin: fields.stipendMin !== undefined ? fields.stipendMin : existing.stipendMin,
          stipendMax: fields.stipendMax !== undefined ? fields.stipendMax : existing.stipendMax,
          ppoCtcMin: fields.ppoCtcMin !== undefined ? fields.ppoCtcMin : existing.ppoCtcMin,
          ppoCtcMax: fields.ppoCtcMax !== undefined ? fields.ppoCtcMax : existing.ppoCtcMax,
        },
        cms.levels,
      )
    : existing.level;
  const roundMode: JobRoundModeValue = rawRoundMode ?? existing.roundMode;
  const centres =
    centreIds !== undefined || roundMode !== existing.roundMode
      ? await resolveCentres(roundMode, centreIds, id)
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

  const save = (tx: Prisma.TransactionClient) => tx.job.update({
    where: { id },
    data: {
      ...fields,
      ...(rawRoundMode ? { roundMode } : {}),
      level,
      ...(benefits !== undefined ? { benefits: benefitsValue(benefits) } : {}),
      ...(status ? { status } : {}),
      ...(status === "PUBLISHED" && !existing.publishedAt ? { publishedAt: new Date() } : {}),
      ...(categoryId ? { category: { connect: { id: categoryId } } } : {}),
      ...(companyRow ? { company: { connect: { id: companyRow.id } } } : {}),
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
  if (!draftId) return save(prisma);
  return prisma.$transaction(async (tx) => {
    await tx.adminJobDraft.delete({ where: { id: draftId } });
    return save(tx);
  });
}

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
