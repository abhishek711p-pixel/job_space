import type { LevelValue } from "@/lib/constants";
import type { CmsLevelConfig } from "@/lib/cms/types";

export type PassportView = {
  hunterId: string;
  name: string;
  track: string;
  /** Where the learner is right now, as they chose at sign-up: Student, Working, Between jobs. */
  stage: string | null;
  level: LevelValue;
  score: number;
  round: "online" | "centre";
  areas: { label: string; score: number }[];
  skills: string[];
  /** Domain and subtopic skills covered in the qualification assessment (shown in the Assessed row). */
  assessedSkills?: string[];
  applicationsLeft: number;
  applicationsTotal: number;
  validTo: string;
  verified: boolean;
  /** The photo the learner uploaded. Null shows the initials of their name. */
  photoUrl?: string | null;
};

/** Where each level's pass mark sits on the score track: Level 1 and 2 at 40, Level 3 above 60. */
export const PASS_MARKS = [
  { at: 40, label: "40", levels: "L1 L2" },
  { at: 61, label: "60+", levels: "L3" },
] as const;

export type ScoreTrackMark = { at: number; label: string; levels: string };

/** Build grouped score track tick marks dynamically from CMS levels. */
export function passMarksFromLevels(levels: readonly CmsLevelConfig[]): ScoreTrackMark[] {
  const byScore = new Map<number, CmsLevelConfig[]>();
  for (const l of [...levels].sort((a, b) => a.level - b.level)) {
    const group = byScore.get(l.minScore) ?? [];
    group.push(l);
    byScore.set(l.minScore, group);
  }
  return [...byScore.entries()]
    .sort(([a], [b]) => a - b)
    .map(([score, group]) => {
      const hasMoreThan = group.some((g) => g.passMarkMode === "more_than" && score > 1);
      return {
        at: score,
        label: hasMoreThan ? `${score - 1}+` : `${score}`,
        levels: group.map((g) => `L${g.level}`).join(" "),
      };
    });
}

/** Skills shown on the card face. The rest open in a popup. */
export const CARD_SKILLS = 4;
/** Areas on the card; the rest, which depend on the job, open from "+N more". */
export const CARD_AREAS = 4;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function samplePattern(seed: string, size = 21): boolean[][] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const next = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) / 4294967296;
  };
  const finder = (r: number, c: number) => {
    const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
    const ring = (r0: number, c0: number) => {
      const y = r - r0;
      const x = c - c0;
      return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4);
    };
    if (inBox(0, 0)) return ring(0, 0);
    if (inBox(0, size - 7)) return ring(0, size - 7);
    if (inBox(size - 7, 0)) return ring(size - 7, 0);
    return null;
  };
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const f = finder(r, c);
      if (f !== null) return f;
      const nearFinder =
        (r <= 7 && c <= 7) || (r <= 7 && c >= size - 8) || (r >= size - 8 && c <= 7);
      return nearFinder ? false : next() > 0.52;
    }),
  );
}
