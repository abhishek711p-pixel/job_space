"use client";

import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Home, Inbox, Search, User } from "lucide-react";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/jobs", label: "Jobs", icon: Search },
  { href: "/applications", label: "Applied", icon: Inbox },
  { href: "/passport", label: "Passport", icon: BadgeCheck },
  { href: "/profile", label: "Me", icon: User },
];

const ALSO_ACTIVE: Record<string, string[]> = {
  "/applications": ["/for-you", "/saved"],
};

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      data-bottom-nav
      className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-center px-1 pt-2 pb-1.5">
        {items.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname.startsWith(href) ||
                (ALSO_ACTIVE[href] ?? []).some((p) => pathname.startsWith(p));
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="group flex w-full flex-col items-center gap-1"
              >
                <span
                  className={`grid h-8 w-14 max-w-full place-items-center rounded-full transition-colors ${
                    active ? "bg-accent-soft text-accent" : "text-subtle group-hover:text-fg"
                  }`}
                >
                  <Icon size={22} strokeWidth={1.8} aria-hidden />
                </span>
                <span className={`text-[13px] ${active ? "text-fg font-semibold" : "text-subtle"}`}>
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
