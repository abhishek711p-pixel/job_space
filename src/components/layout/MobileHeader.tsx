import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function MobileHeader() {
  return (
    <header className="bg-canvas/90 sticky top-0 z-40 flex items-center justify-between px-4 py-3 backdrop-blur md:hidden">
      <Link href="/" className="flex items-center gap-2.5">
        <span className="bg-fg text-canvas grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold">
          PW
        </span>
        <span className="text-fg text-[17px] font-semibold tracking-tight">Job Space</span>
      </Link>
      <ThemeToggle />
    </header>
  );
}
