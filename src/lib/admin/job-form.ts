/**
 * Converts the admin job form to the shape createJobSchema / updateJobSchema expect,
 * and a stored job back to form values. Pure, so it is unit tested.
 *
 * The form takes salary in LPA (8.5) because that is how recruiters think;
 * the database stores annual INR (850000).
 */

const LAKH = 100_000;

function text(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Blank becomes null so an edit can clear the field. */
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

function lpaToRupees(v: number | null): number | null {
  return v === null || Number.isNaN(v) ? v : Math.round(v * LAKH);
}

export function formDataToJobInput(fd: FormData) {
  return {
    title: text(fd, "title"),
    summary: text(fd, "summary"),
    description: clearableText(fd, "description"),
    company: {
      name: text(fd, "companyName"),
      logoColor: optionalText(fd, "logoColor"),
      verified: fd.get("verified") === "on",
      rating: optionalNumber(fd, "rating"),
    },
    categorySlug: text(fd, "categorySlug"),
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
    level: optionalNumber(fd, "level"),
    openings: clearableNumber(fd, "openings"),
    skills: text(fd, "skills")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    audience: optionalText(fd, "audience"),
    applicationMode: optionalText(fd, "applicationMode"),
    externalUrl: clearableText(fd, "externalUrl"),
    deadline: clearableText(fd, "deadline"),
    status: optionalText(fd, "status"),
  };
}

/** Raw string values, sent back to the form after a validation error so nothing is lost. */
export function formDataToValues(fd: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  fd.forEach((value, key) => {
    if (typeof value === "string" && !key.startsWith("$ACTION")) values[key] = value;
  });
  return values;
}

export type JobFormSource = {
  title: string;
  summary: string;
  description: string | null;
  company: { name: string; logoColor: string; verified: boolean; rating: number | null };
  category: { slug: string };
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
  level: number;
  openings: number | null;
  skills: string[];
  audience: string;
  applicationMode: string;
  externalUrl: string | null;
  deadline: Date | null;
  status: string;
};

const str = (v: number | null | undefined) => (v == null ? "" : String(v));

export function jobToFormValues(job: JobFormSource): Record<string, string> {
  return {
    title: job.title,
    summary: job.summary,
    description: job.description ?? "",
    companyName: job.company.name,
    logoColor: job.company.logoColor,
    verified: job.company.verified ? "on" : "",
    rating: str(job.company.rating),
    categorySlug: job.category.slug,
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
    level: String(job.level),
    openings: str(job.openings),
    skills: job.skills.join(", "),
    audience: job.audience,
    applicationMode: job.applicationMode,
    externalUrl: job.externalUrl ?? "",
    deadline: job.deadline ? job.deadline.toISOString().slice(0, 10) : "",
    status: job.status,
  };
}
