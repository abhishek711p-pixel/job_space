"use client";

import Link from "@/components/ui/Link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  ClipboardCheck,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  MapPin,
  Plus,
  Users,
} from "lucide-react";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/jobs/new", label: "Post a job", icon: Plus },
  { href: "/admin/applications", label: "Applications", icon: Inbox },
  { href: "/admin/rounds", label: "Rounds", icon: ClipboardCheck },
  { href: "/admin/learners", label: "Learners", icon: Users },
  { href: "/admin/centres", label: "Centres", icon: MapPin },
];

// The most specific link that matches wins, so /admin/jobs/new lights "Post a job" only.
function activeHref(pathname: string): string | undefined {
  return links
    .map((l) => l.href)
    .filter((href) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

const item = "flex items-center gap-2 font-medium whitespace-nowrap transition-colors";

export function AdminDesktopNav() {
  const active = activeHref(usePathname());
  return (
    <nav aria-label="Admin" className="hidden items-center gap-0.5 lg:flex">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === active ? "page" : undefined}
          className={`${item} rounded-lg px-2 py-2 text-sm xl:px-2.5 ${
            href === active ? "bg-canvas text-fg" : "text-subtle hover:bg-canvas hover:text-fg"
          }`}
        >
          {/* Icons from 1280px up; at 1024px the labels alone keep the bar on one line. */}
          <Icon size={16} aria-hidden className="hidden xl:block" />
          {label}
        </Link>
      ))}
      <Link
        href="/"
        className={`${item} text-subtle hover:bg-canvas hover:text-fg rounded-lg px-2 py-2 text-sm xl:px-2.5`}
        title="View site"
      >
        <ExternalLink size={16} aria-hidden />
        <span className="sr-only 2xl:not-sr-only">View site</span>
      </Link>
    </nav>
  );
}

export function AdminMobileNav() {
  const active = activeHref(usePathname());
  const nav = useRef<HTMLElement>(null);

  // On a phone the current page's chip can sit off screen; bring it into view.
  useEffect(() => {
    nav.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  return (
    <nav
      ref={nav}
      aria-label="Admin mobile"
      className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-4 pb-2 lg:hidden [&::-webkit-scrollbar]:hidden"
    >
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === active ? "page" : undefined}
          className={`${item} shrink-0 rounded-full border px-3 py-1.5 text-sm ${
            href === active ? "bg-fg text-canvas border-fg" : "border-line text-fg"
          }`}
        >
          <Icon size={14} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
