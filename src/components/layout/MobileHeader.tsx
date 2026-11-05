import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between bg-canvas/90 px-4 py-3 backdrop-blur md:hidden">
      <Link href="/" className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-fg text-[11px] font-bold text-canvas">
          PW
        </span>
        <span className="text-[17px] font-semibold tracking-tight text-fg">
          Job Space
        </span>
      </Link>
      <ThemeToggle />
    </header>
  );
}