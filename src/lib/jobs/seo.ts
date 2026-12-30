import type { Metadata } from "next";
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

export function jobSnippet(job: { title: string; company: { name: string }; city: string; workMode: string; summary: string }) {
  const location = job.workMode === "REMOTE" ? "Remote" : job.city;
  const text = `${job.title} at ${job.company.name} · ${location}. ${job.summary}`;
  return text.length <= 160 ? text : text.slice(0, 157).trimEnd() + "…";
}
