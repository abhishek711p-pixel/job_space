import type { PassportView } from "@/lib/passport/types";

/** The made up passport on /passport/sample. Clearly labelled as a sample on the page. */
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
    { label: "Access.", score: 83 },
    { label: "Comms", score: 85 },
  ],
  skills: ["JS", "React", "TS", "A11y"],
  applicationsLeft: 3,
  applicationsTotal: 3,
  validTo: "15 Nov 2026",
  verified: true,
};
