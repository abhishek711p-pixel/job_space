import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  Home,
  Inbox,
  LogIn,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import SignOutButton from "@/components/account/SignOutButton";
import { getSessionUser } from "@/lib/auth/session";
import { mySpaceCounts } from "@/lib/services/my-space";

export type MySpaceSection =
  "overview" | "applications" | "saved" | "qualification" | "passport" | "profile";

type Item = { key: MySpaceSection; href: string; label: string; icon: LucideIcon };

const MAIN: Item[] = [
  { key: "overview", href: "/profile", label: "Overview", icon: Home },
  { key: "applications", href: "/applications", label: "Applications", icon: Inbox },
  { key: "saved", href: "/saved", label: "Saved", icon: Bookmark },
  { key: "qualification", href: "/qualification", label: "Qualification", icon: CalendarDays },
  { key: "passport", href: "/passport", label: "Passport", icon: BadgeCheck },
];

const row = "flex h-11 items-center gap-3 rounded-xl border px-4 text-[16px] transition-colors";
const on = "border-line bg-surface text-fg font-medium shadow-[0_1px_2px_rgb(0_0_0/0.05)]";
const off = "border-transparent text-subtle hover:text-fg";

function NavLink({
  item,
  current,
  count,
}: {
  item: Item;
  current?: MySpaceSection;
  count?: number;
}) {
  const active = item.key === current;
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`${row} ${active ? on : off}`}
    >
      <Icon size={17} aria-hidden />
      <span className="flex-1">{item.label}</span>
      {count ? <span className="text-subtle text-[14px] tabular-nums">{count}</span> : null}
    </Link>
  );
}

/**
 * The My space sidebar on laptops (Figma "Qualification" frame). Reads the session,
 * so it renders inside Suspense; guests see the links and Sign in.
 */
export default async function MySpaceNav({ current }: { current?: MySpaceSection }) {
  const user = await getSessionUser();
  const counts = user ? await mySpaceCounts(user.id) : null;

  return (
    <nav aria-label="My space" className="space-y-0.5">
      {MAIN.map((item) => (
        <NavLink
          key={item.key}
          item={item}
          current={current}
          count={
            item.key === "applications"
              ? counts?.applications
              : item.key === "saved"
                ? counts?.saved
                : undefined
          }
        />
      ))}
      <div className="border-line my-4 border-t" />
      <NavLink
        item={{ key: "profile", href: "/profile/edit", label: "Profile", icon: UserRound }}
        current={current}
      />
      {user ? (
        <SignOutButton className={`${row} ${off} w-full`}>
          <ArrowLeft size={17} aria-hidden />
          Sign out
        </SignOutButton>
      ) : (
        <Link href="/signin" className={`${row} ${off}`}>
          <LogIn size={17} aria-hidden />
          Sign in
        </Link>
      )}
    </nav>
  );
}
