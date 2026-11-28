"use client";

import { useEffect, useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Bookmark, X } from "lucide-react";
import Link from "@/components/ui/Link";
import { signInHref } from "@/lib/auth/next-path";
import { toggleSaved, useIsSaved } from "@/lib/saved-jobs";

type Props = { jobId: string; title: string; size?: "sm" | "lg" };

// One "Save & sign in" prompt on screen at a time, owned by the button that raised it.
let nudgeOwner: string | null = null;
const nudgeListeners = new Set<() => void>();
function setNudgeOwner(owner: string | null) {
  nudgeOwner = owner;
  nudgeListeners.forEach((l) => l());
}
function subscribeNudge(l: () => void) {
  nudgeListeners.add(l);
  return () => nudgeListeners.delete(l);
}

export default function SaveJobButton({ jobId, title, size = "sm" }: Props) {
  const saved = useIsSaved(jobId);
  const id = useId();
  const owner = useSyncExternalStore(
    subscribeNudge,
    () => nudgeOwner,
    () => null,
  );
  const showNudge = owner === id;

  async function onClick() {
    const result = await toggleSaved(jobId);
    if (result.saved && result.signedIn === false) setNudgeOwner(id);
    else if (nudgeOwner === id) setNudgeOwner(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${title} from saved jobs` : `Save ${title}`}
        className={
          size === "lg"
            ? "border-line bg-surface text-fg hover:bg-canvas grid h-13 w-13 shrink-0 place-items-center rounded-2xl border transition-colors"
            : "text-subtle hover:bg-canvas hover:text-fg relative z-10 grid h-9 w-9 place-items-center rounded-full transition-colors"
        }
      >
        <Bookmark
          size={size === "lg" ? 20 : 18}
          aria-hidden
          className={saved ? "fill-accent text-accent" : undefined}
        />
      </button>
      {showNudge && <SaveNudge />}
    </>
  );
}

function closeNudge() {
  setNudgeOwner(null);
}

/** Shown after a guest saves: the job is kept on this device until they sign in. */
function SaveNudge() {
  const pathname = usePathname();

  useEffect(() => {
    const timer = window.setTimeout(closeNudge, 8000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeNudge();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return createPortal(
    <div
      role="status"
      className="border-line bg-surface fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border p-3 pl-4 shadow-lg lg:bottom-6"
    >
      <p className="text-fg min-w-0 flex-1 text-[15px] leading-snug">
        Saved on this device.
        <span className="text-subtle block text-sm">Sign in to keep it on every device.</span>
      </p>
      <Link
        href={signInHref(pathname || "/saved")}
        onClick={closeNudge}
        className="bg-fg text-canvas shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold"
      >
        Save &amp; sign in
      </Link>
      <button
        type="button"
        onClick={closeNudge}
        aria-label="Close"
        className="text-subtle hover:text-fg grid h-8 w-8 shrink-0 place-items-center rounded-full"
      >
        <X size={16} aria-hidden />
      </button>
    </div>,
    document.body,
  );
}
