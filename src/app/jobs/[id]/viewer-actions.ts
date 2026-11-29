"use server";

import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { jobEligibility } from "@/lib/qualify/eligibility";
import type { ApplicationStatusValue } from "@/lib/applications/status";

const ID = /^[a-z0-9]{20,32}$/;

export type JobViewer = {
  signedIn: boolean;
  profileDone: boolean;
  passportFits: boolean;
  applied: { status: ApplicationStatusValue } | null;
};

const GUEST: JobViewer = {
  signedIn: false,
  profileDone: false,
  passportFits: false,
  applied: null,
};

/**
 * The signed-in viewer's progress on one job, for the job page's Apply button and
 * steps. The job page itself is cached for everyone, so this is read separately.
 * Three indexed lookups by primary or unique keys.
 */
export async function getJobViewerAction(jobId: string): Promise<JobViewer> {
  const user = await getSessionUser();
  if (!user) return GUEST;
  if (typeof jobId !== "string" || !ID.test(jobId)) return { ...GUEST, signedIn: true };

  const now = new Date();
  const [profile, application, passport, job] = await Promise.all([
    prisma.learnerProfile.findUnique({
      where: { userId: user.id },
      select: { completedAt: true },
    }),
    prisma.application.findUnique({
      where: { userId_jobId: { userId: user.id, jobId } },
      select: { status: true },
    }),
    prisma.passport.findFirst({
      where: { userId: user.id, validTo: { gt: now } },
      orderBy: [{ validTo: "desc" }],
      select: { level: true },
    }),
    prisma.job.findUnique({ where: { id: jobId }, select: { level: true } }),
  ]);

  return {
    signedIn: true,
    profileDone: Boolean(profile?.completedAt),
    passportFits: Boolean(passport && job && jobEligibility(job.level, passport.level).eligible),
    applied: application ? { status: application.status } : null,
  };
}
