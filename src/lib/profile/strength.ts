import { canonicalSkill } from "@/lib/resume/skills";
import { MAX_TARGET_ROLES, NOTICE_LABELS, type ProfileDraft } from "@/lib/validators/profile";

type StrengthItem = { key: string; label: string; done: boolean; hint: string };

export function profileStrength(draft: ProfileDraft, hasResume: boolean) {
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
    {
      key: "looking",
      label: "Job preferences",
      done: Boolean(draft.noticePeriod && draft.workModes.length > 0),
      hint: "Notice period and work mode",
    },
    {
      key: "proof",
      label: "Resume or links",
      done:
        hasResume ||
        draft.portfolioUrl.trim() !== "" ||
        draft.githubUrl.trim() !== "" ||
        draft.linkedinUrl.trim() !== "",
      hint: "Upload a resume or add a link",
    },
  ];
  const done = items.filter((i) => i.done).length;
  return { items, done, percent: Math.round((done / items.length) * 100) };
}

export function hasExperienceAnswer(draft: Pick<ProfileDraft, "experiences" | "totalExpYears">) {
  return draft.experiences.length > 0 || draft.totalExpYears !== null;
}

export function missingToSave(draft: ProfileDraft, hasResume: boolean): string[] {
  const missing: string[] = [];
  if (draft.name.trim().length < 2) missing.push("your name");
  if (!draft.email.trim()) missing.push("email");
  if (draft.city.trim().length < 2) missing.push("city");
  if (!hasExperienceAnswer(draft)) missing.push("experience (a role, or tick Fresher)");
  if (draft.skills.length === 0) missing.push("a skill");
  // Asked with the first resume so that applying never needs another form.
  if (!draft.noticePeriod) missing.push("notice period");
  if (!hasResume) missing.push("your resume");
  return missing;
}

export function missingSentence(missing: string[]): string {
  if (missing.length === 0) return "";
  const list =
    missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
  return `Add ${list} to save`;
}

const key = (skill: string) => canonicalSkill(skill).toLowerCase();

export function skillFit(jobSkills: string[], profileSkills: string[]) {
  const have = new Set(profileSkills.map(key));
  const seen = new Set<string>();
  const wanted = jobSkills.filter((skill) => {
    const skillKey = key(skill);
    if (!skillKey || seen.has(skillKey)) return false;
    seen.add(skillKey);
    return true;
  });
  const matched = wanted.filter((s) => have.has(key(s)));
  const missing = wanted.filter((s) => !have.has(key(s)));
  return { matched, missing, total: wanted.length };
}

export function addSkill(skills: string[], raw: string): string[] {
  const name = canonicalSkill(raw).slice(0, 40);
  if (!name) return skills;
  if (skills.some((s) => key(s) === key(name))) return skills;
  return [...skills, name];
}

/** Adds a target role unless it is already there (any case) or the list is full. */
export function addRole(roles: string[], raw: string): string[] {
  const role = raw.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!role || roles.length >= MAX_TARGET_ROLES) return roles;
  if (roles.some((r) => r.toLowerCase() === role.toLowerCase())) return roles;
  return [...roles, role];
}

export function noticeLabel(value: ProfileDraft["noticePeriod"]): string {
  return value ? NOTICE_LABELS[value] : "";
}

export function monthLabel(value: string): string {
  const [y, m] = value.split("-").map(Number);
  if (!y || !m) return "";
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
