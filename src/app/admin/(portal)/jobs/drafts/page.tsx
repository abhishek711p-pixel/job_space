import Link from "@/components/ui/Link";
import { Suspense } from "react";
import { connection } from "next/server";
import { FileText, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { prisma } from "@/lib/db";
import SavedDraftActions from "@/components/admin/SavedDraftActions";

export default function SavedDraftsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-fg text-2xl font-semibold">Saved drafts</h1>
        <Link href="/admin/jobs/new" className="bg-fg text-canvas flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"><Plus size={18} /> New job</Link>
      </div>
      <Suspense fallback={<div className="bg-line mt-6 h-24 animate-pulse rounded-xl" />}>
        <DraftList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function DraftList({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await connection();
  await requireAdmin("/admin/jobs/drafts");
  const [drafts, params] = await Promise.all([
    prisma.adminJobDraft.findMany({ orderBy: [{ updatedAt: "desc" }, { id: "asc" }], select: { id: true, title: true, updatedAt: true } }),
    searchParams,
  ]);
  return (
    <div className="mt-6 space-y-4">
      {params.saved && <p role="status" className="bg-success-soft text-success rounded-xl p-3 text-sm font-medium">Job draft saved.</p>}
      {drafts.length ? (
        <ul className="border-line bg-surface divide-line divide-y rounded-xl border">
          {drafts.map((draft) => (
            <li key={draft.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <Link href={`/admin/jobs/drafts/${draft.id}/edit`} className="text-fg flex min-w-0 flex-1 items-center gap-3 font-semibold"><FileText size={18} className="shrink-0" /><span className="break-words">{draft.title}</span></Link>
              <SavedDraftActions id={draft.id} title={draft.title} />
            </li>
          ))}
        </ul>
      ) : <p className="border-line bg-surface text-subtle rounded-xl border p-6">No saved drafts yet.</p>}
      <Link href="/admin/jobs?status=DRAFT" className="text-subtle text-sm underline underline-offset-4">View existing job drafts</Link>
    </div>
  );
}
