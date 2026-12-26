import Link from "@/components/ui/Link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import JobForm from "@/components/admin/JobForm";
import { submitSavedJobDraftAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { prisma } from "@/lib/db";
import { getCategoryOptions } from "@/lib/services/admin-jobs";
import { activeCentres } from "@/lib/services/centres";
import { getJobById } from "@/lib/services/jobs";
import { listLineupxAssessmentOptions } from "@/lib/services/lineupx-rounds";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export default function EditDraftPage({ params }: { params: Promise<{ id: string }> }) {
  return <div className="w-full max-w-5xl"><Link href="/admin/jobs/drafts" className="text-subtle text-sm font-medium">← Saved drafts</Link><Suspense fallback={<div className="bg-line mt-6 h-96 animate-pulse rounded-lg" />}><DraftForm params={params} /></Suspense></div>;
}

async function DraftForm({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireAdmin("/admin/jobs/drafts");
  const { id } = await params;
  const [draft, categories, centres, cms, assessmentOptions] = await Promise.all([
    prisma.adminJobDraft.findUnique({ where: { id } }), getCategoryOptions(), activeCentres(), getPublishedCmsConfig(), listLineupxAssessmentOptions({ fresh: true }),
  ]);
  if (!draft) notFound();
  const saved = draft.values && typeof draft.values === "object" && !Array.isArray(draft.values) ? Object.fromEntries(Object.entries(draft.values).filter((entry): entry is [string, string] => typeof entry[1] === "string")) : {};
  const existing = draft.jobId ? await getJobById(draft.jobId, true) : null;
  const logoUrl = draft.logoData && draft.logoMime ? `data:${draft.logoMime};base64,${Buffer.from(draft.logoData).toString("base64")}` : saved.removeLogo === "on" ? "" : existing?.company.logoUrl ?? "";
  const initialValues = { ...saved, logoUrl };
  return <><h1 className="text-fg mt-3 text-2xl font-bold break-words">{draft.title}</h1><div className="mt-6"><JobForm mode="create" draftId={draft.id} action={submitSavedJobDraftAction.bind(null, draft.id)} categories={categories} centres={centres} initialValues={initialValues} levels={cms.levels} assessments={assessmentOptions.assessments} assessmentsAvailable={assessmentOptions.available} /></div></>;
}
