import type { Confidence, ParsedResume } from "@/lib/resume/parse";

/** Fields the review form asks the person to look at when the parser was not sure. */
export const CHECK_FIELDS = ["name", "linkedin", "github", "portfolio"] as const;
export type CheckField = (typeof CHECK_FIELDS)[number];

const DRAFT_KEY = {
  name: "name",
  linkedin: "linkedinUrl",
  github: "githubUrl",
  portfolio: "portfolioUrl",
} as const;

const PARSED_VALUE: Record<CheckField, (p: ParsedResume) => string> = {
  name: (p) => p.name,
  linkedin: (p) => p.linkedin,
  github: (p) => p.github,
  portfolio: (p) => p.portfolio,
};

/**
 * Parsed values that ended up in the profile but were not a confident read.
 * A field the person had already filled, or that the parser left empty, is not listed.
 */
export function fieldsToCheck(
  parsed: ParsedResume,
  saved: Record<(typeof DRAFT_KEY)[CheckField], string>,
): CheckField[] {
  const fields: CheckField[] = CHECK_FIELDS.filter((field) => {
    const value = PARSED_VALUE[field](parsed);
    return value !== "" && parsed.confidence[field] !== "high" && saved[DRAFT_KEY[field]] === value;
  });
  return fields;
}

/**
 * A resume read by OCR can have a letter wrong anywhere ("iitb" read as "iito"), so the
 * name and links are shown for checking.
 */
export function fromScan(parsed: ParsedResume): ParsedResume {
  const unsure = (v: string): Confidence => (v ? "medium" : "none");
  return {
    ...parsed,
    confidence: {
      ...parsed.confidence,
      name: unsure(parsed.name),
      linkedin: unsure(parsed.linkedin),
      github: unsure(parsed.github),
      portfolio: unsure(parsed.portfolio),
    },
  };
}

/** Reads `?check=name,github` back into a clean list, ignoring anything else. */
export function readCheckParam(raw: string | string[] | undefined): CheckField[] {
  const text = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const wanted = new Set(text.split(","));
  return CHECK_FIELDS.filter((f) => wanted.has(f));
}
