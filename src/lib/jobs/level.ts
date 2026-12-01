import type { LevelValue } from "@/lib/constants";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { sortedLevels } from "@/lib/cms/helpers";
import type { CmsLevelConfig } from "@/lib/cms/types";

export type JobPay = {
  type: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  stipendMin?: number | null;
  stipendMax?: number | null;
  ppoCtcMin?: number | null;
  ppoCtcMax?: number | null;
};

type JobLevelResult = { level: LevelValue; reason: string };

function top(min?: number | null, max?: number | null): number | null {
  return max ?? min ?? null;
}

function levelForSalary(amount: number, list: readonly CmsLevelConfig[]): LevelValue {
  for (const cfg of list) {
    if (cfg.salaryMaxInr === null || amount <= cfg.salaryMaxInr) return cfg.level;
  }
  return list[list.length - 1]?.level ?? 1;
}

function levelForStipend(amount: number, list: readonly CmsLevelConfig[]): LevelValue {
  for (const cfg of list) {
    if (cfg.stipendMaxInr === null || amount <= cfg.stipendMaxInr) return cfg.level;
  }
  return list[list.length - 1]?.level ?? 1;
}

function lpa(inr: number): string {
  const v = inr / 100_000;
  return `₹${Number.isInteger(v) ? v : v.toFixed(1).replace(/\.0$/, "")} LPA`;
}

function rupees(inr: number): string {
  return `₹${inr.toLocaleString("en-IN")}`;
}

export function jobLevel(
  pay: JobPay,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): JobLevelResult {
  const list = sortedLevels(levels.length > 0 ? levels : DEFAULT_CMS_CONFIG.levels);
  const firstLevel = list[0]?.level ?? 1;

  // Pay is optional on job listings. When no applicable salary/stipend (or PPO
  // for internships) is given, default to the base level so the job works cleanly.
  if (pay.type === "INTERNSHIP") {
    const stipend = top(pay.stipendMin, pay.stipendMax);
    const ppo = top(pay.ppoCtcMin, pay.ppoCtcMax);
    if (stipend === null) {
      if (ppo !== null) {
        return { level: levelForSalary(ppo, list), reason: `PPO up to ${lpa(ppo)}` };
      }
      return { level: firstLevel, reason: `no pay specified (defaults to Level ${firstLevel})` };
    }
    const fromStipend = levelForStipend(stipend, list);
    const stipendReason = `stipend up to ${rupees(stipend)} a month`;
    if (ppo === null) return { level: fromStipend, reason: stipendReason };
    const fromPpo = levelForSalary(ppo, list);
    return fromPpo > fromStipend
      ? { level: fromPpo, reason: `PPO up to ${lpa(ppo)}` }
      : { level: fromStipend, reason: `${stipendReason} (PPO up to ${lpa(ppo)})` };
  }

  const salary = top(pay.salaryMin, pay.salaryMax);
  if (salary === null) {
    return { level: firstLevel, reason: `no pay specified (defaults to Level ${firstLevel})` };
  }
  return { level: levelForSalary(salary, list), reason: `salary up to ${lpa(salary)}` };
}
