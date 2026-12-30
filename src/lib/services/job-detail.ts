import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { CMS_CACHE_TAG } from "@/lib/services/cms";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { findSimilarJobIds } from "@/lib/services/similar-jobs";

const DAY = 24 * 60 * 60 * 1000;

function daysSince(date: Date | null, now: number): number {
  return date ? Math.max(0, Math.floor((now - date.getTime()) / DAY)) : 0;
}

export async function getJobDetail(id: string) {
  "use cache";
  cacheTag(JOBS_CACHE_TAG, CMS_CACHE_TAG, `job:${id}`);
  cacheLife("minutes");

  const job = await prismaRead.job.findFirst({
    where: { OR: [{ id }, { slug: id }], ...PUBLIC_JOB_WHERE },
    omit: { lineupxAssessmentId: true },
    include: {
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
    },
  });
  if (!job || (job.deadline && job.deadline <= new Date())) return null;

  const similarIds = await findSimilarJobIds(job);
  const similarRows = similarIds.length
    ? await prismaRead.job.findMany({
        where: { ...PUBLIC_JOB_WHERE, id: { in: similarIds } },
        omit: { lineupxAssessmentId: true },
        include: { company: { select: { name: true, logoColor: true, logoUrl: true } } },
      })
    : [];
  const byId = new Map(similarRows.map((row) => [row.id, row]));
  const similar = similarIds.flatMap((sid) => {
    const row = byId.get(sid);
    return row ? [row] : [];
  });

  const now = Date.now();
  return {
    job,
    postedDaysAgo: daysSince(job.publishedAt, now),
    similar: similar.map((s) => ({
      id: s.id,
      slug: s.slug,
      title: s.title,
      companyName: s.company.name,
      logoColor: s.company.logoColor,
      logoUrl: s.company.logoUrl,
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
