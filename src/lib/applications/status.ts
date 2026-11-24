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

export const APPLICATION_STATUS_HELP: Record<ApplicationStatusValue, string> = {
  APPLIED: "Sent with your passport. The company hasn't opened it yet.",
  IN_REVIEW: "The company is looking at your profile and scores.",
  SHORTLISTED: "You're on the shortlist. Expect a call or email from the company.",
  INTERVIEW: "The company wants to interview you. Check your email and phone.",
  SELECTED: "You got the job. The company will share the offer with you.",
  NOT_SELECTED: "Not this time. Your passport still works for other jobs.",
};

type StatusTone = "neutral" | "progress" | "good" | "bad";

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

export const NOTE_MAX = 500;

export type PassportSlot = {
  id: string;
  level: number;
  applicationsTotal: number;
  used: number;
};

export function pickPassport(passports: PassportSlot[], jobLevel: number): PassportSlot | null {
  return passports.find((p) => p.level >= jobLevel && p.used < p.applicationsTotal) ?? null;
}
