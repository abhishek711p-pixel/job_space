import type { LevelValue } from "@/lib/constants";

/** Everything a PW JOB Passport card shows. Real passports will be built from round results. */
export type PassportView = {
  hunterId: string;
  name: string;
  track: string;
  level: LevelValue;
  /** Overall score, 0 to 100. */
  score: number;
  round: "online" | "centre";
  areas: { label: string; score: number }[];
  skills: string[];
  applicationsLeft: number;
  applicationsTotal: number;
  /** Display date, for example "15 Nov 2026". */
  validTo: string;
  verified: boolean;
};

/** Level thresholds on the 0 to 100 score bar. */
export const LEVEL_MARKS = [40, 50, 70] as const;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/**
 * A deterministic grid that looks like a QR code, for the sample only.
 * It does not encode anything. Real passports will carry a real, scannable code.
 */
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
