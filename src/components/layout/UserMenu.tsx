"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  CalendarDays,
  ChevronDown,
  Home,
  Inbox,
  LogOut,
  User,
} from "lucide-react";
import { signOutAction } from "@/app/signin/actions";
import { clearSaved } from "@/lib/saved-jobs";

const ITEMS = [
  { href: "/profile", label: "Overview", icon: Home },
  { href: "/applications", label: "Applications", icon: Inbox },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/qualification", label: "Qualification", icon: CalendarDays },
  { href: "/passport", label: "Passport", icon: BadgeCheck },
  { href: "/profile/edit", label: "Profile", icon: User },
];

function formatPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** Signed in account button for the desktop header. */
export default function UserMenu({ name, phone }: { name: string | null; phone: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const first = name?.trim().split(/\s+/)[0] || "Account";
  const initial = (name?.trim()[0] ?? "?").toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className="border-line bg-surface text-fg hover:border-accent/50 flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[14px] font-medium transition-colors"
      >
        <span className="bg-accent-soft text-accent grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold">
          {initial}
        </span>
        <span className="max-w-[8rem] truncate">{first}</span>
        <ChevronDown
          size={14}
          className={`text-subtle transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          className="border-line bg-surface absolute right-0 z-50 mt-2 w-64 rounded-2xl border p-2 shadow-xl"
        >
          <div className="border-line border-b px-3 pt-1.5 pb-2.5">
            <p className="text-fg truncate text-[14px] font-semibold">{name || "Your account"}</p>
            <p className="text-subtle truncate text-[13px]">{formatPhone(phone)}</p>
          </div>
          <div className="py-1">
            {ITEMS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="text-fg hover:bg-canvas flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] transition-colors"
              >
                <Icon size={16} className="text-subtle" aria-hidden />
                {label}
              </Link>
            ))}
          </div>
          <form action={signOutAction} onSubmit={clearSaved} className="border-line border-t pt-1">
            <button
              type="submit"
              role="menuitem"
              className="text-danger hover:bg-danger-soft flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors"
            >
              <LogOut size={16} aria-hidden />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
