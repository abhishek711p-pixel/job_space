import { SKILL_DICTIONARY, canonicalSkill } from "@/lib/resume/skills";
import { expandQuery, normalize, type ExpandedQuery } from "@/lib/search/smart-search";
import type { WorkModeValue } from "@/lib/constants";

/** What the recommender knows about one learner. Plain data, so it can be a cache key. */
export type MatchSignals = {
  /** Canonical skill names from the profile and the passport that matching uses. */
  skills: string[];
  /** Lower case spellings of those skills, aliases included, for matching job skills. */
  skillKeys: string[];
  /** Roles the learner picked, as they wrote them, in their order. Matched against job titles. */
  targetRoles: string[];
  /** Recent job titles not already in targetRoles, normalised. A weaker title signal. */
  pastRoles: string[];
  /** Phrases that find candidate jobs through the full text index. */
  phrases: string[];
  years: number | null;
  fresher: boolean;
  passportLevel: number | null;
  /** Annual CTC in INR. */
  expectedCtc: number | null;
  workModes: WorkModeValue[];
  city: string | null;
  /** Jobs already applied to. Never recommended again. */
  appliedJobIds: string[];
};

export type SignalInput = {
  profileSkills: string[];
  passportSkills: string[];
  targetRoles: string[];
  experienceTitles: string[];
  totalExpYears: number | null;
  careerStage: "STUDENT" | "WORKING" | "BETWEEN_JOBS" | null;
  passportLevel: number | null;
  expectedCtc: number | null;
  workModes: WorkModeValue[];
  city: string | null;
  appliedJobIds: string[];
};

const MAX_SKILLS = 30;
const MAX_TARGET_ROLES = 5;
const MAX_PAST_ROLES = 2;
const MAX_PHRASES = 40;

const ALIASES = new Map<string, string[]>(
  SKILL_DICTIONARY.map(([name, ...aliases]) => [name, [name.toLowerCase(), ...aliases]]),
);

/** Words that say how someone works, not what they do. Matching on them alone is noise. */
const ROLE_NOISE = new Set(["intern", "internship", "trainee", "fresher"]);

/** Grade words in a title. "Software Engineer II" is still a software engineer. */
const SENIORITY = new Set([
  "i",
  "ii",
  "iii",
  "iv",
  "sr",
  "sr.",
  "jr",
  "jr.",
  "senior",
  "junior",
  "lead",
  "principal",
  "staff",
]);

/** Search terms for one role, minus the generic ones. Null when nothing specific is left. */
export function roleTerms(role: string): ExpandedQuery | null {
  const expanded = expandQuery(
    normalize(role)
      .split(" ")
      .filter((w) => !SENIORITY.has(w))
      .join(" "),
  );
  if (!expanded) return null;
  const phrases = expanded.phrases.filter((p) => !ROLE_NOISE.has(p));
  const tokens = expanded.tokens.filter((t) => !ROLE_NOISE.has(t));
  if (phrases.length === 0 && tokens.length === 0) return null;
  return { query: expanded.query, phrases: phrases.length ? phrases : [tokens.join(" ")], tokens };
}

/** Skills almost every job lists. On their own they say nothing about fit. */
const SOFT_SKILLS = new Set([
  "communication",
  "communication skills",
  "english",
  "hindi",
  "teamwork",
  "team work",
  "team handling",
  "leadership",
  "time management",
  "problem solving",
  "critical thinking",
  "presentation",
  "presentation skills",
  "interpersonal skills",
  "stakeholder management",
]);

export function isSoftSkill(skill: string): boolean {
  return SOFT_SKILLS.has(skill.trim().toLowerCase());
}

export function skillKeysOf(skills: string[]): string[] {
  const keys = new Set<string>();
  for (const skill of skills) {
    const name = canonicalSkill(skill);
    for (const key of ALIASES.get(name) ?? [name.toLowerCase()]) keys.add(key);
  }
  return [...keys];
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((v) => {
    const key = v.toLowerCase();
    if (!v || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildSignals(input: SignalInput): MatchSignals {
  const skills = unique(
    [...input.profileSkills, ...input.passportSkills].map((s) => canonicalSkill(s)),
  ).slice(0, MAX_SKILLS);
  // Match on what someone can do. Soft skills count only when nothing else is listed.
  const hard = skills.filter((s) => !isSoftSkill(s));
  const matchOn = hard.length > 0 ? hard : skills;
  const clean = (r: string) => r.trim().replace(/\s+/g, " ");
  // A role only counts if it still says something once "intern" and grade words are gone.
  const targetRoles = unique(input.targetRoles.map(clean))
    .filter((r) => roleTerms(r))
    .slice(0, MAX_TARGET_ROLES);
  const targetKeys = new Set(targetRoles.map(normalize));
  const pastRoles = unique(input.experienceTitles.map(clean))
    .map(normalize)
    .filter((r) => r && !targetKeys.has(r) && roleTerms(r))
    .slice(0, MAX_PAST_ROLES);

  // Target roles first, so they always make it into the candidate search.
  const rolePhrases = [...targetRoles, ...pastRoles].flatMap((r) => roleTerms(r)?.phrases ?? []);
  const phrases = unique([...rolePhrases, ...matchOn.map(normalize)].filter(Boolean)).slice(
    0,
    MAX_PHRASES,
  );

  const years = input.totalExpYears;
  return {
    skills: matchOn,
    skillKeys: skillKeysOf(matchOn),
    targetRoles,
    pastRoles,
    phrases,
    years,
    fresher: years === 0 || (years == null && input.careerStage === "STUDENT"),
    passportLevel: input.passportLevel,
    expectedCtc: input.expectedCtc,
    workModes: [...input.workModes].sort(),
    city: input.city?.trim() || null,
    appliedJobIds: [...input.appliedJobIds].sort(),
  };
}

/** "Roles: Data Analyst. Skills: SQL, Excel +2 more." What the matches are based on. */
export function matchedOnText(roles: string[], skills: string[]): string {
  const list = (items: string[], shown: number) =>
    items.slice(0, shown).join(", ") +
    (items.length > shown ? ` +${items.length - shown} more` : "");
  const parts: string[] = [];
  if (roles.length) parts.push(`Roles: ${list(roles, 2)}.`);
  if (skills.length) parts.push(`Skills: ${list(skills, 3)}.`);
  return parts.join(" ");
}

/** A learner needs at least a skill or a role before matching means anything. */
export function canRecommend(signals: MatchSignals): boolean {
  return signals.phrases.length > 0;
}

/** How one job scored, as returned by the ranking query. */
export type MatchRow = {
  id: string;
  score: number;
  matchedSkills: string[];
  /** Index in targetRoles of the first target role the job title matches, or null. */
  targetRoleIndex: number | null;
  /** The title matches a past job title (only checked when no target role matched). */
  pastRoleMatch: boolean;
  expFit: boolean;
  levelOk: boolean | null;
  jobLevel: number;
  payOk: boolean;
};

export type MatchStrength = "strong" | "good" | "fair";

/** One line on a match card. "need" lines are steps still to take, not strengths. */
export type MatchReason = {
  text: string;
  need?: boolean;
  /** Passport lines get the (i) explanation; the level makes it specific. */
  passportLevel?: number;
};

export type JobMatch = {
  strength: MatchStrength;
  label: string;
  reasons: MatchReason[];
};

const STRONG = 14;
const GOOD = 8;

export function strengthOf(score: number): MatchStrength {
  if (score >= STRONG) return "strong";
  if (score >= GOOD) return "good";
  return "fair";
}

const LABELS: Record<MatchStrength, string> = {
  strong: "Strong match",
  good: "Good match",
  fair: "Worth a look",
};

function listSkills(skills: string[]): string {
  const shown = skills.slice(0, 3).join(", ");
  return skills.length > 3 ? `${shown} +${skills.length - 3} more` : shown;
}

export function explainMatch(row: MatchRow, signals: MatchSignals): JobMatch {
  const reasons: MatchReason[] = [];
  if (row.matchedSkills.length > 0)
    reasons.push({ text: `Your skills: ${listSkills(row.matchedSkills)}` });
  const target = row.targetRoleIndex == null ? undefined : signals.targetRoles[row.targetRoleIndex];
  if (target) reasons.push({ text: `Your target role: ${target}` });
  else if (row.pastRoleMatch) reasons.push({ text: "Close to a role you've had" });
  if (row.expFit) {
    reasons.push({
      text:
        signals.fresher || signals.years === 0
          ? "Open to freshers"
          : `Fits your ${signals.years} ${signals.years === 1 ? "year" : "years"} of experience`,
    });
  }
  if (row.payOk && signals.expectedCtc) reasons.push({ text: "Pays what you expect" });
  if (row.levelOk === true)
    reasons.push({
      text: `Your Level ${signals.passportLevel} passport covers it`,
      passportLevel: row.jobLevel,
    });
  if (row.levelOk === false)
    reasons.push({
      text: `Needs a Level ${row.jobLevel} passport`,
      need: true,
      passportLevel: row.jobLevel,
    });
  if (row.levelOk === null)
    reasons.push({
      text: `Get a Level ${row.jobLevel} passport to apply`,
      need: true,
      passportLevel: row.jobLevel,
    });

  const strength = strengthOf(row.score);
  return { strength, label: LABELS[strength], reasons: reasons.slice(0, 4) };
}
