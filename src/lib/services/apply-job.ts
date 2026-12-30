import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import type { JobRoundModeValue } from "@/lib/constants";
import { formatLpa, formatStipend } from "@/lib/format";

export type ApplyJob = {
  id: string;
  slug: string;
  title: string;
  companyName: string;
  logoColor: string;
  logoUrl: string | null;
  pay: string | null;
  skills: string[];
  level: number;
  roundMode: JobRoundModeValue;
  applicationMode: "IN_PORTAL" | "EXTERNAL";
  externalUrl: string | null;
};

export async function getApplyJob(id: string): Promise<ApplyJob | null> {
  "use cache";
  cacheTag(JOBS_CACHE_TAG, `job:${id}`);
  cacheLife("minutes");

  const job = await prismaRead.job.findFirst({
    where: { OR: [{ id }, { slug: id }], ...PUBLIC_JOB_WHERE, AND: [{ OR: [{ deadline: null }, { deadline: { gt: new Date() } }] }] },
    select: {
      id: true,
      slug: true,
      title: true,
      type: true,
      salaryMin: true,
      salaryMax: true,
      stipendMin: true,
      stipendMax: true,
      skills: true,
      level: true,
      roundMode: true,
      applicationMode: true,
      externalUrl: true,
      company: { select: { name: true, logoColor: true, logoUrl: true } },
    },
  });
  if (!job) return null;

  const stipend = formatStipend(job.stipendMin, job.stipendMax);
  return {
    id: job.id,
    slug: job.slug,
    title: job.title,
    companyName: job.company.name,
    logoColor: job.company.logoColor,
    logoUrl: job.company.logoUrl,
    pay:
      job.type === "INTERNSHIP" && stipend
        ? `${stipend} /mo`
        : formatLpa(job.salaryMin, job.salaryMax),
    skills: job.skills,
    level: job.level,
    roundMode: job.roundMode,
    applicationMode: job.applicationMode,
    externalUrl: job.externalUrl,
  };
}
