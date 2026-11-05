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
