"use client";

import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";

const LINKS = [
  { label: "Jobs", href: "/jobs", match: ["/jobs"] },
  {
    label: "PW Job Passport",
    href: "/passport",
    match: ["/passport", "/qualify", "/qualification"],
  },
  { label: "How it works", href: "/#how", match: [] },
  { label: "For recruiters", href: "/recruiters", match: ["/recruiters"] },
];

export default function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-6 text-[14px]">
      {LINKS.map((link) => {
        const active = link.match.some((p) => pathname.startsWith(p));
        return (
          <Link
            key={link.label}
            href={link.href}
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
