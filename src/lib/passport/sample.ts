import type { PassportView } from "@/lib/passport/types";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsRulesConfig } from "@/lib/cms/types";
import { APPLICATIONS_PER_PASSPORT, PASSPORT_VALID_MONTHS } from "@/lib/qualify/rules";

/**
 * The four areas every example shows, in the same order everywhere: the sample
 * passport, How it works and the recruiter pages.
 */
export const EXAMPLE_AREAS = [
  { label: "JS & logic", score: 84 },
  { label: "UI engineering", score: 82 },
  { label: "JavaScript / Next.js", score: 83 },
  { label: "SQL (DBMS) / UI", score: 85 },
];

/**
 * Areas that come from the job, after the four. The sample is a Frontend
 * engineering job; a data or sales job would list its own here.
 */
export const EXAMPLE_JOB_AREAS = [
  { label: "React & state", score: 81 },
  { label: "Web performance", score: 79 },
];

export function buildSamplePassport(
  rules: CmsRulesConfig = DEFAULT_CMS_CONFIG.rules,
): PassportView {
  return {
    hunterId: "HNT-FE-26-1048",
    name: "Aarav Shah",
    track: "Frontend engineering",
    level: 3,
    score: 84,
    round: "centre",
    areas: [...EXAMPLE_AREAS, ...EXAMPLE_JOB_AREAS],
    skills: [
      "JS",
      "React",
      "SQL",
      "Next.js",
      "TypeScript",
      "Node.js",
      "HTML",
      "CSS",
      "Tailwind CSS",
      "Redux",
      "REST APIs",
      "MySQL",
      "Git",
      "Figma",
    ],
    applicationsLeft: rules.applicationsPerPassport,
    applicationsTotal: rules.applicationsPerPassport,
    validTo: `${rules.passportValidMonths} months`,
    verified: true,
  };
}

export const SAMPLE_PASSPORT: PassportView = buildSamplePassport({
  ...DEFAULT_CMS_CONFIG.rules,
  applicationsPerPassport: APPLICATIONS_PER_PASSPORT,
  passportValidMonths: PASSPORT_VALID_MONTHS,
});

/** Where "PW Job Passport" takes someone who is signed out: the passport section. */
export const GUEST_PASSPORT_HREF = "/recruiters#passport";
