"use server";

import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { applicationJourneyFor } from "@/lib/services/applications";
import { jobEligibility } from "@/lib/qualify/eligibility";
import type { ApplicationStatusValue } from "@/lib/applications/status";

const ID = /^[a-z0-9]{20,32}$/;

export type JobViewer = {
  signedIn: boolean;
  profileDone: boolean;
  passportFits: boolean;
  applied: {
    id: string;
    status: ApplicationStatusValue;
    appliedAt: string;
    /** The admin's note to the candidate with the latest status, if any. */
    note: string | null;
    /** Status changes, oldest first. */
    events: { status: ApplicationStatusValue; at: string }[];
  } | null;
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
    applicationJourneyFor(user.id, jobId),
    prisma.passport.findFirst({
      where: { userId: user.id, validTo: { gt: now }, booking: { level: { not: null } } },
      orderBy: [{ validTo: "desc" }],
      select: { level: true },
    }),
    prisma.job.findUnique({ where: { id: jobId }, select: { level: true } }),
  ]);

  return {
    signedIn: true,
    profileDone: Boolean(profile?.completedAt),
    passportFits: Boolean(passport && job && jobEligibility(job.level, passport.level).eligible),
    applied: application
      ? {
          id: application.id,
          status: application.status,
          appliedAt: application.createdAt.toISOString(),
          note: application.statusNote,
          events: application.events.map((e) => ({
            status: e.status,
            at: e.createdAt.toISOString(),
          })),
        }
      : null,
  };
}
