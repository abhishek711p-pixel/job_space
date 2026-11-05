import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead as prisma } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { JOB_CARD_SELECT } from "@/lib/services/job-card";
import { toJobCard } from "@/lib/jobs/card";

export async function getLandingData() {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("hours");

  const now = Date.now();

  const [total, freshRows, categories, internships, freshers, remote, cityRows] = await Promise.all(
    [
      prisma.job.count({ where: PUBLIC_JOB_WHERE }),
      prisma.job.findMany({
        where: PUBLIC_JOB_WHERE,
        orderBy: { publishedAt: "desc" },
        take: 6,
        select: JOB_CARD_SELECT,
      }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: {
          slug: true,
          name: true,
          icon: true,
          _count: { select: { jobs: { where: PUBLIC_JOB_WHERE } } },
        },
      }),
      prisma.job.count({ where: { ...PUBLIC_JOB_WHERE, type: "INTERNSHIP" } }),
      prisma.job.count({ where: { ...PUBLIC_JOB_WHERE, fresher: true } }),
      prisma.job.count({ where: { ...PUBLIC_JOB_WHERE, workMode: "REMOTE" } }),
      prisma.job.findMany({
        where: { ...PUBLIC_JOB_WHERE, workMode: { not: "REMOTE" } },
        distinct: ["city"],
        select: { city: true },
        orderBy: { city: "asc" },
      }),
    ],
  );

  return {
    total,
    freshJobs: freshRows.map((j) => toJobCard(j, now)),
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

export type LandingData = Awaited<ReturnType<typeof getLandingData>>;
export type { JobCardData } from "@/lib/jobs/card";
