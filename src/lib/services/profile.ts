import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import type { ParsedResume } from "@/lib/resume/parse";
import { deletePrivateFile, putPrivateFile, resumeKey, s3Enabled } from "@/lib/storage";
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
  source: ProfileSourceValue | null;
  completedAt: Date | null;
};

const profileSelect = {
  source: true,
  experiences: true,
  education: true,
  skills: true,
  targetRole: true,
  totalExpYears: true,
  expectedCtc: true,
  currentCtc: true,
  noticePeriod: true,
  workModes: true,
  portfolioUrl: true,
  resumeName: true,
  resumeUploadedAt: true,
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
      targetRole: profile?.targetRole ?? "",
      totalExpYears: profile?.totalExpYears ?? null,
      expectedCtcLpa: rupeesToLpa(profile?.expectedCtc),
      currentCtcLpa: rupeesToLpa(profile?.currentCtc),
      noticePeriod: profile?.noticePeriod ?? null,
      workModes: profile?.workModes ?? [],
      portfolioUrl: profile?.portfolioUrl ?? "",
    },
    hasResume: Boolean(profile?.resumeUploadedAt),
    resumeName: profile?.resumeName ?? null,
    source: profile?.source ?? null,
    completedAt: profile?.completedAt ?? null,
  };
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

  // On AWS the file goes to S3 and only its key is stored; locally the bytes stay here.
  const previous = await prisma.learnerProfile.findUnique({
    where: { userId: user.id },
    select: { resumeKey: true },
  });
  let stored:
    | { resumeKey: string; resumeData: null }
    | { resumeKey: null; resumeData: Uint8Array<ArrayBuffer> };
  if (s3Enabled) {
    const key = resumeKey(user.id, file.name.split(".").pop() ?? "pdf");
    await putPrivateFile(key, file.bytes, file.mime);
    stored = { resumeKey: key, resumeData: null };
  } else {
    stored = { resumeKey: null, resumeData: new Uint8Array(file.bytes) };
  }

  const data = {
    source,
    skills: skills.slice(0, 30),
    experiences: experiences as unknown as Prisma.InputJsonValue,
    education: education as unknown as Prisma.InputJsonValue,
    totalExpYears: draft.totalExpYears ?? parsed.totalExpYears,
    portfolioUrl:
      draft.portfolioUrl || parsed.portfolio || parsed.github || parsed.linkedin || null,
    ...stored,
    resumeMime: file.mime,
    resumeName: file.name,
    resumeUploadedAt: new Date(),
  };

  await prisma.$transaction([
    prisma.learnerProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data },
      update: data,
    }),
    ...(!user.city && parsed.city
      ? [prisma.user.update({ where: { id: user.id }, data: { city: parsed.city } })]
      : []),
  ]);

  // The replaced file isn't needed any more. A failed delete only leaves an orphan.
  if (previous?.resumeKey && previous.resumeKey !== stored.resumeKey) {
    await deletePrivateFile(previous.resumeKey).catch(() => undefined);
  }
}

export async function startManualProfile(userId: string) {
  await prisma.learnerProfile.upsert({
    where: { userId },
    create: { userId, source: "MANUAL" },
    update: {},
  });
}

export type SaveProfileError = "EMAIL_TAKEN";

export async function saveProfile(
  userId: string,
  form: ProfileForm,
): Promise<{ ok: true } | { ok: false; error: SaveProfileError }> {
  const current = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });

  const profileData = {
    experiences: form.experiences as unknown as Prisma.InputJsonValue,
    education: form.education as unknown as Prisma.InputJsonValue,
    skills: form.skills,
    targetRole: form.targetRole || null,
    totalExpYears: form.totalExpYears,
    expectedCtc: lpaToRupees(form.expectedCtcLpa),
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
