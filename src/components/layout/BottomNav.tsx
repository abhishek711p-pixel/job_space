"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Home, Inbox, Search, User } from "lucide-react";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/jobs", label: "Search jobs", icon: Search },
  { href: "/applications", label: "Applications", icon: Inbox },
  { href: "/passport", label: "Passport", icon: BadgeCheck },
  { href: "/profile", label: "Profile", icon: User },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-center justify-around px-2 py-2">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={`grid h-11 w-14 place-items-center rounded-full transition-colors ${
                  active ? "bg-accent-soft text-accent" : "text-subtle hover:text-fg"
                }`}
              >
                <Icon size={22} strokeWidth={1.8} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
