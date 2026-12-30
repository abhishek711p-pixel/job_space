"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setJobStatusAction } from "@/app/admin/actions";
import type { JobStatusValue } from "@/lib/constants";

export default function StatusToggleButton({ id, status }: { id: string; status: JobStatusValue }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const next = status === "PUBLISHED" ? "CLOSED" : "PUBLISHED";
  const label = pending ? "Saving..." : next === "CLOSED" ? "Close" : "Publish";

  return (
    <>
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const message = await setJobStatusAction(id, next);
          setError(message);
          if (message) return;
          router.refresh();
        });
      }}
      className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50"
    >
      {label}
    </button>
    {error && <span role="alert" className="text-danger text-xs">{error}</span>}
    </>
  );
}
