import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead as prisma } from "@/lib/db";
import { publicJobSql, JOBS_CACHE_TAG } from "@/lib/services/job-scope";

export async function getJobCities() {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");

  const rows = await prisma.$queryRaw<{ city: string }[]>`
    SELECT DISTINCT "city" FROM "Job" j
    WHERE ${publicJobSql("j")} AND "workMode" <> 'REMOTE'
    ORDER BY "city"`;
  return rows.map((row) => row.city);
}

export async function getJobFilterOptions() {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("hours");

  const [cities, categories] = await Promise.all([
    getJobCities(),
    prisma.category.findMany({ where: { slug: { not: "test" } }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);

  return { cities, categories };
}
