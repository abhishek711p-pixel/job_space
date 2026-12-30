import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

export async function jobsCoveredByLevel(level: number) {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");
  const open = { ...PUBLIC_JOB_WHERE, OR: [{ deadline: null }, { deadline: { gt: new Date() } }] };

  const [covered, total] = await Promise.all([
    prismaRead.job.count({ where: { ...open, level: { lte: level } } }),
    prismaRead.job.count({ where: open }),
  ]);
  return { covered, total };
}
