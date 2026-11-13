import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { formatLpa, formatStipend } from "@/lib/format";

export type ApplyJob = {
  id: string;
  title: string;
  companyName: string;
  logoColor: string;
  logoUrl: string | null;
  pay: string | null;
  skills: string[];
  level: number;
  /** EXTERNAL jobs take applications on the company's own site. */
  applicationMode: "IN_PORTAL" | "EXTERNAL";
  externalUrl: string | null;
};

/** The few job fields the apply steps show. Cached with the job pages. */
export async function getApplyJob(id: string): Promise<ApplyJob | null> {
  "use cache";
  cacheTag(JOBS_CACHE_TAG, `job:${id}`);
  cacheLife("hours");

  const job = await prismaRead.job.findFirst({
    where: { id, ...PUBLIC_JOB_WHERE },
    select: {
      id: true,
      title: true,
      type: true,
      salaryMin: true,
      salaryMax: true,
      stipendMin: true,
      stipendMax: true,
      skills: true,
      level: true,
      applicationMode: true,
      externalUrl: true,
      company: { select: { name: true, logoColor: true, logoUrl: true } },
    },
  });
  if (!job) return null;

  const stipend = formatStipend(job.stipendMin, job.stipendMax);
  return {
    id: job.id,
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
    applicationMode: job.applicationMode,
    externalUrl: job.externalUrl,
  };
}
