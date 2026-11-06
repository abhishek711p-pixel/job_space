import {
  LEVEL_INFO,
  type JobTypeValue,
  type LevelValue,
  type WorkModeValue,
} from "@/lib/constants";
import {
  experienceLabel,
  formatLpa,
  formatMonthly,
  formatStipend,
  jobTypeLabel,
  postedLabel,
  workModeLabel,
} from "@/lib/format";

const DAY = 24 * 60 * 60 * 1000;

/** Everything a job card needs. Small on purpose: lists send many of these to the browser. */
export type JobCardData = {
  id: string;
  title: string;
  companyName: string;
  logoColor: string;
  logoUrl: string | null;
  verified: boolean;
  rating: number | null;
  city: string;
  workMode: WorkModeValue;
  type: JobTypeValue;
  fresher: boolean;
  expMin: number;
  expMax: number;
  salaryMin: number | null;
  salaryMax: number | null;
  stipendMin: number | null;
  stipendMax: number | null;
  level: number;
  applicants: number;
  replyTimeDays: number | null;
  postedDaysAgo: number;
};

/** The database row shape the card is built from (see JOB_CARD_SELECT). */
export type JobCardSource = Omit<
  JobCardData,
  "companyName" | "logoColor" | "logoUrl" | "verified" | "rating" | "applicants" | "postedDaysAgo"
> & {
  applicantsCount: number;
  publishedAt: Date | null;
  company: {
    name: string;
    logoColor: string;
    logoUrl: string | null;
    verified: boolean;
    rating: number | null;
  };
};

export function daysSince(date: Date | null, now: number): number {
  if (!date) return 0;
  return Math.max(0, Math.floor((now - date.getTime()) / DAY));
}

export function toJobCard(job: JobCardSource, now = Date.now()): JobCardData {
  return {
    id: job.id,
    title: job.title,
    companyName: job.company.name,
    logoColor: job.company.logoColor,
    logoUrl: job.company.logoUrl,
    verified: job.company.verified,
    rating: job.company.rating,
    city: job.city,
    workMode: job.workMode,
    type: job.type,
    fresher: job.fresher,
    expMin: job.expMin,
    expMax: job.expMax,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    stipendMin: job.stipendMin,
    stipendMax: job.stipendMax,
    level: job.level,
    applicants: job.applicantsCount,
    replyTimeDays: job.replyTimeDays,
    postedDaysAgo: daysSince(job.publishedAt, now),
  };
}

export type CardPay = { primary: string; unit?: string; secondary?: string };
export type CardSignal = { kind: "new" | "reply"; label: string };

export type JobCardView = {
  pay: CardPay | null;
  noPayLabel: string;
  meta: string;
  signal: CardSignal | null;
  applicantsLabel: string;
  levelLabel: string;
  qualifyLabel: string;
  postedLabel: string;
};

/** Annual CTC to an approximate monthly figure, rounded to the nearest thousand. */
function monthlyFromAnnual(n: number): number {
  return Math.round(n / 12 / 1000) * 1000;
}

function payOf(job: JobCardData): CardPay | null {
  const stipend = formatStipend(job.stipendMin, job.stipendMax);
  if (job.type === "INTERNSHIP" && stipend) {
    const annual = formatLpa(
      job.stipendMin != null ? job.stipendMin * 12 : null,
      job.stipendMax != null ? job.stipendMax * 12 : null,
    );
    return { primary: stipend, unit: "/mo", secondary: annual ?? undefined };
  }
  const salary = formatLpa(job.salaryMin, job.salaryMax);
  if (!salary) return null;
  const monthly = formatMonthly(
    job.salaryMin != null ? monthlyFromAnnual(job.salaryMin) : null,
    job.salaryMax != null ? monthlyFromAnnual(job.salaryMax) : null,
  );
  return { primary: salary, secondary: monthly ? `≈ ${monthly} a month` : undefined };
}

function signalOf(job: JobCardData): CardSignal | null {
  if (job.postedDaysAgo === 0) return { kind: "new", label: "New today" };
  const reply = job.replyTimeDays;
  if (reply != null && reply <= 1) return { kind: "reply", label: "Replies within a day" };
  if (reply != null && reply <= 7) return { kind: "reply", label: `Replies in ${reply} days` };
  return null;
}

function levelOf(level: number): LevelValue {
  return Math.min(3, Math.max(1, Math.round(level || 1))) as LevelValue;
}

/**
 * Display strings for a job card. Pure, so the list page and the landing
 * carousel show the same numbers. Full-time is the default job type, so the
 * list card leaves it out of the meta line (as in the design).
 */
export function buildJobCardView(
  job: JobCardData,
  { showFullTime = true }: { showFullTime?: boolean } = {},
): JobCardView {
  const level = levelOf(job.level);
  const place =
    job.workMode === "REMOTE" ? "Remote" : `${job.city} · ${workModeLabel(job.workMode)}`;
  const meta = [place, experienceLabel(job.fresher, job.expMin, job.expMax)];
  if (showFullTime || job.type !== "FULL_TIME") meta.push(jobTypeLabel(job.type));

  return {
    pay: payOf(job),
    noPayLabel: job.type === "INTERNSHIP" ? "Unpaid" : "Salary not disclosed",
    meta: meta.join(" · "),
    signal: signalOf(job),
    applicantsLabel:
      job.applicants > 0
        ? `${job.applicants.toLocaleString("en-IN")} applied`
        : "Be the first to apply",
    levelLabel: `Level ${level} job`,
    qualifyLabel: LEVEL_INFO[level].online
      ? "Qualify online or at a PW centre"
      : "Qualify at a PW centre",
    postedLabel: postedLabel(job.postedDaysAgo),
  };
}
