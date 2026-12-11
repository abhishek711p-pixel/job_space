import type { LineupxConfig } from "@/lib/lineupx/client";

type TestLinkAnswer =
  | { kind: "ok"; url: string; validFrom: Date | null; validUntil: Date | null }
  | { kind: "no_account"; code: string; message: string }
  | { kind: "retry"; afterSeconds: number; message: string }
  | { kind: "auth"; message: string }
  | { kind: "bad"; code: string; message: string };

type ResultState = "not_started" | "in_progress" | "evaluating" | "completed" | "unknown";

export type Section = { name: string; percent: number | null };

export type Attempt = {
  percent: number | null;
  score: number | null;
  maxScore: number | null;
  result: string;
  sections: Section[];
  startedAt: Date | null;
  submittedAt: Date | null;
  violations: number | null;
};

type ResultAnswer =
  | { kind: "ok"; state: ResultState; attempts: Attempt[] }
  | { kind: "no_account"; code: string; message: string }
  | { kind: "retry"; afterSeconds: number; message: string }
  | { kind: "auth"; message: string }
  | { kind: "bad"; code: string; message: string };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function date(v: unknown): Date | null {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function percentOf(o: Obj): number | null {
  const pct = num(o.percentage);
  if (pct !== null) return Math.min(100, Math.max(0, pct));
  const score = num(o.score);
  const max = num(o.max_score);
  return score !== null && max ? Math.min(100, Math.max(0, (score / max) * 100)) : null;
}

// "not started", "in progress", "being evaluated", "completed" (LineupX, 23 Nov 2026).
export function readState(value: unknown): ResultState {
  const s = str(value)
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (s === "notstarted") return "not_started";
  if (s === "inprogress") return "in_progress";
  if (s === "beingevaluated" || s === "evaluating") return "evaluating";
  if (s === "completed") return "completed";
  return "unknown";
}

function readAttempt(o: Obj): Attempt {
  return {
    percent: percentOf(o),
    score: num(o.score),
    maxScore: num(o.max_score),
    result: str(o.result),
    sections: (Array.isArray(o.sections) ? o.sections : [])
      .filter(isObj)
      .map((x) => ({ name: str(x.name).trim(), percent: percentOf(x) }))
      .filter((x) => x.name !== ""),
    startedAt: date(o.started_at),
    submittedAt: date(o.submitted_at),
    violations: num(o.violations),
  };
}

export function readResultBody(body: unknown): { state: ResultState; attempts: Attempt[] } {
  const data = isObj(body) && isObj(body.data) ? body.data : {};
  return {
    state: readState(data.state),
    attempts: (Array.isArray(data.attempts) ? data.attempts : []).filter(isObj).map(readAttempt),
  };
}

// Only an attempt started in this slot counts; learners can retake, and older attempts must not.
export function attemptInWindow(
  attempts: Attempt[],
  opensAt: Date,
  endsAt: Date,
  graceMs = 10 * 60_000,
): Attempt | null {
  const from = opensAt.getTime() - graceMs;
  const to = endsAt.getTime() + graceMs;
  const inSlot = attempts.filter(
    (a) => a.startedAt && a.startedAt.getTime() >= from && a.startedAt.getTime() <= to,
  );
  inSlot.sort((a, b) => (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0));
  return inSlot[0] ?? null;
}

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

export type SectionScores = {
  /** Each section of the test the learner took, by its own name, with its own score. */
  areas: { label: string; score: number }[];
  /** The test's overall percentage. */
  overall: number;
};

const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

/**
 * The scores to put on the passport: every section of the test as LineupX names it (SQL,
 * React, DSA...) with that section's own percentage, and the overall percentage. Sections
 * without a percentage are left out. Null when the test gives no percentage at all.
 */
export function sectionScoresFrom(attempt: Attempt): SectionScores | null {
  const seen = new Set<string>();
  const areas: SectionScores["areas"] = [];
  for (const s of attempt.sections) {
    if (s.percent === null) continue;
    const label = s.name.replace(/\s+/g, " ").trim().slice(0, 40);
    const k = key(label) || label.toLowerCase();
    if (!label || seen.has(k)) continue;
    seen.add(k);
    areas.push({ label, score: clamp(s.percent) });
  }
  const overall =
    attempt.percent !== null
      ? clamp(attempt.percent)
      : areas.length > 0
        ? clamp(areas.reduce((sum, a) => sum + a.score, 0) / areas.length)
        : null;
  if (overall === null) return null;
  return { areas, overall };
}

function headers(cfg: LineupxConfig): Record<string, string> {
  return {
    "X-LineupX-SSO-Key": cfg.key,
    "X-LineupX-Agency-Id": cfg.agencyId,
    Accept: "application/json",
  };
}

function retryAfter(res: Response, fallback: number): number {
  const n = Number(res.headers.get("Retry-After"));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 3600) : fallback;
}

async function refusal(res: Response): Promise<{ code: string; message: string }> {
  try {
    const body = (await res.json()) as Obj;
    return {
      code: str(body.code) || `HTTP_${res.status}`,
      message: str(body.message) || `HTTP ${res.status}`,
    };
  } catch {
    return { code: `HTTP_${res.status}`, message: `HTTP ${res.status}` };
  }
}

const base = (cfg: LineupxConfig) => cfg.baseUrl.replace(/\/$/, "");

export function istIso(d: Date): string {
  const ist = new Date(d.getTime() + 330 * 60_000);
  return `${ist.toISOString().slice(0, 19)}+05:30`;
}

async function errorAnswer(
  res: Response,
): Promise<Exclude<TestLinkAnswer, { kind: "ok" }> & Exclude<ResultAnswer, { kind: "ok" }>> {
  const r = await refusal(res);
  if (res.status === 401 || res.status === 403) return { kind: "auth", message: r.message };
  if (res.status === 404 && /LEARNER|PROFILE|CANDIDATE|USER/i.test(r.code)) {
    return { kind: "no_account", ...r };
  }
  if (res.status === 429 || res.status >= 500) {
    return { kind: "retry", afterSeconds: retryAfter(res, 30), message: r.message };
  }
  return { kind: "bad", ...r };
}

export async function requestTestLink(
  cfg: LineupxConfig,
  input: {
    email: string;
    assessmentId: string;
    slotStart: Date;
    slotEnd: Date;
    returnUrl?: string;
  },
): Promise<TestLinkAnswer> {
  const body: Obj = {
    email: input.email,
    assessment_id: input.assessmentId,
    slot_start: istIso(input.slotStart),
    slot_end: istIso(input.slotEnd),
  };
  if (input.returnUrl?.startsWith("https://")) body.return_url = input.returnUrl;
  let res: Response;
  try {
    res = await fetch(`${base(cfg)}/Integration/Assessments/TestLink`, {
      method: "POST",
      headers: { ...headers(cfg), "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(cfg.timeoutMs ?? 15_000),
      cache: "no-store",
    });
  } catch (err) {
    return { kind: "retry", afterSeconds: 10, message: `Network: ${(err as Error).message}` };
  }
  if (res.status !== 200 && res.status !== 201) return errorAnswer(res);
  const json = (await res.json().catch(() => null)) as Obj | null;
  const data = json && isObj(json.data) ? json.data : {};
  const url = str(data.test_url);
  if (!url.startsWith("https://")) {
    return { kind: "bad", code: "NO_TEST_URL", message: "No test link returned" };
  }
  return {
    kind: "ok",
    url,
    validFrom: date(data.valid_from),
    validUntil: date(data.valid_until),
  };
}

export async function fetchResult(
  cfg: LineupxConfig,
  email: string,
  assessmentId: string,
): Promise<ResultAnswer> {
  const qs = new URLSearchParams({ email, assessment_id: assessmentId });
  let res: Response;
  try {
    res = await fetch(`${base(cfg)}/Integration/Assessments/Result?${qs}`, {
      headers: headers(cfg),
      signal: AbortSignal.timeout(cfg.timeoutMs ?? 15_000),
      cache: "no-store",
    });
  } catch (err) {
    return { kind: "retry", afterSeconds: 30, message: `Network: ${(err as Error).message}` };
  }
  if (res.status !== 200) return errorAnswer(res);
  return { kind: "ok", ...readResultBody(await res.json().catch(() => null)) };
}
