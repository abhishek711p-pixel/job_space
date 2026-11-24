import { totalScore, type StudentResult } from "@/lib/lineupx/client";

export type StoredCodingResult = {
  status: StudentResult["status"] | "email_unverified" | "no_email";
  profiles: StudentResult["profiles"];
  errors: StudentResult["errors"];
  message: string;
  tries: number;
  at: string;
};

export const MAX_TRIES = 6;

type NextStep = {
  result: StoredCodingResult;
  score: number | null;
  queued: boolean;
  nextTryAt: Date | null;
};

export function nextStep(r: StudentResult, previousTries: number, now: Date): NextStep {
  const base = {
    status: r.status,
    profiles: r.profiles,
    errors: r.errors,
    message: r.message,
    at: now.toISOString(),
  };
  const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000);

  if (r.status === "synced" || r.status === "unchanged") {
    const waiting = Object.values(r.profiles).some((p) => p?.status === "unavailable");
    const tries = waiting ? previousTries + 1 : 0;
    const again = waiting && tries < MAX_TRIES;
    return {
      result: { ...base, tries },
      score: totalScore(r.profiles),
      queued: again,
      nextTryAt: again ? later(30) : null,
    };
  }
  if (r.status === "deferred" || r.status === "error") {
    const tries = previousTries + 1;
    const again = tries < MAX_TRIES;
    return {
      result: { ...base, tries },
      score: null,
      queued: again,
      nextTryAt: again ? later(tries) : null,
    };
  }
  return { result: { ...base, tries: 0 }, score: null, queued: false, nextTryAt: null };
}

export function readStoredResult(value: unknown): StoredCodingResult | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Partial<StoredCodingResult>;
  if (typeof r.status !== "string") return null;
  return {
    status: r.status,
    profiles: r.profiles && typeof r.profiles === "object" ? r.profiles : {},
    errors: r.errors && typeof r.errors === "object" ? r.errors : {},
    message: typeof r.message === "string" ? r.message : "",
    tries: typeof r.tries === "number" ? r.tries : 0,
    at: typeof r.at === "string" ? r.at : "",
  };
}
