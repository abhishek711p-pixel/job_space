import {
  type JobRoundModeValue,
  type JobTypeValue,
  type LevelValue,
  type WorkModeValue,
} from "@/lib/constants";
import { jobRoundWhereLabel } from "@/lib/qualify/rules";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { clampCmsLevel, findLevelConfig } from "@/lib/cms/helpers";
import type { CmsLevelConfig } from "@/lib/cms/types";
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

export type JobCardData = {
  id: string;
  slug?: string;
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
  roundMode?: JobRoundModeValue;
  applicants: number;
  replyTimeDays: number | null;
  postedDaysAgo: number;
};

type JobCardSource = Omit<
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
    ...(job.slug ? { slug: job.slug } : {}),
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
    roundMode: job.roundMode,
    applicants: job.applicantsCount,
    replyTimeDays: job.replyTimeDays,
    postedDaysAgo: daysSince(job.publishedAt, now),
  };
}

type CardPay = { primary: string; unit?: string; secondary?: string };
type CardSignal = { kind: "new" | "reply"; label: string };

type JobCardView = {
  pay: CardPay | null;
  noPayLabel: string;
  meta: string;
  signal: CardSignal | null;
  applicantsLabel: string;
  /** Details for the passport (i) explanation on the card. */
  passportInfo: { level: number; maxLevel: number; where: string; roundMinutes: number };
  levelLabel: string;
  qualifyLabel: string;
  postedLabel: string;
};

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

function levelOf(
  level: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): LevelValue {
  return clampCmsLevel(level || 1, levels);
}

export function buildJobCardView(
  job: JobCardData,
  {
    showFullTime = true,
    levels,
  }: { showFullTime?: boolean; levels?: readonly CmsLevelConfig[] } = {},
): JobCardView {
  const activeLevels = levels && levels.length > 0 ? levels : DEFAULT_CMS_CONFIG.levels;
  const level = levelOf(job.level, activeLevels);
  const levelInfo = findLevelConfig(activeLevels, level);
  const place =
    job.workMode === "REMOTE" ? "Remote" : `${job.city} · ${workModeLabel(job.workMode)}`;
  const meta = [place, experienceLabel(job.fresher, job.expMin, job.expMax)];
  if (showFullTime || job.type !== "FULL_TIME") meta.push(jobTypeLabel(job.type));

  const roundMode: JobRoundModeValue = job.roundMode ?? (levelInfo.online ? "BOTH" : "CENTRE");
  const qualifyLabel =
    roundMode === "ONLINE"
      ? "Qualify online"
      : roundMode === "CENTRE"
        ? "Qualify at a PW centre"
        : "Qualify online or at a PW centre";

  return {
    pay: payOf(job),
    noPayLabel: job.type === "INTERNSHIP" ? "Unpaid" : "Salary not disclosed",
    meta: meta.join(" · "),
    signal: signalOf(job),
    applicantsLabel:
      job.applicants > 0
        ? `${job.applicants.toLocaleString("en-IN")} applied`
        : "Be the first to apply",
    passportInfo: {
      level,
      maxLevel: Math.max(...activeLevels.map((l) => l.level)),
      where: jobRoundWhereLabel(roundMode),
      roundMinutes: levelInfo.roundMinutes,
    },
    levelLabel: `Level ${level} job`,
    qualifyLabel,
    postedLabel: postedLabel(job.postedDaysAgo),
  };
}
