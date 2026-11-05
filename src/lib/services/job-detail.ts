import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

const DAY = 24 * 60 * 60 * 1000;

function daysSince(date: Date | null, now: number): number {
  return date ? Math.max(0, Math.floor((now - date.getTime()) / DAY)) : 0;
}

/** Everything the public job page needs, cached until an admin changes any job. */
export async function getJobDetail(id: string) {
  "use cache";
  cacheTag(JOBS_CACHE_TAG, `job:${id}`);
  cacheLife("hours");

  const job = await prismaRead.job.findFirst({
    where: { id, ...PUBLIC_JOB_WHERE },
    include: { company: true, category: { select: { slug: true, name: true } } },
  });
  if (!job) return null;

  const similar = await prismaRead.job.findMany({
    where: { ...PUBLIC_JOB_WHERE, categoryId: job.categoryId, id: { not: job.id } },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: 3,
    include: { company: { select: { name: true, logoColor: true } } },
  });

  const now = Date.now();
  return {
    job,
    postedDaysAgo: daysSince(job.publishedAt, now),
    similar: similar.map((s) => ({
      id: s.id,
      title: s.title,
      companyName: s.company.name,
      logoColor: s.company.logoColor,
      city: s.city,
      workMode: s.workMode,
      type: s.type,
      fresher: s.fresher,
      expMin: s.expMin,
      expMax: s.expMax,
      salaryMin: s.salaryMin,
      salaryMax: s.salaryMax,
      stipendMin: s.stipendMin,
      stipendMax: s.stipendMax,
      postedDaysAgo: daysSince(s.publishedAt, now),
    })),
  };
}

export type JobDetailData = NonNullable<Awaited<ReturnType<typeof getJobDetail>>>;
