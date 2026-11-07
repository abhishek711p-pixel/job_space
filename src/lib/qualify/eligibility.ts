/**
 * Can a passport holder apply to a job? A job asks for a minimum level (1 to 3).
 * Pure, unit tested.
 */
import type { LevelValue } from "@/lib/constants";

export type Eligibility =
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
