"use client";

import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import { scrollToSection } from "@/components/ui/ScrollToHash";

type NavLink = { label: string; href: string; guestHref?: string; match: string[] };

const LINKS: NavLink[] = [
  { label: "Jobs", href: "/jobs", match: ["/jobs"] },
  {
    label: "PW Job Passport",
    // Signed in: your passport. Signed out: the passport section on the home page.
    href: "/passport",
    guestHref: "/#passport",
    match: ["/passport", "/qualify", "/qualification"],
  },
  { label: "How it works", href: "/#how", match: [] },
  { label: "For recruiters", href: "/recruiters", match: ["/recruiters"] },
];

export default function NavLinks({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-6 text-[14px]">
      {LINKS.map((link) => {
        const active = link.match.some((p) => pathname.startsWith(p));
        const href = (!signedIn && link.guestHref) || link.href;
        // A home page section: on the home page, scroll there and keep the URL as is.
        // From another page, the section's ScrollToHash scrolls and clears "#id".
        const section = href.startsWith("/#") ? href.slice(2) : null;
        return (
          <Link
            key={link.label}
            href={href}
            onClick={(e) => {
              if (section && pathname === "/" && scrollToSection(section)) e.preventDefault();
            }}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap transition-colors ${
              active ? "text-fg font-semibold" : "text-subtle hover:text-fg font-medium"
            } ${link.label === "How it works" ? "hidden lg:inline" : ""}`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
