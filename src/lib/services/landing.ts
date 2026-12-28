import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead as prisma } from "@/lib/db";
import { CMS_CACHE_TAG, getPublishedCmsConfig } from "@/lib/services/cms";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { jobCardProjection, type JobCardRow } from "@/lib/services/job-card";
import { toJobCard } from "@/lib/jobs/card";

export async function getLandingData() {
  "use cache";
  cacheTag(JOBS_CACHE_TAG, CMS_CACHE_TAG);
  cacheLife("hours");

  const now = Date.now();
  const cms = await getPublishedCmsConfig();
  const takeFresh = Math.max(6, cms.rules.freshJobsCount, cms.rules.landingPreviewCount);

  const [[counts], freshRows, categories, cityRows] = await Promise.all([
    prisma.$queryRaw<{ total: number; internships: number; freshers: number; remote: number }[]>`
        SELECT count(*)::int AS total,
          count(*) FILTER (WHERE "type" = 'INTERNSHIP')::int AS internships,
          count(*) FILTER (WHERE "fresher")::int AS freshers,
          count(*) FILTER (WHERE "workMode" = 'REMOTE')::int AS remote
        FROM "Job" WHERE "status" = 'PUBLISHED' AND "audience" = 'PUBLIC'`,
    prisma.$queryRaw<JobCardRow[]>`
        SELECT ${jobCardProjection}
        FROM "Job" j JOIN "Company" c ON c."id" = j."companyId"
        WHERE j."status" = 'PUBLISHED' AND j."audience" = 'PUBLIC'
        ORDER BY j."publishedAt" DESC LIMIT ${takeFresh}`,
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true,
        name: true,
        icon: true,
        _count: { select: { jobs: { where: PUBLIC_JOB_WHERE } } },
      },
    }),
    prisma.job.findMany({
      where: { ...PUBLIC_JOB_WHERE, workMode: { not: "REMOTE" } },
      distinct: ["city"],
      select: { city: true },
      orderBy: { city: "asc" },
    }),
  ]);

  return {
    total: counts.total,
    freshJobs: freshRows.map((j) => toJobCard(j, now)),
    categories: categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      icon: c.icon,
      count: c._count.jobs,
    })),
    counts: { internships: counts.internships, freshers: counts.freshers, remote: counts.remote },
    cities: cityRows.map((r) => r.city),
  };
}
export type { JobCardData } from "@/lib/jobs/card";
