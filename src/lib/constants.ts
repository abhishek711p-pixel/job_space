export const WORK_MODES = ["ON_SITE", "HYBRID", "REMOTE"] as const;
export const JOB_TYPES = ["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT"] as const;
export const EXPERIENCE_BANDS = ["fresher", "0-2", "2-5", "5+"] as const;

export type WorkModeValue = (typeof WORK_MODES)[number];
export type JobTypeValue = (typeof JOB_TYPES)[number];
export type ExperienceBand = (typeof EXPERIENCE_BANDS)[number];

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

export type LevelValue = 1 | 2 | 3;
export const LEVELS: readonly LevelValue[] = [1, 2, 3];

/**
 * Each round is for one level, set by the job. It passes at the level's pass mark,
 * otherwise it fails. Level 3 needs more than 60%, so 61 on the whole-number score.
 */
export function passMarkLabel(level: LevelValue): string {
  return level === 3 ? "more than 60%" : `${LEVEL_INFO[level].minScore}%`;
}

/** Short form for tables and badges: "Pass 40%", or "Pass 61%" for Level 3 (over 60%). */
export function passMarkShort(level: LevelValue): string {
  return `Pass ${LEVEL_INFO[level].minScore}%`;
}

export const LEVEL_INFO: Record<
  LevelValue,
  {
    minScore: number;
    roundMinutes: number;
    where: string;
    online: boolean;
    name: string;
    pay: string;
    perks: string[];
  }
> = {
  1: {
    minScore: 40,
    roundMinutes: 60,
    where: "Online or PW centre",
    online: true,
    name: "Entry",
    pay: "Up to ₹3.5 LPA · stipend up to ₹10k",
    perks: ["Entry level roles and internships", "Partner company drives at Level 1"],
  },
  2: {
    minScore: 40,
    roundMinutes: 60,
    where: "Online or PW centre",
    online: true,
    name: "Intermediate",
    pay: "₹3.5–6 LPA · stipend up to ₹20k",
    perks: ["Roles up to ₹6 LPA", "Partner company drives at Level 1 and 2"],
  },
  3: {
    minScore: 61,
    roundMinutes: 90,
    where: "PW centre only",
    online: false,
    name: "Advanced",
    pay: "Above ₹6 LPA · stipend above ₹20k",
    perks: [
      "Every partner company drive",
      "Premium interview pipelines",
      "Top-tier roles at any salary",
    ],
  },
};
