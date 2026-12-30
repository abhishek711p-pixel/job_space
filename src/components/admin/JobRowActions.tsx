"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import type { JobStatusValue } from "@/lib/constants";
import { deleteJobAction, setJobStatusAction } from "@/app/admin/actions";

export default function JobRowActions({
  id,
  title,
  applicantsCount,
  editHref,
  status,
}: {
  id: string;
  title: string;
  applicantsCount: number;
  editHref: string;
  status: JobStatusValue;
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
      <div className="flex flex-col items-end gap-1">
        <Dropdown
          value=""
          label={`Actions for ${title}`}
          icon={MoreHorizontal}
          align="right"
          options={[
            { value: "", label: pending ? "Saving…" : "Actions" },
            { value: "edit", label: "Edit job" },
            { value: "status", label: status === "PUBLISHED" ? "Close listing" : "Publish listing" },
            { value: "delete", label: "Delete job" },
          ]}
          onChange={(value) => {
            if (pending) return;
            setError(null);
            if (value === "edit") router.push(editHref);
            if (value === "delete") setConfirmOpen(true);
            if (value === "status") {
              startTransition(async () => {
                try {
                  const message = await setJobStatusAction(id, status === "PUBLISHED" ? "CLOSED" : "PUBLISHED");
                  setError(message);
                  if (message) return;
                  router.refresh();
                } catch {
                  setError("Could not update this job. Please try again.");
                }
              });
            }
          }}
        />
        {error && !confirmOpen && <p role="alert" className="text-danger text-xs">{error}</p>}
      </div>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`del-job-${id}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="border-line bg-surface w-full max-w-md rounded-lg border p-5 shadow-2xl">
            <h2 id={`del-job-${id}`} className="text-fg text-lg font-bold">
              Delete job &ldquo;{title}&rdquo;?
            </h2>
            <p className="text-subtle mt-1.5 text-sm leading-relaxed">
              Listings with application or qualification history are closed and retained. Other listings and bookmarks are deleted.
              {applicantsCount > 0
                ? ` ${applicantsCount.toLocaleString("en-IN")} candidate ${applicantsCount === 1 ? "application" : "applications"} linked to this job will be retained.`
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
