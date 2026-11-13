/** Application statuses, in the order an application moves through them. Pure. */
export const APPLICATION_STATUSES = [
  "APPLIED",
  "IN_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "NOT_SELECTED",
] as const;

export type ApplicationStatusValue = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatusValue, string> = {
  APPLIED: "Applied",
  IN_REVIEW: "In review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  SELECTED: "Selected",
  NOT_SELECTED: "Not selected",
};

/** One line under the status, for the learner. */
export const APPLICATION_STATUS_HELP: Record<ApplicationStatusValue, string> = {
  APPLIED: "Sent with your passport. The company hasn't opened it yet.",
  IN_REVIEW: "The company is looking at your profile and scores.",
  SHORTLISTED: "You're on the shortlist. Expect a call or email from the company.",
  INTERVIEW: "The company wants to interview you. Check your email and phone.",
  SELECTED: "You got the job. The company will share the offer with you.",
  NOT_SELECTED: "Not this time. Your passport still works for other jobs.",
};

export type StatusTone = "neutral" | "progress" | "good" | "bad";

export const APPLICATION_STATUS_TONE: Record<ApplicationStatusValue, StatusTone> = {
  APPLIED: "neutral",
  IN_REVIEW: "progress",
  SHORTLISTED: "progress",
  INTERVIEW: "progress",
  SELECTED: "good",
  NOT_SELECTED: "bad",
};

export function isApplicationStatus(value: unknown): value is ApplicationStatusValue {
  return typeof value === "string" && (APPLICATION_STATUSES as readonly string[]).includes(value);
}

/** Longest note to the employer, in characters. */
export const NOTE_MAX = 500;

export type PassportSlot = {
  id: string;
  level: number;
  applicationsTotal: number;
  used: number;
};

/**
 * Which passport an application uses: one that covers the job's level and still
 * has applications left. The highest level first, then the one ending soonest
 * (the input is already ordered that way). Null when none fits.
 */
export function pickPassport(passports: PassportSlot[], jobLevel: number): PassportSlot | null {
  return passports.find((p) => p.level >= jobLevel && p.used < p.applicationsTotal) ?? null;
}
