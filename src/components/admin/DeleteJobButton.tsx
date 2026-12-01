"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteJobAction } from "@/app/admin/actions";

export default function DeleteJobButton({
  id,
  title,
  applicantsCount,
}: {
  id: string;
  title: string;
  applicantsCount: number;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      const res = await deleteJobAction(id);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setConfirmOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setConfirmOpen(true);
        }}
        aria-label={`Delete ${title}`}
        className="border-line text-subtle hover:border-danger/40 hover:text-danger inline-flex items-center justify-center rounded-lg border px-2.5 py-1.5 text-sm font-medium transition-colors"
      >
        <Trash2 size={15} aria-hidden />
      </button>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`del-job-${id}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="border-line bg-surface w-full max-w-md rounded-2xl border p-5 shadow-2xl">
            <h2 id={`del-job-${id}`} className="text-fg text-lg font-bold">
              Delete job &ldquo;{title}&rdquo;?
            </h2>
            <p className="text-subtle mt-1.5 text-sm leading-relaxed">
              This permanently removes the job listing and saved bookmarks.
              {applicantsCount > 0
                ? ` Warning: ${applicantsCount.toLocaleString("en-IN")} candidate ${applicantsCount === 1 ? "application" : "applications"} linked to this job will also be deleted.`
                : ""}
            </p>
            {error && (
              <p role="alert" className="text-danger mt-2 text-xs font-medium">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmOpen(false)}
                className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleConfirm}
                className="bg-danger rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending ? "Deleting..." : "Delete job"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
