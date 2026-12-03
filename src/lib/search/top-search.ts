/**
 * Input rules for the quick "top 5" job search behind the home page search box.
 * Pure functions, shared by the API route and its tests.
 */

export const TOP_SEARCH_LIMIT = 5;
export const TOP_SEARCH_MAX_LENGTH = 80;
const MAX_TOKENS = 6;

export type TopSearchInput = {
  /** Lowercase words joined by single spaces, e.g. "full stack". */
  query: string;
  /** The same words, each only a-z and 0-9, safe to put in a tsquery. */
  tokens: string[];
};

/**
 * Lowercases the text, keeps letters and digits, and splits it into words.
 * "Full-Stack  Dev!" becomes { query: "full stack dev", tokens: ["full", "stack", "dev"] }.
 * Returns null when nothing searchable is left.
 */
export function normalizeTopSearch(raw: string): TopSearchInput | null {
  const tokens = raw
    .slice(0, TOP_SEARCH_MAX_LENGTH)
    .toLowerCase()
    .normalize("NFKD")
    .match(/[a-z0-9]+/g)
    ?.slice(0, MAX_TOKENS);
  if (!tokens || tokens.length === 0) return null;
  return { query: tokens.join(" "), tokens };
}

/** Search vector weights: A title; B skills, tools, category; C company, must-haves; D the rest. */
export type FieldWeights = "A" | "AB" | "";

/**
 * Which parts of a job a query may match. Very short queries match too much
 * text by accident, so they only look at the most telling fields:
 * one character searches titles, two add skills, tools and category,
 * three or more search everything (company, description, city, job type and more).
 */
export function weightsForQuery(query: string): FieldWeights {
  if (query.length <= 1) return "A";
  if (query.length === 2) return "AB";
  return "";
}

/**
 * A prefix tsquery for one word, e.g. "da" -> "da:*", or "da:*AB" to match
 * only those weights. Tokens come from normalizeTopSearch, so they hold only a-z and 0-9.
 */
export function prefixTerm(token: string, weights: FieldWeights = ""): string {
  return `${token}:*${weights}`;
}
