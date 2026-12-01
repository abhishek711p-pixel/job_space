import type { LevelValue } from "@/lib/constants";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { clampCmsLevel } from "@/lib/cms/helpers";
import type { CmsLevelConfig } from "@/lib/cms/types";

type Eligibility =
  | { eligible: true; need: LevelValue; have: LevelValue }
  | { eligible: false; need: LevelValue; have: LevelValue };

export function clampLevel(
  level: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): LevelValue {
  return clampCmsLevel(level, levels);
}

export function jobEligibility(
  jobLevel: number,
  passportLevel: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): Eligibility {
  const need = clampLevel(jobLevel, levels);
  const have = clampLevel(passportLevel, levels);
  return { eligible: have >= need, need, have };
}
