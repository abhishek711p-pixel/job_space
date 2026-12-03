export function safeNextPath(raw: string | string[] | null | undefined, fallback = "/"): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f]/.test(value) || value.startsWith("/signin")) return fallback;
  return value;
}

export function isApplyPath(path: string): boolean {
  return /^\/jobs\/[^/?#]+\/apply(?:[/?#]|$)/.test(path);
}

const JOB_ID = /^[a-z0-9]{20,32}$/;

/**
 * The job a path belongs to when it is part of applying: the apply steps
 * (/jobs/X/apply...) or a round booked for a job (/qualify/...?job=X). Null otherwise.
 */
export function applyJobOf(path: string): string | null {
  const step = path.match(/^\/jobs\/([^/?#]+)\/apply(?:[/?#]|$)/);
  if (step) return JOB_ID.test(step[1]) ? step[1] : null;
  if (/^\/qualify(?:[/?#]|$)/.test(path)) {
    const job = new URLSearchParams(path.split("?")[1]?.split("#")[0] ?? "").get("job");
    if (job && JOB_ID.test(job)) return job;
  }
  return null;
}

/**
 * Where a signed-in account without a finished profile goes instead of `nextPath`.
 * Anything tied to a job continues in that job's apply flow, which builds the profile
 * and then carries on, so applying never detours through the career page or home.
 * Only a sign-in with no job in view goes to the career page, keeping `next`.
 */
export function finishProfileHref(nextPath: string): string {
  if (isApplyPath(nextPath)) return nextPath;
  const job = applyJobOf(nextPath);
  if (job) return `/jobs/${job}/apply`;
  if (!nextPath || nextPath === "/" || nextPath === "/profile") return "/profile/career";
  return `/profile/career?next=${encodeURIComponent(nextPath)}`;
}

export function signInHref(nextPath: string): string {
  if (!nextPath || nextPath === "/") return "/signin";
  return `/signin?next=${encodeURIComponent(nextPath)}`;
}

export function compactNextQuery(nextPath: string, defaultPath: string): string {
  if (!nextPath || nextPath === defaultPath) return "";
  const encoded = /[?&#=]/.test(nextPath) ? encodeURIComponent(nextPath) : nextPath;
  return `?next=${encoded}`;
}

/** Back target for qualify pages: the job they were opened for (?job=), else home. */
export function jobBackHref(sp: Record<string, string | string[] | undefined>): string {
  const job = sp.job;
  return typeof job === "string" && /^[a-z0-9]{20,32}$/.test(job) ? `/jobs/${job}` : "/";
}
