"use client";

import { useRouter } from "next/navigation";
import Link from "@/components/ui/Link";
import { scrollToSection } from "@/components/ui/ScrollToHash";

/**
 * Goes to the passport section of the home page, signed in or not. On the home
 * page it scrolls there; from elsewhere it opens the home page at the section.
 * Phones get /recruiters, because the home page hides this section on small screens.
 */
export default function PassportSectionLink({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <Link
      href="/#passport"
      className={className}
      onClick={(e) => {
        e.preventDefault();
        const wide = window.matchMedia("(min-width: 768px)").matches;
        // Already on a page that shows the section at this size: just scroll.
        const pathname = window.location.pathname;
        if ((pathname === "/" || !wide) && scrollToSection("passport")) return;
        router.push(wide ? "/#passport" : "/recruiters#passport");
      }}
    >
      {children}
    </Link>
  );
}
