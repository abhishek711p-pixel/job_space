import { Suspense } from "react";
import Link from "@/components/ui/Link";
import { ArrowRight } from "lucide-react";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import NavLinks from "./NavLinks";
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

/** Reads the session, so it sits inside Suspense. Guests see the sign in buttons meanwhile. */
async function NavAccount() {
  const user = await getSessionUser();
  if (!user) return <GuestActions />;
  return <AccountButton name={user.name} />;
}

/** Top bar on tablets and laptops. Phones use the compact header and the bottom tabs. */
export default function DesktopNav() {
  return (
    <header className="app-topbar border-line bg-canvas/90 sticky top-0 z-40 hidden border-b backdrop-blur md:block">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
        <div className="flex min-w-0 items-center gap-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <BrandLogo size={30} />
            <span className="text-fg text-[16px] font-semibold tracking-tight">Job Space</span>
            <span className="text-line hidden lg:inline" aria-hidden>
              |
            </span>
            <span className="text-subtle hidden text-[13px] lg:inline">by PW Skills</span>
          </Link>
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
  );
}
