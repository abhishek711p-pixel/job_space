import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { findLevelConfig, passMarkShortText, passMarkText } from "@/lib/cms/helpers";
import type { CmsLevelConfig } from "@/lib/cms/types";

export const WORK_MODES = ["ON_SITE", "HYBRID", "REMOTE"] as const;
export const OTP_LENGTH = 6;
export const JOB_TYPES = ["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT"] as const;
export const JOB_ROUND_MODES = ["ONLINE", "CENTRE", "BOTH"] as const;
export const EXPERIENCE_BANDS = ["fresher", "0-2", "2-5", "5+"] as const;

export type WorkModeValue = (typeof WORK_MODES)[number];
export type JobTypeValue = (typeof JOB_TYPES)[number];
export type JobRoundModeValue = (typeof JOB_ROUND_MODES)[number];
export type ExperienceBand = (typeof EXPERIENCE_BANDS)[number];

export const JOB_ROUND_MODE_LABELS: Record<JobRoundModeValue, string> = {
  ONLINE: "Online",
  CENTRE: "Offline (PW centre)",
  BOTH: "Online or PW centre",
};

export const WORK_MODE_LABELS: Record<WorkModeValue, string> = {
  ON_SITE: "On-site",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

export const JOB_TYPE_LABELS: Record<JobTypeValue, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  INTERNSHIP: "Internship",
  CONTRACT: "Contract",
};

export const EXPERIENCE_LABELS: Record<ExperienceBand, string> = {
  fresher: "Fresher",
  "0-2": "0–2 yrs",
  "2-5": "2–5 yrs",
  "5+": "5+ yrs",
};

export const JOB_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "PUBLISHED",
  "RETURNED",
  "CLOSED",
] as const;
export type JobStatusValue = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatusValue, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending approval",
  PUBLISHED: "Published",
  RETURNED: "Returned",
  CLOSED: "Closed",
};

export const JOB_SORTS = ["relevance", "recent", "oldest", "salary_asc", "salary_desc"] as const;
export type JobSortValue = (typeof JOB_SORTS)[number];

export const JOB_SORT_LABELS: Record<JobSortValue, string> = {
  relevance: "Best match",
  recent: "Newest",
  oldest: "Oldest",
  salary_desc: "Highest salary",
  salary_asc: "Lowest salary",
};

export const MIN_SALARY_LPA = [3, 5, 8, 12, 20] as const;

export type LevelValue = number;
export const LEVELS: readonly LevelValue[] = DEFAULT_CMS_CONFIG.levels.map((l) => l.level);

export function getLevelInfo(
  level: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): CmsLevelConfig {
  return findLevelConfig(levels, level);
}

/**
 * Each round is for one level, set by the job. It passes at the level's pass mark,
 * otherwise it fails.
 */
export function passMarkLabel(
  level: LevelValue,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): string {
  return passMarkText(findLevelConfig(levels, level));
}

/** Natural phrase for prose: "40% or more" or "more than 60%". */
export function passMarkPhrase(
  level: LevelValue,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): string {
  const cfg = findLevelConfig(levels, level);
  return cfg.passMarkMode === "more_than" ? passMarkText(cfg) : `${cfg.minScore}% or more`;
}

/** Short form for tables and badges: "Pass 40%", or "Pass 61%" for Level 3. */
export function passMarkShort(
  level: LevelValue,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): string {
  return passMarkShortText(findLevelConfig(levels, level));
}

export const LEVEL_INFO: Record<
  number,
  {
    minScore: number;
    roundMinutes: number;
    where: string;
    online: boolean;
    name: string;
    pay: string;
    perks: string[];
  }
> = Object.fromEntries(
  DEFAULT_CMS_CONFIG.levels.map((l) => [
    l.level,
    {
      minScore: l.minScore,
      roundMinutes: l.roundMinutes,
      where: l.where,
      online: l.online,
      name: l.name,
      pay: l.paySummary,
      perks: l.perks,
    },
  ]),
);
