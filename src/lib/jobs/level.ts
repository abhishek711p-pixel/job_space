/**
 * A job's level comes from its pay, never from a person picking it.
 *
 * - Full time, part time, contract: the top of the salary range (annual CTC).
 *   Up to ₹3.5 LPA is Level 1, up to ₹6 LPA is Level 2, above that Level 3.
 * - Internship: the top of the monthly stipend. Up to ₹10,000 is Level 1,
 *   up to ₹20,000 is Level 2, above that Level 3.
 * - Internship with a PPO (pre-placement offer): the PPO salary is judged like a
 *   full-time salary, and the higher of the two levels wins.
 *
 * Pure, so the job form shows the same level the server saves.
 */
import type { LevelValue } from "@/lib/constants";

/** Annual CTC in INR, inclusive upper limit for Level 1 and Level 2. */
export const SALARY_LEVEL_LIMITS = { 1: 350_000, 2: 600_000 } as const;
/** Monthly stipend in INR, inclusive upper limit for Level 1 and Level 2. */
export const STIPEND_LEVEL_LIMITS = { 1: 10_000, 2: 20_000 } as const;

export type JobPay = {
  type: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  stipendMin?: number | null;
  stipendMax?: number | null;
  ppoCtcMin?: number | null;
  ppoCtcMax?: number | null;
};

export type JobLevelResult = { level: LevelValue; reason: string } | null;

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

/** The level for this pay, with a one line reason. Null when the pay needed is missing. */
export function jobLevel(pay: JobPay): JobLevelResult {
  if (pay.type === "INTERNSHIP") {
    const stipend = top(pay.stipendMin, pay.stipendMax);
    if (stipend === null) return null;
    const fromStipend = levelFor(stipend, STIPEND_LEVEL_LIMITS);
    const ppo = top(pay.ppoCtcMin, pay.ppoCtcMax);
    const stipendReason = `stipend up to ${rupees(stipend)} a month`;
    if (ppo === null) return { level: fromStipend, reason: stipendReason };
    const fromPpo = levelFor(ppo, SALARY_LEVEL_LIMITS);
    return fromPpo > fromStipend
      ? { level: fromPpo, reason: `PPO up to ${lpa(ppo)}` }
      : { level: fromStipend, reason: `${stipendReason} (PPO up to ${lpa(ppo)})` };
  }
  const salary = top(pay.salaryMin, pay.salaryMax);
  if (salary === null) return null;
  return { level: levelFor(salary, SALARY_LEVEL_LIMITS), reason: `salary up to ${lpa(salary)}` };
}
