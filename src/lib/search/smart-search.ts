/**
 * Smart job search.
 *
 * 1. Normalises the query ("React  Developer!" -> "react developer").
 * 2. Expands it with related role terms ("react" also finds "frontend", "full stack").
 * 3. Drops generic words ("developer", "engineer") so "react developer" is not
 *    forced to contain the word "developer".
 *
 * Ranking happens in Postgres (see lib/services/job-sql.ts). These are pure
 * functions, so they are unit tested without a database.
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

/** Upper bound on OR'ed phrases sent to Postgres, so one query can't explode. */
export const MAX_PHRASES = 24;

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

  const phrases = Array.from(new Set([query, ...related])).slice(0, MAX_PHRASES);
  return { query, phrases, tokens };
}

/**
 * Terms that describe a job, for finding similar jobs: its title (with related roles)
 * plus every skill. Any of them matching makes another job a candidate.
 */
export function expandForSimilarity(title: string, skills: string[]): ExpandedQuery {
  const fromTitle = expandQuery(title);
  const skillPhrases = skills.map(normalize).filter(Boolean);
  const phrases = Array.from(new Set([...(fromTitle?.phrases ?? []), ...skillPhrases])).slice(
    0,
    MAX_PHRASES,
  );
  return { query: fromTitle?.query ?? normalize(title), phrases, tokens: [] };
}
