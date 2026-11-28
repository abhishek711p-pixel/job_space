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
  skills: ["JS", "React", "TS", "Next.js", "SQL", "UI"],
  applicationsLeft: 3,
  applicationsTotal: 3,
  validTo: "15 Nov 2026",
  verified: true,
  stamps: [
    { level: 1, score: 58, date: "6 May 2026", round: "online" },
    { level: 2, score: 74, date: "20 Jun 2026", round: "online" },
    { level: 3, score: 84, date: "15 Aug 2026", round: "centre" },
  ],
};
