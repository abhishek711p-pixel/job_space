"use client";

import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  Home,
  Inbox,
  LogIn,
  Sparkles,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import SignOutButton from "@/components/account/SignOutButton";
import { railSection, showRail, type RailSection } from "@/lib/account/rail";
import { useSavedIds } from "@/lib/saved-jobs";

type Item = { key: RailSection; href: string; label: string; icon: LucideIcon };

const MAIN: Item[] = [
  { key: "overview", href: "/profile", label: "Overview", icon: Home },
  { key: "for-you", href: "/for-you", label: "Jobs for you", icon: Sparkles },
  { key: "applications", href: "/applications", label: "Applications", icon: Inbox },
  { key: "saved", href: "/saved", label: "Saved", icon: Bookmark },
  { key: "qualification", href: "/qualification", label: "Qualification", icon: CalendarDays },
  { key: "passport", href: "/passport", label: "Passport", icon: BadgeCheck },
];

const PROFILE: Item = { key: "profile", href: "/profile/edit", label: "Profile", icon: UserRound };

const row =
  "relative flex h-11 w-full items-center justify-center gap-3 rounded-xl border text-[15px] transition-colors rail-open:justify-start rail-open:px-4";
const on = "border-line bg-surface text-fg font-medium shadow-[0_1px_2px_rgb(0_0_0/0.05)]";
const off = "border-transparent text-subtle hover:bg-surface hover:text-fg";
const label = "sr-only rail-open:not-sr-only rail-open:flex-1 rail-open:text-left";

function RailLink({ item, active, count }: { item: Item; active: boolean; count?: number }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-current={active ? "page" : undefined}
      className={`${row} ${active ? on : off}`}
    >
      <Icon size={18} className="shrink-0" aria-hidden />
      <span className={label}>{item.label}</span>
      {count ? (
        <>
          <span className="text-subtle rail-open:inline hidden text-[14px] tabular-nums">
            {count}
          </span>
          <span
            aria-hidden
            className="bg-accent rail-open:hidden absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-semibold text-white"
          >
            {count > 99 ? "99+" : count}
          </span>
        </>
      ) : null}
    </Link>
  );
}

export default function AppRailNav({
  signedIn,
  applications,
}: {
  signedIn: boolean;
  applications: number;
}) {
  const pathname = usePathname();
  const saved = useSavedIds()?.length;
  if (!showRail(pathname, signedIn)) return null;

  const current = railSection(pathname);
  const counts: Partial<Record<RailSection, number>> = { applications, saved };

  return (
    <aside
      id="app-rail"
      data-app-rail
      className="border-line bg-canvas rail-open:px-4 fixed top-16 bottom-0 left-0 z-30 hidden w-[var(--rail)] flex-col overflow-y-auto border-r px-3 py-6 lg:flex"
    >
      <p className="text-muted rail-open:block mb-2 hidden px-4 text-[12px] font-semibold tracking-wider uppercase">
        My space
      </p>
      <nav aria-label="My space" className="space-y-0.5">
        {MAIN.map((item) => (
          <RailLink
            key={item.key}
            item={item}
            active={current === item.key}
            count={counts[item.key]}
          />
        ))}
        <div className="border-line my-4 border-t" />
        <RailLink item={PROFILE} active={current === "profile"} />
        {signedIn ? (
          <SignOutButton className={`${row} ${off}`}>
            <ArrowLeft size={18} className="shrink-0" aria-hidden />
            <span className={label}>Sign out</span>
          </SignOutButton>
        ) : (
          <Link href="/signin" title="Sign in" className={`${row} ${off}`}>
            <LogIn size={18} className="shrink-0" aria-hidden />
            <span className={label}>Sign in</span>
          </Link>
        )}
      </nav>
    </aside>
  );
}
