import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead as prisma } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

const DAY = 24 * 60 * 60 * 1000;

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
        include: {
          company: { select: { name: true, logoColor: true, verified: true, rating: true } },
        },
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
    freshJobs: freshRows.map((j) => ({
      id: j.id,
      title: j.title,
      companyName: j.company.name,
      logoColor: j.company.logoColor,
      verified: j.company.verified,
      rating: j.company.rating,
      city: j.city,
      workMode: j.workMode,
      type: j.type,
      fresher: j.fresher,
      expMin: j.expMin,
      expMax: j.expMax,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      stipendMin: j.stipendMin,
      stipendMax: j.stipendMax,
      level: j.level,
      applicants: j.applicantsCount,
      postedDaysAgo: j.publishedAt
        ? Math.max(0, Math.floor((now - j.publishedAt.getTime()) / DAY))
        : 0,
    })),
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
export type JobCardData = LandingData["freshJobs"][number];
