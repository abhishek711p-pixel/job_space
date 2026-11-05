import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

/** How many open public jobs a passport at this level can apply to. */
export async function jobsCoveredByLevel(level: number) {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("hours");

  const [covered, total] = await Promise.all([
    prismaRead.job.count({ where: { ...PUBLIC_JOB_WHERE, level: { lte: level } } }),
    prismaRead.job.count({ where: PUBLIC_JOB_WHERE }),
  ]);
  return { covered, total };
}
