import { Suspense } from "react";
import Link from "@/components/ui/Link";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import NavLinks from "./NavLinks";
import RailToggle from "./RailToggle";
import AccountButton from "./AccountButton";
import SignInButton from "./SignInButton";
import { getSessionUser } from "@/lib/auth/session";

async function NavAccount() {
  const user = await getSessionUser();
  // Signed out: a plain Sign in button (no "Get started" box).
  if (!user) return <SignInButton />;
  return <AccountButton name={user.name} photoUrl={user.photoUrl} />;
}

async function ViewerNavLinks() {
  const user = await getSessionUser();
  return <NavLinks signedIn={Boolean(user)} />;
}

export default function DesktopNav() {
  return (
    <>
      <div aria-hidden className="hidden h-16 md:block" />
      <header className="border-line bg-canvas/90 fixed inset-x-0 top-0 z-40 hidden border-b backdrop-blur md:block">
        <div className="with-rail:pl-4 flex h-16 items-center justify-between gap-6 px-6">
          <div className="flex min-w-0 items-center gap-8">
            <div className="flex shrink-0 items-center gap-3">
              <RailToggle />
              <Link href="/" className="flex shrink-0 items-center gap-2.5">
                <BrandLogo size={30} />
                <span className="text-fg text-[16px] font-semibold tracking-tight">Job Space</span>
                <span className="text-line hidden lg:inline" aria-hidden>
                  |
                </span>
                <span className="text-subtle hidden text-[13px] lg:inline">PW Skills</span>
              </Link>
            </div>
            <Suspense fallback={<NavLinks />}>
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
    </>
  );
}
