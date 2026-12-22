"use client";

import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Bookmark, BriefcaseBusiness, CalendarDays, Home, Inbox } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { railSection, showRail, type RailSection } from "@/lib/account/rail";
import { useSavedIds } from "@/lib/saved-jobs";
import AccountButton from "./AccountButton";
import RailToggle from "./RailToggle";
import ThemeToggle from "./ThemeToggle";
import { RAIL_FADE, RAIL_LABEL, RAIL_OFF, RAIL_ON, RAIL_ROW, fadeDelay } from "./rail-styles";

type Item = { key: RailSection; href: string; label: string; icon: LucideIcon };

const MAIN: Item[] = [
  { key: "overview", href: "/profile", label: "Overview", icon: Home },
  { key: "jobs", href: "/jobs", label: "Jobs", icon: BriefcaseBusiness },
  { key: "applications", href: "/applications", label: "Applications", icon: Inbox },
  { key: "saved", href: "/saved", label: "Saved", icon: Bookmark },
  { key: "qualification", href: "/qualification", label: "Qualification", icon: CalendarDays },
  { key: "passport", href: "/passport", label: "Passport", icon: BadgeCheck },
];

const row = RAIL_ROW;
const on = RAIL_ON;
const off = RAIL_OFF;
const label = RAIL_LABEL;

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
      <span className={label} style={fadeDelay(120 + index * 35)}>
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
  account,
}: {
  signedIn: boolean;
  applications: number;
  /** The signed-in person, for the account row at the bottom. */
  account: { name: string | null; photoUrl: string | null } | null;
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
      // Phone-preview extensions can inject inline positioning styles before hydration.
      suppressHydrationWarning
      className="border-line bg-canvas top-0 bottom-0 left-0 z-30 hidden w-[var(--rail)] flex-col border-r px-3 pt-3 pb-4 lg:fixed lg:flex"
    >
      {/* The page has no top bar beside the rail: the PW mark here opens and closes it. */}
      <div className="flex h-12 items-center">
        <RailToggle />
      </div>

      <div className="mt-5 min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        <p
          className={`${RAIL_FADE} text-muted mb-2 px-4 text-[12px] font-semibold tracking-wider uppercase`}
          style={fadeDelay(90)}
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
      </div>

      {/* What the top bar used to hold: the theme and the account menu. */}
      <div className="border-line mt-3 space-y-0.5 border-t pt-3">
        <ThemeToggle variant="rail" />
        {account && (
          <AccountButton name={account.name} photoUrl={account.photoUrl} variant="rail" />
        )}
      </div>
    </aside>
  );
}
