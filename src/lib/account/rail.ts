/** Where the My space rail shows and which item is selected. Kept pure so it is tested. */

export type RailSection =
  "overview" | "applications" | "saved" | "qualification" | "passport" | "profile";

/** Pages with their own chrome: the admin panel and the sign in screen. */
const NO_RAIL = ["/admin", "/signin"];

/** My space pages. Guests still see the rail here, with Sign in. */
const ACCOUNT = ["/profile", "/applications", "/saved", "/qualification", "/passport"];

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
  if (under(pathname, "/applications")) return "applications";
  if (under(pathname, "/saved")) return "saved";
  if (under(pathname, "/qualification") || under(pathname, "/qualify")) return "qualification";
  if (pathname === "/passport") return "passport";
  return null;
}
