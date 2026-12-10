import {
  type JobRoundModeValue,
  type JobTypeValue,
  type LevelValue,
  type WorkModeValue,
  passMarkPhrase,
} from "@/lib/constants";
import { jobRoundWhereLabel, reattemptWait } from "@/lib/qualify/rules";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { clampCmsLevel, findLevelConfig } from "@/lib/cms/helpers";
import type { CmsConfig, CmsLevelConfig } from "@/lib/cms/types";
import {
  experienceLabel,
  formatLpa,
  formatStipend,
  jobTypeLabel,
  postedLabel,
  workModeLabel,
} from "@/lib/format";

export type BenefitIcon =
  "shield" | "book" | "calendar" | "briefcase" | "rupee" | "laptop" | "gift";

export type JobDetailSource = {
  title: string;
  summary: string;
  description: string | null;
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
  fixedPayMin: number | null;
  fixedPayMax: number | null;
  variablePay: string | null;
  packageText?: string | null;
  joiningTimeline: string | null;
  officeDaysPerWeek: number | null;
  level: number;
  roundMode?: JobRoundModeValue;
  openings: number | null;
  applicantsCount: number;
  skills: string[];
  teamDescription: string | null;
  reportsTo: string | null;
  responsibilities: string[];
  mustHaves: string[];
  goodToHaves: string[];
  tools: string[];
  education: string | null;
  benefits: unknown;
  workDetails: string | null;
  qualificationChecks: string[];
  hiringProcess: string[];
  roleDetails: string | null;
  postedByName: string | null;
  postedByRole: string | null;
  replyTimeDays: number | null;
  company: {
    name: string;
    rating: number | null;
    description: string | null;
    foundedYear: number | null;
    teamSize: string | null;
    stage: string | null;
    website: string | null;
  };
};

const BENEFIT_ICON_RULES: [RegExp, BenefitIcon][] = [
  [/insurance|health|medical/i, "shield"],
  [/course|learning|training|certif/i, "book"],
  [/leave|holiday|vacation|time off/i, "calendar"],
  [/ppo|full.?time offer|conversion/i, "briefcase"],
  [/bonus|esop|stock|variable|incentive/i, "rupee"],
  [/laptop|device|equipment/i, "laptop"],
];

export function benefitIcon(title: string): BenefitIcon {
  return BENEFIT_ICON_RULES.find(([re]) => re.test(title))?.[1] ?? "gift";
}

export function parseBenefits(value: unknown): { title: string; detail?: string }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const { title, detail } = item as { title?: unknown; detail?: unknown };
    if (typeof title !== "string" || !title.trim()) return [];
    return [
      {
        title: title.trim(),
        detail: typeof detail === "string" && detail.trim() ? detail.trim() : undefined,
      },
    ];
  });
}

function levelOf(level: number, levels: readonly CmsLevelConfig[]): LevelValue {
  return clampCmsLevel(level || 1, levels);
}

export function buildJobDetailView(
  job: JobDetailSource,
  postedDaysAgo: number,
  cms: Pick<CmsConfig, "levels" | "rules"> = DEFAULT_CMS_CONFIG,
) {
  const levels = cms.levels.length > 0 ? cms.levels : DEFAULT_CMS_CONFIG.levels;
  const level = levelOf(job.level, levels);
  const levelInfo = findLevelConfig(levels, level);
  const roundMode: JobRoundModeValue = job.roundMode ?? (levelInfo.online ? "BOTH" : "CENTRE");
  const whereLabel = jobRoundWhereLabel(roundMode);
  const roundMinutes =
    roundMode === "CENTRE" ? cms.rules.centreRound.minutes : cms.rules.onlineRound.minutes;
  const isInternship = job.type === "INTERNSHIP";
  const isRemote = job.workMode === "REMOTE";

  const salary = formatLpa(job.salaryMin, job.salaryMax);
  const stipend = formatStipend(job.stipendMin, job.stipendMax);
  const fixed = formatLpa(job.fixedPayMin, job.fixedPayMax);
  const place = isRemote ? "Remote" : job.city;

  const benefits = parseBenefits(job.benefits).map((b) => ({ ...b, icon: benefitIcon(b.title) }));

  const facts = [
    {
      label: "CTC",
      value: salary ?? (stipend ? `${stipend} /mo` : job.packageText?.trim() || "Not disclosed"),
      note: fixed
        ? `Fixed ${fixed}`
        : isInternship && stipend && salary
          ? `Stipend ${stipend} /mo`
          : undefined,
    },
    {
      label: "Experience",
      value: experienceLabel(job.fresher, job.expMin, job.expMax),
      note: undefined,
    },
    {
      label: "Location",
      value: place,
      note: isRemote
        ? undefined
        : job.officeDaysPerWeek
          ? `${workModeLabel(job.workMode)} · ${job.officeDaysPerWeek} ${job.officeDaysPerWeek === 1 ? "day" : "days"} a week`
          : workModeLabel(job.workMode),
    },
    {
      label: "Openings",
      value: job.openings ? String(job.openings) : "Not specified",
      note: `${job.applicantsCount.toLocaleString("en-IN")} applied`,
    },
    {
      label: "Passport level",
      value: `Level ${level}`,
      note: `${whereLabel} · ${roundMinutes} min`,
      info: {
        field: "passport" as const,
        context: {
          level,
          maxLevel: Math.max(...levels.map((l) => l.level)),
          where: whereLabel,
          roundMinutes,
        },
      },
    },
  ];

  const headerMeta = [`Posted ${postedLabel(postedDaysAgo).toLowerCase()}`];

  const mustHaves =
    job.mustHaves.length > 0
      ? job.mustHaves
      : job.skills.map((s) => `${s} in real work or projects`);

  const company = job.company;
  const companyFacts = [
    company.foundedYear ? { label: "Founded", value: String(company.foundedYear) } : null,
    company.teamSize ? { label: "Team size", value: company.teamSize } : null,
    company.stage ? { label: "Stage", value: company.stage } : null,
    company.website
      ? { label: "Website", value: company.website.replace(/^https?:\/\//, "") }
      : null,
  ].filter((f): f is { label: string; value: string } => f !== null);

  return {
    level,
    headerMeta,
    chips: [jobTypeLabel(job.type)],
    facts,
    about: job.description ?? job.summary,
    team: job.teamDescription ?? `You join the ${job.title} team at ${company.name}.`,
    reportsTo: job.reportsTo ?? "Hiring manager",
    joiningTimeline: job.joiningTimeline?.trim() || null,
    responsibilities: job.responsibilities,
    mustHaves: mustHaves,
    goodToHaves: job.goodToHaves,
    tools: job.tools,
    education: job.education,
    packageText: job.packageText?.trim() || null,
    pay: {
      total: salary ?? (stipend ? `${stipend} /mo` : null),
      totalNote: isInternship && salary ? "Stipend shown per year" : null,
      fixed,
      variable: job.variablePay,
    },
    benefits,
    workDetails: job.workDetails,
    qualificationChecks: job.qualificationChecks,
    hiringProcess: job.hiringProcess,
    roleDetails: job.roleDetails,
    companyFacts,
    path: [
      { title: "Sign in", detail: "Mobile number or Google" },
      { title: "Profile", detail: "Filled from your resume" },
      {
        title: "Qualification round",
        detail:
          roundMode === "ONLINE"
            ? `${cms.rules.onlineRound.minutes} min · online, from home`
            : roundMode === "CENTRE"
              ? `${cms.rules.centreRound.minutes} min · at a PW centre`
              : `${cms.rules.onlineRound.minutes} min online or at a PW centre`,
      },
      {
        title: "Apply with your passport",
        detail: `Uses 1 of your ${cms.rules.applicationsPerPassport} applications`,
      },
      { title: "Applied", detail: `${company.name} decides. You see the result here` },
    ],
    pathNote: `Level ${level} pass mark: ${passMarkPhrase(level, levels)}${roundMode === "CENTRE" ? " at a PW centre" : roundMode === "ONLINE" ? " (online)" : ""}. Each passport gives ${cms.rules.applicationsPerPassport} applications over ${cms.rules.passportValidMonths} months. Retake ${reattemptWait(cms.rules.reattemptDays)}.`,
    postedBy: {
      name: job.postedByName ?? "Hiring team",
      role: job.postedByRole ?? `Recruiter · ${company.name}`,
      reply: job.replyTimeDays
        ? `Usually replies within ${job.replyTimeDays} ${job.replyTimeDays === 1 ? "day" : "days"}`
        : null,
    },
    equalOpportunity: `${company.name} is an equal opportunity employer. We hire on skills, regardless of gender, caste, religion, disability or background.`,
  };
}
