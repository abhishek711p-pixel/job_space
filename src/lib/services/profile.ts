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
import { fieldsToCheck, type CheckField } from "@/lib/resume/check";

type ProfileSourceValue = "RESUME" | "LINKEDIN" | "MANUAL";

type ProfileState = {
  draft: ProfileDraft;
  hasResume: boolean;
  resumeName: string | null;
  resumeUploadedAt: Date | null;
  source: ProfileSourceValue | null;
  completedAt: Date | null;
};

const profileSelect = {
  source: true,
  targetRole: true,
  targetRoles: true,
  experiences: true,
  education: true,
  skills: true,
  totalExpYears: true,
  expectedCtc: true,
  currentCtc: true,
  noticePeriod: true,
  workModes: true,
  portfolioUrl: true,
  githubUrl: true,
  linkedinUrl: true,
  resumeFile: { select: { name: true, createdAt: true } },
  completedAt: true,
} as const;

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
      // Profiles saved before roles became a list only have the single field.
      targetRoles: profile?.targetRoles.length
        ? profile.targetRoles
        : profile?.targetRole
          ? [profile.targetRole]
          : [],
      experiences: readExperiences(profile?.experiences),
      education: readEducation(profile?.education),
      skills: profile?.skills ?? [],
      totalExpYears: profile?.totalExpYears ?? null,
      expectedCtcLpa: rupeesToLpa(profile?.expectedCtc),
      currentCtcLpa: rupeesToLpa(profile?.currentCtc),
      noticePeriod: profile?.noticePeriod ?? null,
      workModes: profile?.workModes ?? [],
      portfolioUrl: profile?.portfolioUrl ?? "",
      githubUrl: profile?.githubUrl ?? "",
      linkedinUrl: profile?.linkedinUrl ?? "",
    },
    hasResume: Boolean(profile?.resumeFile),
    resumeName: profile?.resumeFile?.name ?? null,
    resumeUploadedAt: profile?.resumeFile?.createdAt ?? null,
    source: profile?.source ?? null,
    completedAt: profile?.completedAt ?? null,
  };
}

/**
 * Saves only the two answers applying needs (expected CTC, notice period) on a finished
 * profile that lacks them, so the Qualify step can ask for just those instead of the form.
 */
export async function savePreferences(
  userId: string,
  prefs: { expectedCtcLpa?: number; noticePeriod?: NonNullable<ProfileForm["noticePeriod"]> },
): Promise<boolean> {
  const { count } = await prisma.learnerProfile.updateMany({
    where: { userId, completedAt: { not: null } },
    data: {
      ...(prefs.expectedCtcLpa != null ? { expectedCtc: lpaToRupees(prefs.expectedCtcLpa) } : {}),
      ...(prefs.noticePeriod ? { noticePeriod: prefs.noticePeriod } : {}),
    },
  });
  return count > 0;
}

export async function isReadyToApply(userId: string): Promise<boolean> {
  return (await applyProfileStatus(userId)).ready;
}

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

export async function applyParsedResume(
  user: SessionUser,
  parsed: ParsedResume,
  file: { bytes: Uint8Array; mime: string; name: string },
  source: "RESUME" | "LINKEDIN",
  options?: { replaceAll?: boolean },
): Promise<{ draft: ProfileDraft; check: CheckField[] }> {
  const existing = await getProfileState(user);
  const draft = existing.draft;

  // Replacing a resume or uploading while still uncompleted refreshes every parsed
  // field from the new file so stale values from an earlier resume never linger.
  const fullReplace = Boolean(options?.replaceAll) || !existing.completedAt;
  // A list the new resume yields nothing for keeps what the profile already has: an empty
  // read never wipes entries the person typed in.
  let skills = fullReplace && parsed.skills.length > 0 ? [] : draft.skills;
  for (const skill of parsed.skills) skills = addSkill(skills, skill);

  const experiences = parsed.experiences.length > 0 ? parsed.experiences : draft.experiences;
  const education = parsed.education.length > 0 ? parsed.education : draft.education;
  const totalExpYears = parsed.experiences.length > 0 ? parsed.totalExpYears : draft.totalExpYears;
  const parsedRoles = parsed.targetRole ? [parsed.targetRole] : [];
  // Target roles are the person's own picks; the resume only suggests one when there are none.
  const targetRoles = draft.targetRoles.length > 0 ? draft.targetRoles : parsedRoles;
  // A new resume's link replaces the old one; a resume without a link keeps the old one.
  const pickLink = (fromResume: string, saved: string) =>
    (fullReplace ? fromResume || saved : saved || fromResume) || "";
  const portfolioUrl = pickLink(parsed.portfolio, draft.portfolioUrl);
  const githubUrl = pickLink(parsed.github, draft.githubUrl);
  const linkedinUrl = pickLink(parsed.linkedin, draft.linkedinUrl);

  const data = {
    source,
    skills: skills.slice(0, 30),
    targetRole: targetRoles[0] ?? null,
    targetRoles,
    experiences: experiences as unknown as Prisma.InputJsonValue,
    education: education as unknown as Prisma.InputJsonValue,
    totalExpYears,
    portfolioUrl: portfolioUrl || null,
    githubUrl: githubUrl || null,
    linkedinUrl: linkedinUrl || null,
  };

  await setCurrentResume(user.id, file, data);

  const userUpdate: { name?: string; city?: string } = {};
  // The account name is only replaced by a name the parser is sure of. A doubtful read
  // (a heading, a college or a job title can look like a name) never overwrites it.
  const nameIsSure = parsed.confidence.name === "high";
  if (parsed.name && ((fullReplace && nameIsSure) || !user.name)) userUpdate.name = parsed.name;
  if (parsed.city && (fullReplace || !user.city)) userUpdate.city = parsed.city;
  if (Object.keys(userUpdate).length > 0) {
    await prisma.user.update({ where: { id: user.id }, data: userUpdate });
  }

  const next: ProfileDraft = {
    ...draft,
    name: userUpdate.name ?? draft.name,
    city: userUpdate.city ?? draft.city,
    targetRoles,
    experiences,
    education,
    skills: data.skills,
    totalExpYears,
    portfolioUrl,
    githubUrl,
    linkedinUrl,
  };
  return { draft: next, check: fieldsToCheck(parsed, next) };
}

type SaveProfileError = "EMAIL_TAKEN" | "RESUME_REQUIRED" | "EXPERIENCE_REQUIRED";

export async function saveProfile(
  userId: string,
  form: ProfileForm,
): Promise<{ ok: true } | { ok: false; error: SaveProfileError }> {
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, profile: { select: { resumeFileId: true } } },
  });
  if (!current?.profile?.resumeFileId) return { ok: false, error: "RESUME_REQUIRED" };
  if (!hasExperienceAnswer(form)) return { ok: false, error: "EXPERIENCE_REQUIRED" };

  const profileData = {
    targetRole: form.targetRoles[0] ?? null,
    targetRoles: form.targetRoles,
    experiences: form.experiences as unknown as Prisma.InputJsonValue,
    education: form.education as unknown as Prisma.InputJsonValue,
    skills: form.skills,
    totalExpYears: form.totalExpYears,
    expectedCtc: form.expectedCtcLpa == null ? null : lpaToRupees(form.expectedCtcLpa),
    currentCtc: form.currentCtcLpa == null ? null : lpaToRupees(form.currentCtcLpa),
    noticePeriod: form.noticePeriod,
    workModes: form.workModes,
    portfolioUrl: form.portfolioUrl || null,
    githubUrl: form.githubUrl || null,
    linkedinUrl: form.linkedinUrl || null,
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
