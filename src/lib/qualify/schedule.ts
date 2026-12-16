import type { CmsRulesConfig } from "@/lib/cms/types";
import { isSunday, istDayKey, istInstant } from "@/lib/qualify/rules";

export const ONLINE_SCOPE = "online";

export function validScheduleDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = istInstant(value, "12:00");
  return Number.isFinite(date.getTime()) && istDayKey(date) === value;
}

export function scheduleTimes(
  daily: readonly string[],
  extra: readonly string[],
  centreClosed: boolean,
): string[] {
  return [...new Set([...(centreClosed ? [] : daily), ...extra])].sort();
}

export function timesForSchedule(
  rows: { day: string; times: string[] }[],
  scope: string,
  day: string,
  rules: CmsRulesConfig,
) {
  const isOnline = scope === ONLINE_SCOPE;
  const daily =
    rows.find((row) => row.day === "")?.times ??
    (isOnline ? rules.onlineRound.slots : rules.centreRound.slots);
  const extra = rows.find((row) => row.day === day)?.times ?? [];
  return scheduleTimes(daily, extra, !isOnline && isSunday(day));
}
