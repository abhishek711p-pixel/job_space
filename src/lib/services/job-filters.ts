import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead as prisma } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

/** Cities and categories for the /jobs filters. Cached and refreshed when a job is saved. */
export async function getJobFilterOptions() {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("hours");

  const [cityRows, categories] = await Promise.all([
    prisma.job.findMany({
      where: { ...PUBLIC_JOB_WHERE, workMode: { not: "REMOTE" } },
      distinct: ["city"],
      select: { city: true },
      orderBy: { city: "asc" },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);

  return { cities: cityRows.map((r) => r.city), categories };
}

export type JobFilterOptions = Awaited<ReturnType<typeof getJobFilterOptions>>;
