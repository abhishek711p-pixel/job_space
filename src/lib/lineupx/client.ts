/**
 * LineupX Coding Profiles Sync API client (guide v1.1). No framework imports, so it
 * can be tested against LineupX's offline stub. The key never leaves the server.
 */
import { CODING_SITES, type CodingSite } from "@/lib/lineupx/links";

export type LineupxConfig = {
  baseUrl: string;
  key: string;
  agencyId: string;
  /** Up to about 50 s per Sync on LineupX's side. */
  timeoutMs?: number;
};

export type SiteProfile = {
  handle: string;
  url: string;
  status: "ok" | "unavailable" | "not_found";
  message: string;
  score: number | null;
  headline: string;
  fetchedAt: string | null;
};

export type StudentOutcome =
  "synced" | "unchanged" | "invalid" | "not_found" | "ambiguous" | "deferred" | "error";

export type StudentResult = {
  email: string;
  status: StudentOutcome;
  profiles: Partial<Record<CodingSite, SiteProfile>>;
  errors: Partial<Record<string, string>>;
  message: string;
};

export type SyncAnswer =
  | { kind: "ok"; results: StudentResult[] }
  /** 429 or 5xx or network: nothing (or not everything) was done. Try again after this. */
  | { kind: "retry"; afterSeconds: number; message: string }
  /** 401: wrong, expired or revoked key, or wrong institute id. */
  | { kind: "auth"; message: string }
  /** 400 or 413: our request was wrong. */
  | { kind: "bad"; message: string };

function headers(cfg: LineupxConfig): Record<string, string> {
  return {
    "X-LineupX-SSO-Key": cfg.key,
    "X-LineupX-Agency-Id": cfg.agencyId,
    Accept: "application/json",
  };
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function readProfiles(value: unknown): Partial<Record<CodingSite, SiteProfile>> {
  const out: Partial<Record<CodingSite, SiteProfile>> = {};
  if (!value || typeof value !== "object") return out;
  for (const site of CODING_SITES) {
    const p = (value as Record<string, unknown>)[site];
    if (!p || typeof p !== "object") continue;
    const r = p as Record<string, unknown>;
    const status = r.status === "ok" || r.status === "not_found" ? r.status : "unavailable";
    out[site] = {
      handle: str(r.handle),
      url: str(r.url),
      status,
      message: str(r.message),
      score: typeof r.score === "number" ? Math.round(r.score) : null,
      headline: str(r.headline),
      fetchedAt: typeof r.fetched_at === "string" ? r.fetched_at : null,
    };
  }
  return out;
}

const OUTCOMES: StudentOutcome[] = [
  "synced",
  "unchanged",
  "invalid",
  "not_found",
  "ambiguous",
  "deferred",
  "error",
];

export function readStudentResult(value: unknown): StudentResult | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const status = OUTCOMES.find((o) => o === r.status);
  if (!status) return null;
  const errors: Record<string, string> = {};
  if (r.errors && typeof r.errors === "object") {
    for (const [k, v] of Object.entries(r.errors as Record<string, unknown>)) {
      if (typeof v === "string") errors[k] = v;
    }
  }
  return {
    email: str(r.email).toLowerCase(),
    status,
    profiles: readProfiles(r.profiles),
    errors,
    message: str(r.message),
  };
}

/** The total LineupX gives: the scores of the profiles it read successfully. */
export function totalScore(profiles: Partial<Record<CodingSite, SiteProfile>>): number {
  return Object.values(profiles).reduce(
    (sum, p) => sum + (p && p.status === "ok" && p.score ? p.score : 0),
    0,
  );
}

function retryAfter(res: Response, fallback: number): number {
  const n = Number(res.headers.get("Retry-After"));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 3600) : fallback;
}

async function message(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: unknown };
    return typeof body.message === "string" ? body.message : `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

/** POST /Integration/CodingProfiles/Sync with 1 to 20 students. */
export async function syncStudents(
  cfg: LineupxConfig,
  students: { email: string; links: Partial<Record<CodingSite, string>> }[],
): Promise<SyncAnswer> {
  if (students.length < 1 || students.length > 20) {
    return { kind: "bad", message: "Send 1 to 20 students" };
  }
  let res: Response;
  try {
    res = await fetch(`${cfg.baseUrl.replace(/\/$/, "")}/Integration/CodingProfiles/Sync`, {
      method: "POST",
      headers: { ...headers(cfg), "Content-Type": "application/json" },
      body: JSON.stringify({ students }),
      signal: AbortSignal.timeout(cfg.timeoutMs ?? 65_000),
      cache: "no-store",
    });
  } catch (err) {
    return { kind: "retry", afterSeconds: 30, message: `Network: ${(err as Error).message}` };
  }

  if (res.status === 200) {
    const body = (await res.json().catch(() => null)) as { data?: { results?: unknown } } | null;
    const raw = Array.isArray(body?.data?.results) ? body.data.results : [];
    const results = raw.map(readStudentResult).filter((r): r is StudentResult => r !== null);
    return { kind: "ok", results };
  }
  if (res.status === 401) return { kind: "auth", message: await message(res) };
  if (res.status === 400 || res.status === 413) return { kind: "bad", message: await message(res) };
  // 429 (limits, another sync running, busy) and 5xx: safe to send again later.
  return { kind: "retry", afterSeconds: retryAfter(res, 60), message: await message(res) };
}

export type StudentRead =
  | { kind: "ok"; linked: boolean; profiles: Partial<Record<CodingSite, SiteProfile>> }
  | { kind: "not_found" }
  | { kind: "retry"; afterSeconds: number }
  | { kind: "auth" }
  | { kind: "bad"; message: string };

/** GET /Integration/CodingProfiles/Student?email= (120 reads a minute per institute). */
export async function readStudent(cfg: LineupxConfig, email: string): Promise<StudentRead> {
  let res: Response;
  try {
    res = await fetch(
      `${cfg.baseUrl.replace(/\/$/, "")}/Integration/CodingProfiles/Student?email=${encodeURIComponent(email)}`,
      {
        headers: headers(cfg),
        signal: AbortSignal.timeout(cfg.timeoutMs ?? 30_000),
        cache: "no-store",
      },
    );
  } catch {
    return { kind: "retry", afterSeconds: 30 };
  }
  if (res.status === 200) {
    const body = (await res.json().catch(() => null)) as {
      data?: { linked?: unknown; profiles?: unknown };
    } | null;
    return {
      kind: "ok",
      linked: body?.data?.linked === true,
      profiles: readProfiles(body?.data?.profiles),
    };
  }
  if (res.status === 404) return { kind: "not_found" };
  if (res.status === 401) return { kind: "auth" };
  if (res.status === 400 || res.status === 409) return { kind: "bad", message: await message(res) };
  return { kind: "retry", afterSeconds: retryAfter(res, 60) };
}
