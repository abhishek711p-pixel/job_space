import Link from "@/components/ui/Link";
import ThemeToggle from "./ThemeToggle";
import BrandLogo from "./BrandLogo";
import DesktopNav from "./DesktopNav";

/**
 * The header every page renders: the compact bar on phones, and DesktopNav (logo,
 * main links, account) from tablet width up.
 */
export default function SiteHeader() {
  return (
    <>
      <DesktopNav />
      <header className="bg-canvas/90 sticky top-0 z-40 flex items-center justify-between px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandLogo size={34} />
          <span className="text-fg text-[17px] font-semibold tracking-tight">Job Space</span>
        </Link>
        <ThemeToggle />
      </header>
    </>
  );
}
