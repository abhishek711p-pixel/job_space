import type { PassportView } from "@/lib/passport/types";

export const SAMPLE_PASSPORT: PassportView = {
  hunterId: "HNT-FE-26-1048",
  name: "Aarav Shah",
  track: "Frontend engineering",
  level: 3,
  score: 84,
  round: "centre",
  areas: [
    { label: "JS & logic", score: 84 },
    { label: "UI eng.", score: 82 },
    { label: "JavaScript / Next.js", score: 83 },
    { label: "SQL (DBMS) / UI", score: 85 },
  ],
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
  applicationsLeft: 3,
  applicationsTotal: 3,
  validTo: "15 Nov 2026",
  verified: true,
};

/** Where "PW Job Passport" takes someone who is signed out: the passport section. */
export const GUEST_PASSPORT_HREF = "/recruiters#passport";
