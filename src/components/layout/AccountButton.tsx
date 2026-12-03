"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "@/components/ui/Link";
import SignOutButton from "@/components/account/SignOutButton";
import { RAIL_LABEL, RAIL_OFF, RAIL_ROW, fadeDelay } from "./rail-styles";

const ITEM =
  "text-fg hover:bg-canvas flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[14px] font-medium transition-colors";

/** The signed-in user's chip in the header. Opens a menu: View profile, Sign out. */
export default function AccountButton({
  name,
  photoUrl = null,
  variant = "chip",
}: {
  name: string | null;
  photoUrl?: string | null;
  /** "rail": a row at the bottom of the My space rail; its menu opens upwards. */
  variant?: "chip" | "rail";
}) {
  const rail = variant === "rail";
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const first = name?.trim().split(/\s+/)[0] || "Account";
  // Mid sign-up the account has no name yet: show a person icon, not "?".
  const initial = name?.trim()[0]?.toUpperCase() ?? null;

  // Close on outside click and Escape; the menu items close it themselves.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        title={rail ? (name ?? "Account") : undefined}
        className={
          rail
            ? // The photo is wider than an icon: 11px in keeps it centred on the icon column.
              `${RAIL_ROW} ${RAIL_OFF} pl-[11px] ${open ? "bg-surface text-fg" : ""}`
            : "border-line bg-surface text-fg hover:border-accent/50 flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[14px] font-medium transition-colors"
        }
      >
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="bg-accent-soft h-7 w-7 max-w-none shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="bg-accent-soft text-accent grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold"
          >
            {initial ?? <UserRound size={15} />}
          </span>
        )}
        {rail ? (
          <span className={RAIL_LABEL} style={fadeDelay(360)}>
            <span className="text-fg min-w-0 flex-1 truncate text-left font-medium">{first}</span>
            <ChevronDown
              size={15}
              aria-hidden
              className={`text-subtle shrink-0 transition-transform ${open ? "" : "rotate-180"}`}
            />
          </span>
        ) : (
          <>
            <span className="max-w-[8rem] truncate">{first}</span>
            <ChevronDown
              size={15}
              aria-hidden
              className={`text-subtle transition-transform ${open ? "rotate-180" : ""}`}
            />
          </>
        )}
        <span className="sr-only">, account menu</span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className={`border-line bg-surface absolute z-50 w-56 rounded-2xl border p-1.5 shadow-lg ${
            rail ? "bottom-full left-0 mb-2" : "top-full right-0 mt-2"
          }`}
        >
          {name && (
            <p className="text-subtle truncate px-3 pt-1.5 pb-2 text-[13px]">
              Signed in as <span className="text-fg font-medium">{name}</span>
            </p>
          )}
          <Link
            href="/profile/edit"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={ITEM}
          >
            <UserRound size={17} className="text-subtle" aria-hidden />
            View profile
          </Link>
          <div className="border-line my-1 border-t" />
          <SignOutButton className={ITEM}>
            <LogOut size={17} className="text-subtle" aria-hidden />
            Sign out
          </SignOutButton>
        </div>
      )}
    </div>
  );
}
