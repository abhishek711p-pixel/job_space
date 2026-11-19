import "server-only";
import { hasExperienceAnswer } from "@/lib/profile/strength";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import type { ParsedResume } from "@/lib/resume/parse";
import { setCurrentResume } from "@/lib/services/resume";
import { addSkill } from "@/lib/profile/strength";
import {
  lpaToRupees,
  readEducation,
  readExperiences,
  rupeesToLpa,
  type ProfileDraft,
  type ProfileForm,
} from "@/lib/validators/profile";

export type ProfileSourceValue = "RESUME" | "LINKEDIN" | "MANUAL";

export type ProfileState = {
  draft: ProfileDraft;
  hasResume: boolean;
  resumeName: string | null;
  resumeUploadedAt: Date | null;
  source: ProfileSourceValue | null;
  completedAt: Date | null;
};

const profileSelect = {
  source: true,
  experiences: true,
  education: true,
  skills: true,
  totalExpYears: true,
  expectedCtc: true,
  currentCtc: true,
  noticePeriod: true,
  workModes: true,
  portfolioUrl: true,
  resumeFile: { select: { name: true, createdAt: true } },
  completedAt: true,
} as const;

/** The profile as the form shows it. Never loads the resume file itself. */
export async function getProfileState(user: SessionUser): Promise<ProfileState> {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId: user.id },
    select: profileSelect,
  });

  return {
    draft: {
      name: user.name ?? "",
      email: user.email ?? "",
      city: user.city ?? "",
      experiences: readExperiences(profile?.experiences),
      education: readEducation(profile?.education),
      skills: profile?.skills ?? [],
      totalExpYears: profile?.totalExpYears ?? null,
      expectedCtcLpa: rupeesToLpa(profile?.expectedCtc),
      currentCtcLpa: rupeesToLpa(profile?.currentCtc),
      noticePeriod: profile?.noticePeriod ?? null,
      workModes: profile?.workModes ?? [],
      portfolioUrl: profile?.portfolioUrl ?? "",
    },
    hasResume: Boolean(profile?.resumeFile),
    resumeName: profile?.resumeFile?.name ?? null,
    resumeUploadedAt: profile?.resumeFile?.createdAt ?? null,
    source: profile?.source ?? null,
    completedAt: profile?.completedAt ?? null,
  };
}

/**
 * Ready to send an application: signed up fully, plus the details asked only when
 * applying (expected CTC and notice period).
 */
export async function isReadyToApply(userId: string): Promise<boolean> {
  return (await applyProfileStatus(userId)).ready;
}

/** `done`: signed up fully. `ready`: also has the details an application needs. */
export async function applyProfileStatus(
  userId: string,
): Promise<{ done: boolean; ready: boolean }> {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { completedAt: true, expectedCtc: true, noticePeriod: true },
  });
  const done = Boolean(profile?.completedAt);
  return { done, ready: done && profile?.expectedCtc != null && Boolean(profile?.noticePeriod) };
}

export async function isLearnerProfileComplete(userId: string): Promise<boolean> {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { completedAt: true },
  });
  return Boolean(profile?.completedAt);
}

/**
 * Puts what the resume reader found into the profile. It fills gaps and never
 * overwrites what the learner already typed: they check everything next.
 */
export async function applyParsedResume(
  user: SessionUser,
  parsed: ParsedResume,
  file: { bytes: Uint8Array; mime: string; name: string },
  source: "RESUME" | "LINKEDIN",
) {
  const existing = await getProfileState(user);
  const draft = existing.draft;

  let skills = draft.skills;
  for (const skill of parsed.skills) skills = addSkill(skills, skill);

  const experiences =
    draft.experiences.length > 0
      ? draft.experiences
      : parsed.experiences.map((e) => ({
          ...e,
          title: e.title.slice(0, 80),
          company: e.company.slice(0, 80),
        }));
  const education =
    draft.education.length > 0
      ? draft.education
      : parsed.education.map((e) => ({
          ...e,
          degree: e.degree.slice(0, 120),
          institution: e.institution.slice(0, 120),
        }));

  const data = {
    source,
    skills: skills.slice(0, 30),
    experiences: experiences as unknown as Prisma.InputJsonValue,
    education: education as unknown as Prisma.InputJsonValue,
    totalExpYears: draft.totalExpYears ?? parsed.totalExpYears,
    portfolioUrl:
      draft.portfolioUrl || parsed.portfolio || parsed.github || parsed.linkedin || null,
  };

  // The file becomes the current resume and the profile fills in, in one transaction.
  await setCurrentResume(user.id, file, data);
  if (!user.city && parsed.city) {
    await prisma.user.update({ where: { id: user.id }, data: { city: parsed.city } });
  }
}

export type SaveProfileError = "EMAIL_TAKEN" | "RESUME_REQUIRED" | "EXPERIENCE_REQUIRED";

export async function saveProfile(
  userId: string,
  form: ProfileForm,
): Promise<{ ok: true } | { ok: false; error: SaveProfileError }> {
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, profile: { select: { resumeFileId: true } } },
  });
  // Signing up needs a resume and an experience answer, checked here as well as in the form.
  if (!current?.profile?.resumeFileId) return { ok: false, error: "RESUME_REQUIRED" };
  if (!hasExperienceAnswer(form)) return { ok: false, error: "EXPERIENCE_REQUIRED" };

  const profileData = {
    experiences: form.experiences as unknown as Prisma.InputJsonValue,
    education: form.education as unknown as Prisma.InputJsonValue,
    skills: form.skills,
    totalExpYears: form.totalExpYears,
    expectedCtc: form.expectedCtcLpa == null ? null : lpaToRupees(form.expectedCtcLpa),
    currentCtc: form.currentCtcLpa == null ? null : lpaToRupees(form.currentCtcLpa),
    noticePeriod: form.noticePeriod,
    workModes: form.workModes,
    portfolioUrl: form.portfolioUrl || null,
    completedAt: new Date(),
  };

  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          name: form.name,
          email: form.email,
          city: form.city,
          ...(form.email !== current?.email ? { emailVerifiedAt: null } : {}),
        },
      }),
      prisma.learnerProfile.upsert({
        where: { userId },
        create: { userId, source: "MANUAL", ...profileData },
        update: profileData,
      }),
    ]);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "EMAIL_TAKEN" };
    }
    throw err;
  }
  return { ok: true };
}
