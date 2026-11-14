"use client";

import { useTransition } from "react";
import Link from "@/components/ui/Link";
import { useRouter } from "next/navigation";
import { CloudOff } from "lucide-react";

/**
 * What a failed list or page shows in place of its content. Try again asks the
 * server for fresh data (router.refresh) and then clears the error, the order
 * Next.js recommends; reset() alone would only re-render the same failed result.
 */
export default function SectionError({
  what = "this",
  reset,
  showHome = false,
}: {
  /** "jobs", "your applications"... read as "Couldn't load {what}". */
  what?: string;
  reset: () => void;
  showHome?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="alert"
      className="border-line bg-surface mt-6 rounded-2xl border px-5 py-8 text-center"
    >
      <span className="bg-danger-soft text-danger mx-auto grid h-12 w-12 place-items-center rounded-xl">
        <CloudOff size={22} aria-hidden />
      </span>
      <p className="text-fg mt-3 text-[17px] font-semibold">Couldn&apos;t load {what}</p>
      <p className="text-subtle mx-auto mt-1 max-w-sm text-[15px] leading-relaxed">
        Something went wrong on our side or with your connection. Try again in a moment.
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
          className="bg-fg text-canvas rounded-xl px-5 py-2.5 text-[15px] font-semibold transition disabled:opacity-60"
        >
          {pending ? "Trying…" : "Try again"}
        </button>
        {showHome && (
          <Link
            href="/"
            className="border-line text-fg rounded-xl border px-5 py-2.5 text-[15px] font-semibold"
          >
            Go home
          </Link>
        )}
      </div>
    </div>
  );
}
