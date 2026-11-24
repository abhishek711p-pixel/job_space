import { Suspense } from "react";
import Link from "@/components/ui/Link";
import { ArrowRight } from "lucide-react";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import NavLinks from "./NavLinks";
import RailToggle from "./RailToggle";
import AccountButton from "./AccountButton";
import { getSessionUser } from "@/lib/auth/session";

function GuestActions() {
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/signin"
        className="text-subtle hover:text-fg rounded-lg px-3 py-2 text-[14px] font-medium transition-colors"
      >
        Sign in
      </Link>
      <Link
        href="/signin"
        className="bg-accent shadow-accent flex items-center gap-1.5 rounded-xl px-4 py-2 text-[14px] font-semibold text-white transition hover:brightness-95"
      >
        Get started
        <ArrowRight size={14} aria-hidden />
      </Link>
    </div>
  );
}

async function NavAccount() {
  const user = await getSessionUser();
  if (!user) return <GuestActions />;
  return <AccountButton name={user.name} />;
}

export default function DesktopNav() {
  return (
    <>
      <div aria-hidden className="hidden h-16 md:block" />
      <header className="border-line bg-canvas/90 fixed inset-x-0 top-0 z-40 hidden border-b backdrop-blur md:block">
        <div className="with-rail:max-w-none with-rail:pl-4 mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
          <div className="flex min-w-0 items-center gap-8">
            <div className="flex shrink-0 items-center gap-3">
              <RailToggle />
              <Link href="/" className="flex shrink-0 items-center gap-2.5">
                <BrandLogo size={30} />
                <span className="text-fg text-[16px] font-semibold tracking-tight">Job Space</span>
                <span className="text-line hidden lg:inline" aria-hidden>
                  |
                </span>
                <span className="text-subtle hidden text-[13px] lg:inline">by PW Skills</span>
              </Link>
            </div>
            <NavLinks />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Suspense fallback={<GuestActions />}>
              <NavAccount />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}
