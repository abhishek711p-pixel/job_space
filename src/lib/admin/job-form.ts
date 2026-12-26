import { parseBenefits } from "@/lib/jobs/detail-view";
import { slugifyCategory } from "@/lib/admin/category";

const LAKH = 100_000;

export function formatJoiningWorkingDays(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const days = Number(trimmed);
    return `${days} ${days === 1 ? "working day" : "working days"}`;
  }
  return trimmed;
}

export function parseJoiningWorkingDays(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^\s*(\d+)/.exec(value);
  return match ? match[1] : "";
}

function text(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function clearableText(fd: FormData, key: string): string | null {
  const v = text(fd, key);
  return v === "" ? null : v;
}

function optionalText(fd: FormData, key: string): string | undefined {
  const v = text(fd, key);
  return v === "" ? undefined : v;
}

function toNumber(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : Number.NaN;
}

function optionalNumber(fd: FormData, key: string): number | undefined {
  const v = text(fd, key);
  return v === "" ? undefined : toNumber(v);
}

function clearableNumber(fd: FormData, key: string): number | null {
  const v = text(fd, key);
  return v === "" ? null : toNumber(v);
}

function linesOf(fd: FormData, key: string): string[] {
  return text(fd, key)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function benefitsOf(fd: FormData): { title: string; detail?: string }[] | null {
  const items = linesOf(fd, "benefits").map((line) => {
    const [title, ...rest] = line.split("|");
    const detail = rest.join("|").trim();
    return detail ? { title: title.trim(), detail } : { title: title.trim() };
  });
  return items.length ? items : null;
}

function lpaToRupees(v: number | null): number | null {
  return v === null || Number.isNaN(v) ? v : Math.round(v * LAKH);
}

export function formDataToJobInput(fd: FormData) {
  const roundMode = optionalText(fd, "roundMode");
  return {
    title: text(fd, "title"),
    summary: text(fd, "summary"),
    description: clearableText(fd, "description"),
    company: {
      name: text(fd, "companyName"),
      logoColor: optionalText(fd, "logoColor"),
      verified: fd.get("verified") === "on",
      rating: optionalNumber(fd, "rating"),
      description: clearableText(fd, "companyDescription"),
      foundedYear: clearableNumber(fd, "foundedYear"),
      teamSize: clearableText(fd, "teamSize"),
      website: clearableText(fd, "website"),
    },
    categorySlug: text(fd, "categorySlug") || slugifyCategory(text(fd, "industry")),
    city: text(fd, "city"),
    workMode: text(fd, "workMode"),
    type: text(fd, "type"),
    fresher: fd.get("fresher") === "on",
    expMin: optionalNumber(fd, "expMin"),
    expMax: optionalNumber(fd, "expMax"),
    salaryMin: lpaToRupees(clearableNumber(fd, "salaryMinLpa")),
    salaryMax: lpaToRupees(clearableNumber(fd, "salaryMaxLpa")),
    stipendMin: clearableNumber(fd, "stipendMin"),
    stipendMax: clearableNumber(fd, "stipendMax"),
    ppoCtcMin: lpaToRupees(clearableNumber(fd, "ppoCtcMinLpa")),
    ppoCtcMax: lpaToRupees(clearableNumber(fd, "ppoCtcMaxLpa")),
    openings: clearableNumber(fd, "openings"),
    skills: text(fd, "skills")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    audience: "PUBLIC" as const,
    roundMode,
    lineupxAssessmentId: clearableText(fd, "lineupxAssessmentId"),
    applicationMode: optionalText(fd, "applicationMode"),
    externalUrl: clearableText(fd, "externalUrl"),
    deadline: clearableText(fd, "deadline"),
    status: optionalText(fd, "status"),

    fixedPayMin: lpaToRupees(clearableNumber(fd, "fixedPayMinLpa")),
    fixedPayMax: lpaToRupees(clearableNumber(fd, "fixedPayMaxLpa")),
    variablePay: clearableText(fd, "variablePay"),
    packageText: clearableText(fd, "packageText"),
    joiningTimeline: formatJoiningWorkingDays(text(fd, "joiningTimeline")),
    officeDaysPerWeek: clearableNumber(fd, "officeDaysPerWeek"),
    teamDescription: clearableText(fd, "teamDescription"),
    reportsTo: clearableText(fd, "reportsTo"),
    responsibilities: linesOf(fd, "responsibilities"),
    mustHaves: linesOf(fd, "mustHaves"),
    goodToHaves: linesOf(fd, "goodToHaves"),
    tools: linesOf(fd, "tools"),
    education: clearableText(fd, "education"),
    benefits: benefitsOf(fd),
    ...(fd.has("workDetails") ? { workDetails: clearableText(fd, "workDetails") } : {}),
    ...(fd.has("qualificationChecks")
      ? { qualificationChecks: linesOf(fd, "qualificationChecks") }
      : {}),
    ...(fd.has("hiringProcess") ? { hiringProcess: linesOf(fd, "hiringProcess") } : {}),
    ...(fd.has("roleDetails") ? { roleDetails: clearableText(fd, "roleDetails") } : {}),
    ...(fd.has("postedByName") ? { postedByName: clearableText(fd, "postedByName") } : {}),
    ...(fd.has("postedByRole") ? { postedByRole: clearableText(fd, "postedByRole") } : {}),
    ...(fd.has("replyTimeDays") ? { replyTimeDays: clearableNumber(fd, "replyTimeDays") } : {}),
    centreIds:
      roundMode === "ONLINE"
        ? []
        : fd.has("centresField")
          ? fd.getAll("centreIds").filter((v): v is string => typeof v === "string" && v !== "")
          : undefined,
  };
}

export function formDataToValues(fd: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  fd.forEach((value, key) => {
    if (typeof value === "string" && !key.startsWith("$ACTION")) values[key] = value;
  });
  values.centreIds = fd
    .getAll("centreIds")
    .filter((v) => typeof v === "string")
    .join(",");
  return values;
}

type JobFormSource = {
  title: string;
  summary: string;
  description: string | null;
  company: {
    name: string;
    logoColor: string;
    logoUrl: string | null;
    verified: boolean;
    rating: number | null;
    description: string | null;
    foundedYear: number | null;
    teamSize: string | null;
    stage?: string | null;
    website: string | null;
  };
  category: { slug: string; name?: string };
  city: string;
  workMode: string;
  type: string;
  fresher: boolean;
  expMin: number;
  expMax: number;
  salaryMin: number | null;
  salaryMax: number | null;
  stipendMin: number | null;
  stipendMax: number | null;
  ppoCtcMin: number | null;
  ppoCtcMax: number | null;
  openings: number | null;
  skills: string[];
  audience: string;
  roundMode?: string;
  lineupxAssessmentId?: string | null;
  applicationMode: string;
  externalUrl: string | null;
  deadline: Date | null;
  status: string;
  fixedPayMin: number | null;
  fixedPayMax: number | null;
  variablePay: string | null;
  packageText?: string | null;
  joiningTimeline: string | null;
  officeDaysPerWeek: number | null;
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
};

const str = (v: number | null | undefined) => (v == null ? "" : String(v));

export function jobToFormValues(job: JobFormSource): Record<string, string> {
  return {
    title: job.title,
    summary: job.summary,
    description: job.description ?? "",
    companyName: job.company.name,
    logoColor: job.company.logoColor,
    logoUrl: job.company.logoUrl ?? "",
    verified: job.company.verified ? "on" : "",
    rating: str(job.company.rating),
    categorySlug: job.category.slug,
    industry: job.category.name ?? "",
    city: job.city,
    workMode: job.workMode,
    type: job.type,
    fresher: job.fresher ? "on" : "",
    expMin: String(job.expMin),
    expMax: String(job.expMax),
    salaryMinLpa: job.salaryMin == null ? "" : String(job.salaryMin / LAKH),
    salaryMaxLpa: job.salaryMax == null ? "" : String(job.salaryMax / LAKH),
    stipendMin: str(job.stipendMin),
    stipendMax: str(job.stipendMax),
    ppoCtcMinLpa: job.ppoCtcMin == null ? "" : String(job.ppoCtcMin / LAKH),
    ppoCtcMaxLpa: job.ppoCtcMax == null ? "" : String(job.ppoCtcMax / LAKH),
    openings: str(job.openings),
    skills: job.skills.join(", "),
    audience: "PUBLIC",
    roundMode: job.roundMode ?? "BOTH",
    lineupxAssessmentId: job.lineupxAssessmentId ?? "",
    applicationMode: job.applicationMode,
    externalUrl: job.externalUrl ?? "",
    deadline: job.deadline ? job.deadline.toISOString().slice(0, 10) : "",
    status: job.status,
    companyDescription: job.company.description ?? "",
    foundedYear: str(job.company.foundedYear),
    teamSize: job.company.teamSize ?? "",
    website: job.company.website ?? "",
    fixedPayMinLpa: job.fixedPayMin == null ? "" : String(job.fixedPayMin / LAKH),
    fixedPayMaxLpa: job.fixedPayMax == null ? "" : String(job.fixedPayMax / LAKH),
    variablePay: job.variablePay ?? "",
    packageText: job.packageText ?? "",
    joiningTimeline: parseJoiningWorkingDays(job.joiningTimeline),
    joiningTimelineLegacy:
      job.joiningTimeline && !parseJoiningWorkingDays(job.joiningTimeline)
        ? job.joiningTimeline
        : "",
    officeDaysPerWeek: str(job.officeDaysPerWeek),
    teamDescription: job.teamDescription ?? "",
    reportsTo: job.reportsTo ?? "",
    responsibilities: job.responsibilities.join("\n"),
    mustHaves: job.mustHaves.join("\n"),
    goodToHaves: job.goodToHaves.join("\n"),
    tools: job.tools.join("\n"),
    education: job.education ?? "",
    benefits: parseBenefits(job.benefits)
      .map((b) => (b.detail ? `${b.title} | ${b.detail}` : b.title))
      .join("\n"),
    workDetails: job.workDetails ?? "",
    qualificationChecks: job.qualificationChecks.join("\n"),
    hiringProcess: job.hiringProcess.join("\n"),
    roleDetails: job.roleDetails ?? "",
    postedByName: job.postedByName ?? "",
    postedByRole: job.postedByRole ?? "",
    replyTimeDays: str(job.replyTimeDays),
  };
}
