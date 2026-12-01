"use client";

import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { signInHref } from "@/lib/auth/next-path";
import { setPendingSave, toggleSaved, useIsSaved } from "@/lib/saved-jobs";

type Props = { jobId: string; title: string; size?: "sm" | "lg" };

export default function SaveJobButton({ jobId, title, size = "sm" }: Props) {
  const saved = useIsSaved(jobId);
  const router = useRouter();

  async function onClick() {
    const result = await toggleSaved(jobId);
    if (result.needsSignIn) {
      // Saving needs an account: sign in, then the job is saved for them.
      setPendingSave(jobId);
      // Read the path at click time: usePathname during render would make every
      // page with a job card wait for the request instead of prerendering.
      router.push(signInHref(window.location.pathname || "/jobs"));
    }
  }

  return (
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
  );
}
