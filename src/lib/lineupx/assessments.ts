/**
 * LineupX Assessments API client (v1.0, 23 Nov 2026): a test link per learner and slot,
 * and the learner's result. No framework imports, so it can be tested without a server.
 * The SSO key never leaves the server, and the test link is shown only to its learner.
 *
 * Known from the kit (README and curl examples):
 * - POST /Integration/Assessments/TestLink {email, assessment_id, slot_start, slot_end,
 *   return_url} -> data.test_url, data.valid_from, data.valid_until. return_url must be https.
 * - GET /Integration/Assessments/Result?email=&assessment_id= -> data.state, data.attempts
 *   (score, max_score, percentage, result, sections, start and submit times, violations).
 * - 401 wrong key or institute id, 404 LEARNER_NOT_FOUND, 400 bad request, 429 or 503 retry.
 *
 * The full API guide (field names inside an attempt) was not in the kit, so the reader
 * below accepts the likely spellings and never guesses a score: anything it can't read
 * is left for an admin to declare.
 */
import type { LineupxConfig } from "@/lib/lineupx/client";

/** A LineupX test id: 24 hex characters, from the admin address bar after /assessmentsV4/detail/. */
export const ASSESSMENT_ID = /^[a-f0-9]{24}$/i;

export type TestLinkAnswer =
  | { kind: "ok"; url: string; validFrom: Date | null; validUntil: Date | null }
  /** No LineupX account in PW IOI for this email (or its profile isn't complete). */
  | { kind: "no_account"; code: string; message: string }
  | { kind: "retry"; afterSeconds: number; message: string }
  | { kind: "auth"; message: string }
  | { kind: "bad"; code: string; message: string };

export type ResultState = "not_started" | "in_progress" | "evaluating" | "completed" | "unknown";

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

export type ResultAnswer =
  | { kind: "ok"; state: ResultState; attempts: Attempt[] }
  | { kind: "no_account"; code: string; message: string }
  | { kind: "retry"; afterSeconds: number; message: string }
  | { kind: "auth"; message: string }
  | { kind: "bad"; code: string; message: string };

// ── Reading values ───────────────────────────────────────

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => Boolean(v) && typeof v === "object" && !Array.isArray(v);

function first(o: Obj, keys: string[]): unknown {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function date(v: unknown): Date | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** 0 to 100, rounded to one decimal. From a percentage, or from score and max score. */
function percentOf(o: Obj): number | null {
  const pct = num(first(o, ["percentage", "percent", "score_percent", "scorePercent"]));
  if (pct !== null) return Math.round(Math.min(100, Math.max(0, pct)) * 10) / 10;
  const score = num(first(o, ["score", "marks", "obtained"]));
  const max = num(first(o, ["max_score", "maxScore", "max_marks", "total", "out_of"]));
  if (score === null || max === null || max <= 0) return null;
  return Math.round(Math.min(100, Math.max(0, (score / max) * 100)) * 10) / 10;
}

/** "Not started", "not_started", "IN-PROGRESS", "Being evaluated"... to one of five. */
export function readState(value: unknown): ResultState {
  const s = str(value)
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (!s) return "unknown";
  if (s.includes("notstarted") || s === "pending" || s === "notattempted") return "not_started";
  if (s.includes("progress") || s === "started" || s === "ongoing") return "in_progress";
  if (s.includes("evaluat") || s.includes("review")) return "evaluating";
  if (s.includes("complete") || s === "submitted" || s === "done" || s === "evaluated")
    return "completed";
  return "unknown";
}

function readSections(value: unknown): Section[] {
  // Either a list of {name, ...} or an object keyed by section name.
  const entries: [string, unknown][] = Array.isArray(value)
    ? value.filter(isObj).map((s) => [str(first(s, ["name", "section", "title", "label"])), s])
    : isObj(value)
      ? Object.entries(value)
      : [];
  return entries
    .filter(([name]) => name.trim() !== "")
    .map(([name, s]) => ({
      name: name.trim(),
      percent: isObj(s) ? percentOf(s) : num(s),
    }));
}

function readViolations(v: unknown): number | null {
  if (Array.isArray(v)) return v.length;
  if (isObj(v)) {
    const total = num(first(v, ["total", "count"]));
    if (total !== null) return total;
    return Object.values(v).reduce<number>((sum, x) => sum + (num(x) ?? 0), 0);
  }
  return num(v);
}

export function readAttempt(value: unknown): Attempt | null {
  if (!isObj(value)) return null;
  return {
    percent: percentOf(value),
    score: num(first(value, ["score", "marks", "obtained"])),
    maxScore: num(first(value, ["max_score", "maxScore", "max_marks", "total"])),
    result: str(first(value, ["result", "status", "outcome"])),
    sections: readSections(first(value, ["sections", "section_scores", "sectionScores"])),
    startedAt: date(first(value, ["started_at", "start_time", "startedAt", "start_at"])),
    submittedAt: date(
      first(value, ["submitted_at", "submit_time", "submittedAt", "end_time", "completed_at"]),
    ),
    violations: readViolations(
      first(value, ["violations", "proctoring_violations", "violation_count", "violationCount"]),
    ),
  };
}

export function readResultBody(body: unknown): { state: ResultState; attempts: Attempt[] } {
  const data = isObj(body) && isObj(body.data) ? body.data : isObj(body) ? body : {};
  const attempts = Array.isArray(data.attempts)
    ? data.attempts.map(readAttempt).filter((a): a is Attempt => a !== null)
    : [];
  return { state: readState(first(data, ["state", "status"])), attempts };
}

// ── Choosing the attempt and the scores ──────────────────

/**
 * The attempt taken in this slot: started between the link opening and the slot's end
 * (plus a little grace for clocks). Attempts without a start time are never used,
 * because a learner can retake a round and an older attempt must not count.
 */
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
  // More than one in the slot: the latest submitted one.
  inSlot.sort((a, b) => (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0));
  return inSlot[0] ?? null;
}

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/**
 * The four area scores, in the order of `labels`, from the attempt's sections when they
 * are named like our areas. Otherwise every area gets the overall percentage, so the
 * overall score (their average) is exactly LineupX's percentage. Null without a percentage.
 */
export function areaScoresFrom(attempt: Attempt, labels: readonly string[]): number[] | null {
  const byName = new Map(attempt.sections.map((s) => [key(s.name), s.percent]));
  const fromSections = labels.map((l) => byName.get(key(l)) ?? null);
  if (fromSections.every((v): v is number => v !== null)) {
    return fromSections.map((v) => Math.round(v));
  }
  if (attempt.percent === null) return null;
  return labels.map(() => Math.round(attempt.percent!));
}

// ── Calls ────────────────────────────────────────────────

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

/** IST with the offset, as LineupX's examples use: 2026-12-01T10:00:00+05:30. */
export function istIso(d: Date): string {
  const ist = new Date(d.getTime() + 330 * 60_000);
  return `${ist.toISOString().slice(0, 19)}+05:30`;
}

async function errorAnswer(
  res: Response,
): Promise<Exclude<TestLinkAnswer, { kind: "ok" }> & Exclude<ResultAnswer, { kind: "ok" }>> {
  const r = await refusal(res);
  if (res.status === 401 || res.status === 403) return { kind: "auth", message: r.message };
  // 404 is also what a wrong test id gets: only a learner miss means "no account".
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
    /** https only; LineupX refuses http. */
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
    return { kind: "bad", code: "NO_TEST_URL", message: "LineupX sent no test link" };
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
