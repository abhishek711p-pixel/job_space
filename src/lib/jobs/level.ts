import type { LevelValue } from "@/lib/constants";

const SALARY_LEVEL_LIMITS = { 1: 350_000, 2: 600_000 } as const;
const STIPEND_LEVEL_LIMITS = { 1: 10_000, 2: 20_000 } as const;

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

function levelFor(amount: number, limits: { 1: number; 2: number }): LevelValue {
  if (amount <= limits[1]) return 1;
  if (amount <= limits[2]) return 2;
  return 3;
}

function lpa(inr: number): string {
  const v = inr / 100_000;
  return `₹${Number.isInteger(v) ? v : v.toFixed(1).replace(/\.0$/, "")} LPA`;
}

function rupees(inr: number): string {
  return `₹${inr.toLocaleString("en-IN")}`;
}

export function jobLevel(pay: JobPay): JobLevelResult {
  // Pay is optional on job listings. When no applicable salary/stipend (or PPO
  // for internships) is given, default to Level 1 so the job still works end to
  // end across job cards, details, filters, and the qualification/apply flow.
  if (pay.type === "INTERNSHIP") {
    const stipend = top(pay.stipendMin, pay.stipendMax);
    const ppo = top(pay.ppoCtcMin, pay.ppoCtcMax);
    if (stipend === null) {
      if (ppo !== null) {
        return { level: levelFor(ppo, SALARY_LEVEL_LIMITS), reason: `PPO up to ${lpa(ppo)}` };
      }
      return { level: 1, reason: "no pay specified (defaults to Level 1)" };
    }
    const fromStipend = levelFor(stipend, STIPEND_LEVEL_LIMITS);
    const stipendReason = `stipend up to ${rupees(stipend)} a month`;
    if (ppo === null) return { level: fromStipend, reason: stipendReason };
    const fromPpo = levelFor(ppo, SALARY_LEVEL_LIMITS);
    return fromPpo > fromStipend
      ? { level: fromPpo, reason: `PPO up to ${lpa(ppo)}` }
      : { level: fromStipend, reason: `${stipendReason} (PPO up to ${lpa(ppo)})` };
  }
  const salary = top(pay.salaryMin, pay.salaryMax);
  if (salary === null) {
    return { level: 1, reason: "no pay specified (defaults to Level 1)" };
  }
  return { level: levelFor(salary, SALARY_LEVEL_LIMITS), reason: `salary up to ${lpa(salary)}` };
}
