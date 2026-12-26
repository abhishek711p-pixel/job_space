"use client";

import Link from "@/components/ui/Link";
import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { deleteSavedJobDraftAction } from "@/app/admin/actions";

export default function SavedDraftActions({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  function remove() {
    if (!window.confirm(`Delete draft "${title}"?`)) return;
    startTransition(async () => {
      try {
        await deleteSavedJobDraftAction(id);
        if (window.location.pathname.includes(`/drafts/${id}/`)) router.push("/admin/jobs/drafts");
        router.refresh();
      } catch { setError("Could not delete draft."); }
    });
  }
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
      <Link href={`/admin/jobs/drafts/${id}/edit`} aria-label={`Edit ${title}`} title="Edit draft" className="text-subtle hover:text-fg flex items-center gap-1 rounded-lg p-2"><Pencil size={15} /><span className="text-sm">Edit</span></Link>
      <button type="button" disabled={pending} onClick={remove} aria-label={`Delete ${title}`} title="Delete draft" className="text-danger flex items-center gap-1 rounded-lg p-2 disabled:opacity-50"><Trash2 size={15} /><span className="text-sm">Delete</span></button>
      {error && <p role="alert" className="text-danger text-xs">{error}</p>}
    </div>
  );
}
