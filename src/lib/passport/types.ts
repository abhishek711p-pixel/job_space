import type { LevelValue } from "@/lib/constants";

export type PassportView = {
  hunterId: string;
  name: string;
  track: string;
  level: LevelValue;
  score: number;
  round: "online" | "centre";
  areas: { label: string; score: number }[];
  skills: string[];
  applicationsLeft: number;
  applicationsTotal: number;
  validTo: string;
  verified: boolean;
  /** Uploaded photo or sign-in picture. Null shows initials. */
  photoUrl?: string | null;
  /** One stamp per level earned, newest pass for each level. */
  stamps?: LevelStamp[];
};

export type LevelStamp = {
  level: LevelValue;
  score: number;
  /** "12 Nov 2026" */
  date: string;
  round: "online" | "centre";
};

/** Where each level's pass mark sits on the score track: Level 1 and 2 at 40, Level 3 above 60. */
export const PASS_MARKS = [
  { at: 40, label: "40", levels: "L1 · L2" },
  { at: 61, label: "60+", levels: "L3" },
] as const;

/** Skills shown on the card face. The rest open in a popup. */
export const CARD_SKILLS = 4;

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
