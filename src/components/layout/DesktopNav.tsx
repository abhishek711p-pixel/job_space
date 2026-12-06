import { Suspense } from "react";
import Link from "@/components/ui/Link";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import NavLinks from "./NavLinks";
import AccountButton from "./AccountButton";
import SignInButton from "./SignInButton";
import GuestHeaderAutoHide from "./GuestHeaderAutoHide";
import { getSessionUser } from "@/lib/auth/session";

async function NavAccount() {
  const user = await getSessionUser();
  // Signed out: a plain Sign in button (no "Get started" box).
  if (!user)
    return (
      <>
        <SignInButton />
        <GuestHeaderAutoHide />
      </>
    );
  return <AccountButton name={user.name} photoUrl={user.photoUrl} />;
}

// "| PW Skills" next to the logo, for signed-out visitors only.
async function GuestBrandSuffix() {
  const user = await getSessionUser();
  if (user) return null;
  return (
    <>
      <span className="text-line hidden lg:inline" aria-hidden>
        |
      </span>
      <span className="text-subtle hidden text-[13px] lg:inline">PW Skills</span>
    </>
  );
}

async function ViewerNavLinks() {
  const user = await getSessionUser();
  if (!user) return <NavLinks />;
  // Signed in: the side rail (shown from lg) is the navigation, so the header
  // keeps only the logo. Between md and lg there is no rail, so the links stay.
  return (
    <div className="lg:hidden">
      <NavLinks signedIn />
    </div>
  );
}

export default function DesktopNav() {
  return (
    // Pages with the My space rail have no top bar: the rail holds the PW mark, the
    // theme and the account menu.
    <header className="border-line bg-canvas with-rail:hidden relative z-40 hidden border-b md:block">
      <div className="flex h-16 items-center justify-between gap-6 px-6">
        <div className="flex min-w-0 items-center gap-8">
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <BrandLogo size={30} />
              <span className="text-fg text-[16px] font-semibold tracking-tight">Job Space</span>
              <Suspense fallback={null}>
                <GuestBrandSuffix />
              </Suspense>
            </Link>
          </div>
          <Suspense fallback={null}>
            <ViewerNavLinks />
          </Suspense>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={null}>
            <NavAccount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
