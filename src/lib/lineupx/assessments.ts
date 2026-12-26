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

export type AssessmentSummary = {
  assessmentId: string;
  name: string;
  type: string;
  difficulty: string;
  domains: string[];
  skills: string[];
  sections: string[];
  durationMinutes: number | null;
  ready: boolean;
  expired: boolean;
  expiresOn: Date | null;
  unlimitedAttempts: boolean;
  maxAttempts: number | null;
  createdAt: Date | null;
};

type ListAssessmentsAnswer =
  | { kind: "ok"; assessments: AssessmentSummary[]; hasMore: boolean }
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
    name?: string;
    assessmentId: string;
    slotStart: Date;
    slotEnd: Date;
    returnUrl?: string;
    createIfMissing?: boolean;
  },
): Promise<TestLinkAnswer> {
  const body: Obj = {
    email: input.email,
    assessment_id: input.assessmentId,
    slot_start: istIso(input.slotStart),
    slot_end: istIso(input.slotEnd),
  };
  if (input.name?.trim()) body.name = input.name.trim();
  if (input.createIfMissing) body.create_if_missing = true;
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

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

function strArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => str(x).trim()).filter((x) => x !== "");
}

function readAssessmentSummary(o: Obj): AssessmentSummary | null {
  const assessmentId = str(o.assessment_id).trim();
  if (!OBJECT_ID_RE.test(assessmentId)) return null;
  return {
    assessmentId,
    name: str(o.name).trim(),
    type: str(o.type).trim(),
    difficulty: str(o.difficulty).trim(),
    domains: strArray(o.domains),
    skills: strArray(o.skills),
    sections: strArray(o.sections),
    durationMinutes: num(o.duration_minutes),
    ready: o.ready === true,
    expired: o.expired === true,
    expiresOn: date(o.expires_on),
    unlimitedAttempts: o.unlimited_attempts === true,
    maxAttempts: num(o.max_attempts),
    createdAt: date(o.created_at),
  };
}

export function readAssessmentListBody(body: unknown): {
  assessments: AssessmentSummary[];
  hasMore: boolean;
} {
  const data = isObj(body) && isObj(body.data) ? body.data : {};
  const rawList = Array.isArray(data.assessments) ? data.assessments : [];
  const assessments = rawList
    .filter(isObj)
    .map(readAssessmentSummary)
    .filter((a): a is AssessmentSummary => a !== null);
  const pagination = isObj(data.pagination) ? data.pagination : {};
  return {
    assessments,
    hasMore: pagination.has_more === true,
  };
}

const CENTRE_NAME_RE = /\b(centre|center|offline|campus|in[- ]?person)\b/i;
const ONLINE_NAME_RE = /\bonline\b/i;

/**
 * Picks the best active, ready assessment for a round mode when explicit
 * LINEUPX_ONLINE_TEST_ID / LINEUPX_CENTRE_TEST_ID env overrides are not set.
 */
export function pickAssessmentIdForMode(
  assessments: AssessmentSummary[],
  mode: "ONLINE" | "CENTRE",
): string | null {
  const eligible = assessments.filter((a) => a.ready && !a.expired);
  if (eligible.length === 0) return null;

  if (mode === "CENTRE") {
    const centre = eligible.find((a) => CENTRE_NAME_RE.test(a.name));
    if (centre) return centre.assessmentId;
  } else {
    const online = eligible.find((a) => ONLINE_NAME_RE.test(a.name));
    if (online) return online.assessmentId;
    const nonCentre = eligible.find((a) => !CENTRE_NAME_RE.test(a.name));
    if (nonCentre) return nonCentre.assessmentId;
  }

  return eligible[0].assessmentId;
}

export type JobAssessmentHint = {
  assessmentId?: string | null;
  title?: string | null;
  category?: string | null;
  skills?: string[] | null;
};

const GENERIC_ASSESSMENT_LABELS = new Set([
  "domain based",
  "aptitude based",
  "soft skills",
  "coding based",
  "psychometric",
  "general",
]);

function normalizeDisplaySkill(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  // Capitalize purely lowercase domain/subtopic words (e.g. "Data analyst" -> "Data Analyst")
  // while preserving mixed-case acronyms like "Python & ML", "SQL", "Next.js", "UX Design".
  const hasInternalUpper = /[A-Z]/.test(cleaned.slice(1));
  if (hasInternalUpper) return cleaned;
  return cleaned.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

/**
 * Extracts verified domain and subtopic skills from a LineupX assessment for the
 * candidate's Passport, excluding generic LineupX category labels like "Domain Based".
 */
export function passportSkillsFromAssessment(
  assessment: Pick<AssessmentSummary, "domains" | "skills"> | null | undefined,
  max = 20,
): string[] {
  if (!assessment) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...(assessment.domains ?? []), ...(assessment.skills ?? [])]) {
    const cleaned = raw.replace(/\s+/g, " ").trim();
    if (!cleaned) continue;
    const lowered = cleaned.toLowerCase();
    if (GENERIC_ASSESSMENT_LABELS.has(lowered) || seen.has(lowered)) continue;
    seen.add(lowered);
    out.push(normalizeDisplaySkill(cleaned).slice(0, 40));
    if (out.length >= max) break;
  }
  return out;
}

const normToken = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .trim();

const splitTokens = (s: string) =>
  normToken(s)
    .split(/\s+/)
    .filter((w) => w.length >= 2);

/**
 * Matches a job's required skills, category, and role title against the institute's
 * LineupX assessment library (skills, sections, domains, and name). Falls back to
 * pickAssessmentIdForMode when no job-specific match scores above zero.
 */
export function pickAssessmentIdForJob(
  assessments: AssessmentSummary[],
  mode: "ONLINE" | "CENTRE",
  job?: JobAssessmentHint | null,
): string | null {
  const explicitId = job?.assessmentId?.trim();
  if (explicitId) return explicitId;

  const eligible = assessments.filter((a) => a.ready && !a.expired);
  if (eligible.length === 0) return null;

  const jobSkills = (job?.skills ?? []).map(normToken).filter(Boolean);
  const jobCategory = job?.category ? normToken(job.category) : "";
  const jobTitleTokens = job?.title ? splitTokens(job.title) : [];

  if (jobSkills.length === 0 && !jobCategory && jobTitleTokens.length === 0) {
    return pickAssessmentIdForMode(eligible, mode);
  }

  let bestId: string | null = null;
  let bestScore = 0;

  for (const a of eligible) {
    const metaItems = [...a.skills, ...a.sections, ...a.domains].map(normToken).filter(Boolean);
    const metaSet = new Set(metaItems);
    const haystack = normToken([a.name, ...a.domains, ...a.skills, ...a.sections].join(" "));
    const haystackTokens = new Set(splitTokens(haystack));

    let score = 0;
    for (const skill of jobSkills) {
      if (metaSet.has(skill)) {
        score += 4;
      } else if (haystack.includes(skill)) {
        score += 2;
      } else {
        for (const tok of splitTokens(skill)) {
          if (haystackTokens.has(tok)) score += 1;
        }
      }
    }
    if (jobCategory) {
      if (a.domains.some((d) => normToken(d) === jobCategory)) {
        score += 3;
      } else if (haystack.includes(jobCategory)) {
        score += 2;
      }
    }
    for (const tok of jobTitleTokens) {
      if (haystackTokens.has(tok)) score += 1;
    }

    if (score > 0) {
      const modeBonus =
        mode === "CENTRE"
          ? CENTRE_NAME_RE.test(a.name)
            ? 0.5
            : 0
          : ONLINE_NAME_RE.test(a.name)
            ? 0.5
            : !CENTRE_NAME_RE.test(a.name)
              ? 0.25
              : 0;
      const total = score + modeBonus;
      if (total > bestScore) {
        bestScore = total;
        bestId = a.assessmentId;
      }
    }
  }

  return bestId ?? pickAssessmentIdForMode(eligible, mode);
}

export async function listAssessments(
  cfg: LineupxConfig,
  opts?: { search?: string; limit?: number; page?: number },
): Promise<ListAssessmentsAnswer> {
  const qs = new URLSearchParams();
  if (opts?.search?.trim()) qs.set("search", opts.search.trim());
  if (opts?.limit) qs.set("limit", String(opts.limit));
  if (opts?.page) qs.set("page", String(opts.page));
  const suffix = qs.toString() ? `?${qs}` : "";

  let res: Response;
  try {
    res = await fetch(`${base(cfg)}/Integration/Assessments/List${suffix}`, {
      headers: headers(cfg),
      signal: AbortSignal.timeout(cfg.timeoutMs ?? 15_000),
      cache: "no-store",
    });
  } catch (err) {
    return { kind: "retry", afterSeconds: 30, message: `Network: ${(err as Error).message}` };
  }
  if (res.status !== 200) {
    const err = await errorAnswer(res);
    return err.kind === "no_account"
      ? { kind: "bad", code: err.code, message: err.message }
      : err;
  }
  return { kind: "ok", ...readAssessmentListBody(await res.json().catch(() => null)) };
}
