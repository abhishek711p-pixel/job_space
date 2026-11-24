import type { LevelValue } from "@/lib/constants";

type Eligibility =
  | { eligible: true; need: LevelValue; have: LevelValue }
  | { eligible: false; need: LevelValue; have: LevelValue };

export function clampLevel(level: number): LevelValue {
  return Math.min(3, Math.max(1, Math.round(level))) as LevelValue;
}

export function jobEligibility(jobLevel: number, passportLevel: number): Eligibility {
  const need = clampLevel(jobLevel);
  const have = clampLevel(passportLevel);
  return { eligible: have >= need, need, have };
}
