/**
 * Turns a stored job into everything the job page shows.
 *
 * Admin filled fields always win. When a field is empty we either hide its section
 * or derive a sensible line from data we do have (for example must-haves from skills).
 * Pure, so it is unit tested.
 */
import {
  LEVEL_INFO,
  type JobTypeValue,
  type LevelValue,
  type WorkModeValue,
} from "@/lib/constants";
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
  joiningTimeline: string | null;
  officeDaysPerWeek: number | null;
  level: number;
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

function levelOf(level: number): LevelValue {
  return level === 2 || level === 3 ? level : 1;
}

export function buildJobDetailView(job: JobDetailSource, postedDaysAgo: number) {
  const level = levelOf(job.level);
  const levelInfo = LEVEL_INFO[level];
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
      value: salary ?? (stipend ? `${stipend} /mo` : "Not disclosed"),
      note: fixed
        ? `Fixed ${fixed}`
        : isInternship && stipend && salary
          ? `Stipend ${stipend} /mo`
          : undefined,
    },
    {
      label: "Experience",
      value: experienceLabel(job.fresher, job.expMin, job.expMax),
      note: job.fresher ? "Freshers welcome" : undefined,
    },
    {
      label: "Location",
      value: place,
      note: job.officeDaysPerWeek
        ? `${job.officeDaysPerWeek} ${job.officeDaysPerWeek === 1 ? "day" : "days"} a week`
        : workModeLabel(job.workMode),
    },
    { label: "Joining", value: job.joiningTimeline ?? "Flexible", note: "Notice period" },
    {
      label: "Openings",
      value: job.openings ? String(job.openings) : "Not specified",
      note: `${job.applicantsCount.toLocaleString("en-IN")} applied`,
    },
    {
      label: "Passport level",
      value: `Level ${level}`,
      note: `${levelInfo.where} · ${levelInfo.roundMinutes} min`,
    },
  ];

  const highlights = [
    {
      icon: "star" as const,
      text: isRemote ? "Remote" : `${workModeLabel(job.workMode)} · ${job.city}`,
    },
    { icon: "briefcase" as const, text: `${jobTypeLabel(job.type)} role` },
    ...(benefits[0] ? [{ icon: "rupee" as const, text: benefits[0].title }] : []),
    { icon: "clock" as const, text: "Apply with your PW JOB Passport" },
  ];

  const headerMeta = [
    `Posted ${postedLabel(postedDaysAgo).toLowerCase()}`,
    ...(job.openings ? [`${job.openings} ${job.openings === 1 ? "opening" : "openings"}`] : []),
    `${job.applicantsCount.toLocaleString("en-IN")} applicants`,
  ];

  const mustHaves =
    job.mustHaves.length > 0
      ? job.mustHaves
      : job.skills.map((s) => `${s} in real work or projects`);

  const company = job.company;
  const companyFacts = [
    company.foundedYear ? { label: "Founded", value: String(company.foundedYear) } : null,
    company.teamSize ? { label: "Team size", value: company.teamSize } : null,
    company.stage ? { label: "Stage", value: company.stage } : null,
    company.rating != null ? { label: "Rating", value: `${company.rating.toFixed(1)} ★` } : null,
    company.website
      ? { label: "Website", value: company.website.replace(/^https?:\/\//, "") }
      : null,
  ].filter((f): f is { label: string; value: string } => f !== null);

  return {
    level,
    place,
    headerMeta,
    chips: [jobTypeLabel(job.type), workModeLabel(job.workMode)],
    facts,
    highlights,
    about: job.description ?? job.summary,
    team: job.teamDescription ?? `You join the ${job.title} team at ${company.name}.`,
    reportsTo: job.reportsTo ?? "Hiring manager",
    responsibilities: job.responsibilities,
    mustHaves,
    goodToHaves: job.goodToHaves,
    tools: job.tools,
    education: job.education,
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
        detail: levelInfo.online
          ? `${levelInfo.roundMinutes} min · online, from home`
          : `${levelInfo.roundMinutes} min · at a PW centre`,
      },
      {
        title: "Apply with your passport",
        detail: `${company.name} decides. You see the result here`,
      },
    ],
    pathNote: `Score ${levelInfo.minScore}% or more to reach Level ${level}. Every passport gives you 3 applications for 3 months. You can reattempt after 14 days.`,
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

export type JobDetailView = ReturnType<typeof buildJobDetailView>;
