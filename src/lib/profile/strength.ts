/**
 * Profile strength, what's missing before saving, and fit for a job.
 * Pure functions shared by the form (live) and the server (on save).
 */
import { canonicalSkill } from "@/lib/resume/skills";
import { NOTICE_LABELS, type ProfileDraft } from "@/lib/validators/profile";

export type StrengthItem = { key: string; label: string; done: boolean; hint: string };

/**
 * `forApply`: the job details asked only when applying (expected CTC, notice period,
 * work mode) count too. Signing up and the profile page leave them out.
 */
export function profileStrength(draft: ProfileDraft, hasResume: boolean, forApply = false) {
  const items: StrengthItem[] = [
    {
      key: "basics",
      label: "Basics",
      done: Boolean(draft.name.trim() && draft.email.trim() && draft.city.trim()),
      hint: "Name, email and city",
    },
    {
      key: "experience",
      label: "Experience",
      done: draft.experiences.length > 0 || draft.totalExpYears === 0,
      hint: "Add a role, or set experience to Fresher",
    },
    {
      key: "education",
      label: "Education",
      done: draft.education.length > 0,
      hint: "Add your degree",
    },
    {
      key: "skills",
      label: "Skills",
      done: draft.skills.length >= 3,
      hint: "At least 3 skills",
    },
    ...(forApply
      ? [
          {
            key: "looking",
            label: "For this application",
            done: Boolean(draft.expectedCtcLpa && draft.noticePeriod && draft.workModes.length > 0),
            hint: "Expected CTC, notice period and work mode",
          },
        ]
      : []),
    {
      key: "proof",
      label: "Resume or portfolio",
      done: hasResume || draft.portfolioUrl.trim() !== "",
      hint: "Upload a resume or add a link",
    },
  ];
  const done = items.filter((i) => i.done).length;
  return { items, done, percent: Math.round((done / items.length) * 100) };
}

/** Experience is answered: at least one role, or a number of years (0 is Fresher). */
export function hasExperienceAnswer(draft: Pick<ProfileDraft, "experiences" | "totalExpYears">) {
  return draft.experiences.length > 0 || draft.totalExpYears !== null;
}

/**
 * Required before saving, in the order the form shows them. Signing up needs a
 * resume, skills and experience (Fresher counts). Applying to a job also needs the
 * expected CTC and notice period.
 */
export function missingToSave(draft: ProfileDraft, hasResume: boolean, forApply = false): string[] {
  const missing: string[] = [];
  if (draft.name.trim().length < 2) missing.push("your name");
  if (!draft.email.trim()) missing.push("email");
  if (draft.city.trim().length < 2) missing.push("city");
  if (!hasExperienceAnswer(draft)) missing.push("experience (a role, or tick Fresher)");
  if (draft.skills.length === 0) missing.push("a skill");
  if (forApply && !draft.expectedCtcLpa) missing.push("expected CTC");
  if (forApply && !draft.noticePeriod) missing.push("notice period");
  if (!hasResume) missing.push("your resume");
  return missing;
}

/** "Add expected CTC and notice period to save" */
export function missingSentence(missing: string[]): string {
  if (missing.length === 0) return "";
  const list =
    missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
  return `Add ${list} to save`;
}

const key = (skill: string) => canonicalSkill(skill).toLowerCase();

/** Which of the job's skills the profile already has. */
export function skillFit(jobSkills: string[], profileSkills: string[]) {
  const have = new Set(profileSkills.map(key));
  const wanted = jobSkills.filter(Boolean);
  const matched = wanted.filter((s) => have.has(key(s)));
  const missing = wanted.filter((s) => !have.has(key(s)));
  return { matched, missing, total: wanted.length };
}

/** Adds a skill once, using its usual spelling. */
export function addSkill(skills: string[], raw: string): string[] {
  const name = canonicalSkill(raw).slice(0, 40);
  if (!name) return skills;
  if (skills.some((s) => key(s) === key(name))) return skills;
  return [...skills, name];
}

export function noticeLabel(value: ProfileDraft["noticePeriod"]): string {
  return value ? NOTICE_LABELS[value] : "";
}

/** "Jun 2024" from "2024-06". */
export function monthLabel(value: string): string {
  const [y, m] = value.split("-").map(Number);
  if (!y || !m) return "";
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
