import { JOB_TYPE_LABELS, WORK_MODE_LABELS } from "@/lib/constants";
import type { JobTypeValue, WorkModeValue } from "@/lib/constants";

const LAKH = 100_000;

function clean(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

/** Annual INR to "₹8–10 LPA". */
export function formatLpa(min?: number | null, max?: number | null): string | null {
  if (min == null && max == null) return null;
  const lpa = (n: number) => clean(n / LAKH);
  if (min != null && max != null && min !== max) return `₹${lpa(min)}–${lpa(max)} LPA`;
  return `₹${lpa((min ?? max) as number)} LPA`;
}

/** Monthly INR to "₹20–25k". */
export function formatStipend(min?: number | null, max?: number | null): string | null {
  if (min == null && max == null) return null;
  const k = (n: number) => clean(n / 1000);
  // Unit once, like salaries: "₹20–25k", not "₹20k–25k".
  if (min != null && max != null && min !== max) return `₹${k(min)}–${k(max)}k`;
  return `₹${k((min ?? max) as number)}k`;
}

/** Monthly INR, switching to lakh at ₹1L: "₹33–42k", "₹83k–1.2L", "₹1.5–2L". */
export function formatMonthly(min?: number | null, max?: number | null): string | null {
  if (min == null && max == null) return null;
  const big = (n: number) => n >= LAKH;
  const one = (n: number) => (big(n) ? `${clean(n / LAKH)}L` : `${clean(n / 1000)}k`);
  if (min == null || max == null || min === max) return `₹${one((min ?? max) as number)}`;
  if (!big(min) && !big(max)) return formatStipend(min, max);
  if (big(min) && big(max)) return `₹${clean(min / LAKH)}–${clean(max / LAKH)}L`;
  return `₹${one(min)}–${one(max)}`;
}

export function postedLabel(days: number): string {
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

export function experienceLabel(fresher: boolean, min: number, max: number): string {
  if (fresher) return "Fresher";
  return min === max ? `${min} yrs` : `${min}–${max} yrs`;
}

export function workModeLabel(mode: WorkModeValue): string {
  return WORK_MODE_LABELS[mode];
}

export function jobTypeLabel(type: JobTypeValue): string {
  return JOB_TYPE_LABELS[type];
}
