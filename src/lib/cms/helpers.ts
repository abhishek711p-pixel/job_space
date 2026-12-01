import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsConfig, CmsLevelConfig } from "@/lib/cms/types";

export function sortedLevels(levels: readonly CmsLevelConfig[]): CmsLevelConfig[] {
  return [...levels].sort((a, b) => a.level - b.level);
}

export function findLevelConfig(
  levels: readonly CmsLevelConfig[],
  levelNum: number,
): CmsLevelConfig {
  const list = levels.length > 0 ? sortedLevels(levels) : DEFAULT_CMS_CONFIG.levels;
  const exact = list.find((l) => l.level === levelNum);
  if (exact) return exact;
  if (levelNum <= list[0]!.level) return list[0]!;
  return list[list.length - 1]!;
}

export function clampCmsLevel(
  levelNum: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): number {
  const list = levels.length > 0 ? sortedLevels(levels) : DEFAULT_CMS_CONFIG.levels;
  const max = list[list.length - 1]!.level;
  const min = list[0]!.level;
  return Math.min(max, Math.max(min, Math.round(levelNum)));
}

export function passMarkText(level: CmsLevelConfig): string {
  if (level.passMarkMode === "more_than" && level.minScore > 1) {
    return `more than ${level.minScore - 1}%`;
  }
  return `${level.minScore}%`;
}

export function passMarkShortText(level: CmsLevelConfig): string {
  return `Pass ${level.minScore}%`;
}

export function formatPassMark(
  levelNum: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): string {
  return passMarkText(findLevelConfig(levels, levelNum));
}

export function isCentreOnlyLevel(
  levelNum: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): boolean {
  return !findLevelConfig(levels, levelNum).online;
}

export function roundModesForCmsLevel(
  levelNum: number,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): ("ONLINE" | "CENTRE")[] {
  return isCentreOnlyLevel(levelNum, levels) ? ["CENTRE"] : ["ONLINE", "CENTRE"];
}

export function formatCmsTemplate(template: string, cms: CmsConfig): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, token: string) => {
    if (token === "reattemptDays") return String(cms.rules.reattemptDays);
    if (token === "validMonths") return String(cms.rules.passportValidMonths);
    if (token === "applicationsPerPassport") return String(cms.rules.applicationsPerPassport);
    if (token === "onlineMinutes") return String(cms.rules.onlineRound.minutes);
    if (token === "centreMinutes") return String(cms.rules.centreRound.minutes);
    if (token.startsWith("passMark")) {
      const n = Number(token.slice("passMark".length));
      if (Number.isInteger(n) && n >= 1) {
        return formatPassMark(n, cms.levels);
      }
    }
    return match;
  });
}

export function levelLimitsSummary(levels: readonly CmsLevelConfig[]): string {
  const list = sortedLevels(levels);
  const full = list
    .map((l) =>
      l.salaryMaxInr !== null
        ? `up to ₹${Number((l.salaryMaxInr / 100_000).toFixed(1).replace(/\.0$/, ""))} LPA is L${l.level}`
        : `above is L${l.level}`,
    )
    .join(", ");
  const intern = list
    .map((l) =>
      l.stipendMaxInr !== null
        ? `up to ₹${l.stipendMaxInr.toLocaleString("en-IN")} a month is L${l.level}`
        : `above is L${l.level}`,
    )
    .join(", ");
  return `Full time: ${full}. Internship: ${intern}. With a PPO, the higher level wins.`;
}
