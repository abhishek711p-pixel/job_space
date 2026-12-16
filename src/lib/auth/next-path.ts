export function safeNextPath(raw: string | string[] | null | undefined, fallback = "/"): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f]/.test(value) || value.startsWith("/signin")) return fallback;
  return value;
}

/** Where a learner lands when sign-in started from home: the jobs list. */
export const SIGNED_IN_HOME = "/jobs";

/**
 * Where to go after signing in: back to the page sign-in started from (a job, the
 * apply flow, a saved list), but home and a missing `next` go to the jobs list,
 * since a learner who signs in from the landing page came to find a job.
 */
export function afterSignInPath(raw: string | string[] | null | undefined): string {
  const path = safeNextPath(raw, SIGNED_IN_HOME);
  return /^\/(?:[?#]|$)/.test(path) ? SIGNED_IN_HOME : path;
}

export function isApplyPath(path: string): boolean {
  return /^\/jobs\/[^/?#]+\/apply(?:[/?#]|$)/.test(path);
}

const JOB_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * The job a path belongs to when it is part of applying: the apply steps
 * (/jobs/X/apply...) or a round booked for a job (/qualify/...?job=X). Null otherwise.
 */
export function applyJobOf(path: string): string | null {
  const step = path.match(/^\/jobs\/([^/?#]+)\/(?:apply|book)(?:[/?#]|$)/);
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

/** An apply link that remembers the page it was tapped on, as `from`. */
export function withApplyOrigin(applyHref: string, fromPath: string): string {
  if (!isApplyPath(applyHref) || !fromPath || isApplyPath(fromPath)) return applyHref;
  const sep = applyHref.includes("?") ? "&" : "?";
  return `${applyHref}${sep}from=${encodeURIComponent(fromPath)}`;
}

/**
 * Where a signed-out learner who tapped Apply signs in back to: the page the Apply
 * button was on (`from`), else the job page itself. Never into the apply steps.
 */
export function applySignInBack(jobId: string, from: string | string[] | undefined): string {
  const back = safeNextPath(from, `/jobs/${jobId}`);
  return isApplyPath(back) ? `/jobs/${jobId}` : back;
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
  return typeof job === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(job) ? `/jobs/${job}` : "/";
}
