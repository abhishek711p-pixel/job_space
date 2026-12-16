import "server-only";
import { prisma } from "@/lib/db";
import { buildGrowthPlan, type GrowthPlan } from "@/lib/growth/plan";

export type NotSelectedView = {
  applicationId: string;
  appliedAt: Date;
  /** When it was marked "Not selected". Null on older applications without a history. */
  decidedAt: Date | null;
  /** The note the company or admin left with the decision, if any. */
  feedback: string | null;
  job: {
    id: string;
    slug: string;
    title: string;
    companyName: string;
    logoColor: string;
    logoUrl: string | null;
    category: string | null;
  };
  profile: { hasSkills: boolean; hasResume: boolean; hasEducation: boolean };
  plan: GrowthPlan;
};

/**
 * The learner's own "Not selected" application with a plan for next time. Null when the
 * application is not theirs or is not "Not selected", so nobody sees anyone else's data.
 */
export async function getNotSelectedView(
  userId: string,
  applicationId: string,
): Promise<NotSelectedView | null> {
  const app = await prisma.application.findFirst({
    where: { id: applicationId, userId },
    select: {
      id: true,
      status: true,
      statusNote: true,
      statusAt: true,
      createdAt: true,
      events: {
        where: { status: "NOT_SELECTED" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { createdAt: true, note: true },
      },
      job: {
        select: {
          id: true,
          slug: true,
          title: true,
          skills: true,
          category: { select: { name: true } },
          company: { select: { name: true, logoColor: true, logoUrl: true } },
        },
      },
      user: {
        select: {
          profile: {
            select: { skills: true, education: true, resumeFileId: true },
          },
        },
      },
    },
  });
  if (!app || app.status !== "NOT_SELECTED") return null;

  const profile = app.user.profile;
  // Only what the learner put on their profile, since the page says "on your profile".
  const skills = profile?.skills ?? [];
  const education = Array.isArray(profile?.education) ? profile.education : [];
  const event = app.events[0];

  return {
    applicationId: app.id,
    appliedAt: app.createdAt,
    decidedAt: event?.createdAt ?? app.statusAt,
    feedback: (event?.note ?? app.statusNote)?.trim() || null,
    job: {
      id: app.job.id,
      slug: app.job.slug,
      title: app.job.title,
      companyName: app.job.company.name,
      logoColor: app.job.company.logoColor,
      logoUrl: app.job.company.logoUrl,
      category: app.job.category?.name ?? null,
    },
    profile: {
      hasSkills: skills.length > 0,
      hasResume: Boolean(profile?.resumeFileId),
      hasEducation: education.length > 0,
    },
    plan: buildGrowthPlan(
      {
        title: app.job.title,
        category: app.job.category?.name ?? null,
        skills: app.job.skills,
      },
      { skills },
    ),
  };
}
