import type { Metadata } from "next";
import { jobTypeLabel, workModeLabel } from "@/lib/format";
import type { JobDetailSource } from "./detail-view";
import { filtersQuery, pickFilters } from "./list-params";

export const testingHost = "jobspace-amber.vercel.app";
const deployment = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = deployment ? "https://" + deployment : process.env.APP_URL;
export const siteOrigin = new URL(siteUrl || "http://localhost:3000").origin;
export const isTesting = new URL(siteOrigin).hostname === testingHost || process.env.VERCEL_ENV === "preview";

const landingPages: Record<string, string> = {
  "category=tech": "Tech jobs",
  "category=sales-ops": "Sales and operations jobs",
  "experience=fresher": "Fresher jobs",
  "type=INTERNSHIP": "Internships",
  "workMode=REMOTE": "Remote jobs",
};

export function listingMetadata(params: Record<string, string | string[] | undefined>): Metadata {
  const query = filtersQuery(pickFilters(params));
  const landing = Object.keys(params).length === 1 && Object.values(params).every(value => typeof value === "string")
    ? landingPages[query] : undefined;
  const title = landing ?? "Jobs and internships";
  return {
    title: title + " | Job Space by PW Skills",
    description: "Browse " + title.toLowerCase() + " on Job Space. Compare employers, experience requirements, work modes and qualification rounds before applying.",
    alternates: { canonical: landing ? "/jobs?" + query : "/jobs" },
    ...(query && !landing ? { robots: { index: false, follow: true } } : {}),
  };
}

export function jobSnippet(job: JobDetailSource) {
  const location = job.workMode === "REMOTE" ? "Remote" : job.city;
  const text = `${job.title} at ${job.company.name} · ${location}. ${job.summary}`;
  const snippet = job.summary.length >= 40
    ? text
    : `${text} ${jobTypeLabel(job.type)} role. Check experience requirements, pay and qualification options.`;
  return snippet.length <= 160 ? snippet : snippet.slice(0, 157).trimEnd() + "…";
}

export function roleOverview(job: JobDetailSource) {
  const role = job.description?.trim() || job.summary;
  if (role.length >= 60) return role;
  const location = job.workMode === "REMOTE" ? "remote" : `${workModeLabel(job.workMode).toLowerCase()} in ${job.city}`;
  const experience = job.fresher
    ? "Freshers can apply."
    : job.expMax === 0
      ? "The listing specifies zero years of experience."
      : `Experience requested: ${job.expMin === job.expMax ? job.expMin : job.expMin + "–" + job.expMax} years.`;
  return [
    `${job.company.name} is hiring for a ${jobTypeLabel(job.type).toLowerCase()} ${job.title} role. The work is ${location}. ${experience}`,
    role,
  ].join("\n\n");
}
