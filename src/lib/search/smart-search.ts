/**
 * Smart job search.
 *
 * 1. Normalises the query ("React  Developer!" -> "react developer").
 * 2. Expands it with related role terms ("react" also finds "frontend", "full stack").
 * 3. Drops generic words ("developer", "engineer") so "react developer" is not
 *    forced to contain the word "developer".
 * 4. Scores each candidate so exact title matches rank above related ones.
 *
 * Pure functions only, so the whole thing is unit tested without a database.
 */

const GENERIC_WORDS = new Set([
  "a",
  "an",
  "and",
  "at",
  "for",
  "in",
  "of",
  "the",
  "job",
  "jobs",
  "role",
  "roles",
  "opening",
  "openings",
  "hiring",
  "developer",
  "developers",
  "engineer",
  "engineers",
  "executive",
  "associate",
]);

/** Each group is a set of terms recruiters and candidates use for the same kind of role. */
export const ROLE_GROUPS: readonly string[][] = [
  [
    "frontend",
    "front end",
    "react",
    "reactjs",
    "react developer",
    "ui developer",
    "javascript",
    "web developer",
    "full stack",
  ],
  ["full stack", "fullstack", "mern", "next.js", "nextjs", "web developer"],
  ["backend", "back end", "node", "node.js", "nodejs", "api", "server side"],
  ["mobile", "android", "ios", "react native", "flutter", "app developer"],
  ["data analyst", "business analyst", "analytics", "power bi", "sql", "data analysis"],
  ["product designer", "ui ux", "ui/ux", "ux", "ui designer", "ux designer", "figma"],
  ["qa", "tester", "testing", "quality assurance", "sdet", "selenium"],
  ["sales", "business development", "bde", "bda", "inside sales", "crm"],
  ["operations", "ops", "operations analyst", "store operations", "supply chain"],
  ["customer success", "customer support", "support executive", "zendesk"],
  ["intern", "internship", "trainee"],
];

export type ExpandedQuery = {
  /** The normalised query as typed. */
  query: string;
  /** Phrases a job may contain to match (query + related role terms). */
  phrases: string[];
  /** Meaningful words of the query; a job containing all of them also matches. */
  tokens: string[];
};

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9.+#/\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

function containsTerm(text: string, term: string): boolean {
  return new RegExp(`(^|\\s)${escapeRegExp(term)}(\\s|$)`).test(text);
}

export function expandQuery(raw: string): ExpandedQuery | null {
  const query = normalize(raw);
  if (!query) return null;

  const words = query.split(" ").filter((w) => w.length > 1);
  const meaningful = words.filter((w) => !GENERIC_WORDS.has(w));
  const tokens = meaningful.length > 0 ? meaningful : words;

  const related = ROLE_GROUPS.filter((group) =>
    group.some((term) => containsTerm(query, term)),
  ).flat();

  const phrases = Array.from(new Set([query, ...related]));
  return { query, phrases, tokens };
}

export type SearchableJob = {
  title: string;
  companyName: string;
  city: string;
  skills: string[];
};

/** Higher is better. 0 means the job only matched through a weak signal. */
export function scoreJob(job: SearchableJob, expanded: ExpandedQuery): number {
  const title = normalize(job.title);
  const company = normalize(job.companyName);
  const city = normalize(job.city);
  const skills = job.skills.map(normalize);

  let score = 0;

  if (title === expanded.query) score += 150;
  else if (title.includes(expanded.query)) score += 100;

  for (const phrase of expanded.phrases) {
    if (phrase === expanded.query) continue;
    if (title.includes(phrase)) score += 30;
    if (skills.some((s) => s.includes(phrase))) score += 12;
  }

  for (const token of expanded.tokens) {
    if (title.includes(token)) score += 10;
    if (skills.some((s) => s.includes(token))) score += 6;
    if (company.includes(token)) score += 5;
    if (city.includes(token)) score += 3;
  }

  return score;
}
