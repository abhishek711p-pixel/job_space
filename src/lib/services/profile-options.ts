import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { COMMON_ROLES, mergeOptions } from "@/lib/profile/roles";
import { SKILL_DICTIONARY } from "@/lib/resume/skills";

function byCount(values: string[]): string[] {
  const counts = new Map<string, { value: string; n: number }>();
  for (const raw of values) {
    const value = raw.trim();
    if (!value) continue;
    const key = value.toLowerCase();
    const hit = counts.get(key);
    if (hit) hit.n++;
    else counts.set(key, { value, n: 1 });
  }
  return [...counts.values()].sort((a, b) => b.n - a.n).map((c) => c.value);
}

/**
 * Suggestions for the role and skill boxes: what live jobs ask for first, then
 * common roles and the resume reader's skill list. Anything else can still be typed.
 */
export async function getProfileOptions(): Promise<{ roles: string[]; skills: string[] }> {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("hours");

  const jobs = await prismaRead.job.findMany({
    where: PUBLIC_JOB_WHERE,
    select: { title: true, skills: true },
    orderBy: { publishedAt: "desc" },
    take: 1000,
  });

  return {
    roles: mergeOptions(byCount(jobs.map((j) => j.title)), COMMON_ROLES).slice(0, 400),
    skills: mergeOptions(
      byCount(jobs.flatMap((j) => j.skills)),
      SKILL_DICTIONARY.map(([name]) => name),
    ).slice(0, 600),
  };
}
