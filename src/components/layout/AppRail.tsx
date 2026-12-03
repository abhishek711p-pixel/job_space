import { getSessionUser } from "@/lib/auth/session";
import { countMyApplications } from "@/lib/services/my-space";
import AppRailNav from "./AppRailNav";
import ThemeSync from "./ThemeSync";

export default async function AppRail() {
  const user = await getSessionUser();
  const applications = user ? await countMyApplications(user.id) : 0;
  return (
    <>
      {user && <ThemeSync saved={user.theme} />}
      <AppRailNav
        signedIn={user !== null}
        applications={applications}
        account={user ? { name: user.name, photoUrl: user.photoUrl } : null}
      />
    </>
  );
}
