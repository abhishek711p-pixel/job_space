"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setJobStatusAction } from "@/app/admin/actions";
import type { JobStatusValue } from "@/lib/constants";

export default function StatusToggleButton({ id, status }: { id: string; status: JobStatusValue }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = status === "PUBLISHED" ? "CLOSED" : "PUBLISHED";
  const label = pending ? "Saving..." : next === "CLOSED" ? "Close" : "Publish";

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          await setJobStatusAction(id, next);
          router.refresh();
        });
      }}
      className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50"
    >
      {label}
    </button>
  );
}
