import { getSessionUser } from "@/lib/auth/session";
import { countMyApplications } from "@/lib/services/my-space";
import AppRailNav from "./AppRailNav";

/**
 * My space rail on the left of every page on laptops, once signed in (desktop
 * design). Reads the session, so the root layout renders it inside Suspense.
 * The Saved count comes from the browser's saved list, so it updates instantly.
 */
export default async function AppRail() {
  const user = await getSessionUser();
  const applications = user ? await countMyApplications(user.id) : 0;
  return <AppRailNav signedIn={user !== null} applications={applications} />;
}
