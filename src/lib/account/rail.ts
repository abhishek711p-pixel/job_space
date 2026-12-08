export type RailSection =
  "overview" | "jobs" | "applications" | "saved" | "qualification" | "passport" | "profile";

const NO_RAIL = ["/admin", "/signin"];

const ACCOUNT = ["/profile", "/for-you", "/applications", "/saved", "/qualification", "/passport"];

function under(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function showRail(pathname: string, signedIn: boolean): boolean {
  if (NO_RAIL.some((p) => under(pathname, p))) return false;
  if (signedIn) return true;
  return ACCOUNT.some((p) => under(pathname, p)) && !under(pathname, "/passport/sample");
}

export function railSection(pathname: string): RailSection | null {
  if (under(pathname, "/profile/edit")) return "profile";
  if (under(pathname, "/profile")) return "overview";
  // The job list with its filters, its "For you" tab and every job page.
  if (under(pathname, "/jobs") || under(pathname, "/for-you")) return "jobs";
  if (under(pathname, "/applications")) return "applications";
  if (under(pathname, "/saved")) return "saved";
  if (under(pathname, "/qualification") || under(pathname, "/qualify")) return "qualification";
  if (pathname === "/passport") return "passport";
  return null;
}

export const RAIL_KEY = "jobspace:rail";

// Runs before first paint so a collapsed rail never flashes open.
export const RAIL_SCRIPT = `(function(){try{var v=localStorage.getItem(${JSON.stringify(
  RAIL_KEY,
)});if(v==="expanded"||v==="collapsed")document.documentElement.setAttribute("data-rail",v)}catch(e){}})();`;
