"use client";

import { useState, useTransition } from "react";
import { deleteLearnerAction } from "@/app/admin/learner-actions";

export default function DeleteLearnerButton({ id, label }: { id: string; label: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function remove() {
    if (!window.confirm(`Permanently delete ${label} and their Job Space database records? This cannot be undone.`)) return;
    setError("");
    startTransition(async () => {
      try {
        const result = await deleteLearnerAction(id);
        setError(result.error ?? "");
      } catch {
        setError("Could not confirm the deletion. Refresh the page before retrying.");
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        aria-label={`Delete ${label}`}
        className="border-line text-danger hover:bg-canvas whitespace-nowrap rounded-md border px-3 py-2 text-xs font-semibold disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && <p role="alert" className="text-danger mt-1 text-xs">{error}</p>}
    </div>
  );
}
