import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { jobPath } from "@/lib/jobs/paths";
import { siteOrigin } from "@/lib/jobs/seo";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");
  const pages = ["/", "/jobs", "/passport/sample", "/guides/fresher-jobs", "/guides/qualification-round", "/terms", "/privacy"];
  const jobs = await prismaRead.job.findMany({
    where: { ...PUBLIC_JOB_WHERE, OR: [{ deadline: null }, { deadline: { gt: new Date() } }] },
    select: { slug: true, id: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 50000 - pages.length,
  });
  return [
    ...pages.map(path => ({ url: siteOrigin + path })),
    ...jobs.map(job => ({ url: siteOrigin + jobPath(job), lastModified: job.updatedAt })),
  ];
}
