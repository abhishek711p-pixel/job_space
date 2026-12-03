"use client";

import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Bookmark, BriefcaseBusiness, CalendarDays, Home, Inbox } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { railSection, showRail, type RailSection } from "@/lib/account/rail";
import { useSavedIds } from "@/lib/saved-jobs";

type Item = { key: RailSection; href: string; label: string; icon: LucideIcon };

const MAIN: Item[] = [
  { key: "overview", href: "/profile", label: "Overview", icon: Home },
  { key: "for-you", href: "/for-you", label: "Jobs", icon: BriefcaseBusiness },
  { key: "applications", href: "/applications", label: "Applications", icon: Inbox },
  { key: "saved", href: "/saved", label: "Saved", icon: Bookmark },
  { key: "qualification", href: "/qualification", label: "Qualification", icon: CalendarDays },
  { key: "passport", href: "/passport", label: "Passport", icon: BadgeCheck },
];

// Same padding open or closed, so each icon stays put while the rail widens.
const row =
  "relative flex h-11 w-full items-center gap-3 overflow-hidden rounded-xl border px-4 text-[15px] transition-colors";
const on = "border-line bg-surface text-fg font-medium shadow-[0_1px_2px_rgb(0_0_0/0.05)]";
const off = "border-transparent text-subtle hover:bg-surface hover:text-fg";
// Labels fade in one after another as the rail opens (--d is each row's delay) and
// fade out quickly when it closes, before the rail narrows past them.
const fade =
  "whitespace-nowrap opacity-0 -translate-x-1.5 transition-[opacity,translate] duration-150 rail-open:opacity-100 rail-open:translate-x-0 rail-open:duration-300 rail-open:delay-(--d) motion-reduce:transition-none";
const label = `flex min-w-0 flex-1 items-center gap-3 ${fade}`;

function RailLink({
  item,
  active,
  count,
  index,
}: {
  item: Item;
  active: boolean;
  count?: number;
  index: number;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-current={active ? "page" : undefined}
      className={`${row} ${active ? on : off}`}
    >
      <Icon size={18} className="shrink-0" aria-hidden />
      <span className={label} style={{ "--d": `${120 + index * 35}ms` } as React.CSSProperties}>
        <span className="flex-1 text-left">{item.label}</span>
        {count ? <span className="text-subtle text-[14px] tabular-nums">{count}</span> : null}
      </span>
      {count ? (
        <span
          aria-hidden
          className="bg-accent rail-open:opacity-0 absolute top-1 left-[30px] grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-semibold text-white transition-opacity duration-150"
        >
          {count > 99 ? "99+" : count}
        </span>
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
      className="border-line bg-canvas fixed top-0 bottom-0 left-0 z-30 hidden w-[var(--rail)] flex-col overflow-x-hidden overflow-y-auto border-r px-3 pt-20 pb-6 lg:flex"
    >
      <p
        className={`${fade} text-muted mb-2 px-4 text-[12px] font-semibold tracking-wider uppercase`}
        style={{ "--d": "90ms" } as React.CSSProperties}
      >
        My space
      </p>
      <nav aria-label="My space" className="space-y-0.5">
        {MAIN.map((item, index) => (
          <RailLink
            key={item.key}
            item={item}
            index={index}
            active={current === item.key}
            count={counts[item.key]}
          />
        ))}
      </nav>
    </aside>
  );
}
