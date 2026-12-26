import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import JobForm from "@/components/admin/JobForm";
import { createJobAction } from "@/app/admin/actions";
import { getCategoryOptions } from "@/lib/services/admin-jobs";
import { activeCentres } from "@/lib/services/centres";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { listLineupxAssessmentOptions } from "@/lib/services/lineupx-rounds";

const DEFAULTS: Record<string, string> = {
  logoColor: "#2A2E33",
  verified: "on",
  workMode: "ON_SITE",
  type: "FULL_TIME",
  level: "1",
  expMin: "0",
  expMax: "0",
  audience: "PUBLIC",
  roundMode: "ONLINE",
  applicationMode: "IN_PORTAL",
};

export default function NewJobPage() {
  return (
    <div className="w-full max-w-5xl">
      <Link
        href="/admin/jobs"
        className="text-subtle hover:text-fg hidden items-center gap-1.5 text-sm font-medium md:inline-flex"
      >
        <ArrowLeft size={16} aria-hidden />
        Back
      </Link>
      <h1 className="text-fg text-2xl font-bold tracking-tight md:mt-3 md:text-3xl">Post a job</h1>
      <p className="text-subtle mt-1 text-[15px]">
        It goes live on the site as soon as you publish.
      </p>

      <div className="mt-6">
        <Suspense fallback={<div className="bg-line h-96 animate-pulse rounded-lg" />}>
          <NewJobForm />
        </Suspense>
      </div>
    </div>
  );
}

async function NewJobForm() {
  await connection();
  await requireAdmin("/admin/jobs/new");
  const [categories, centres, cms, lineupx] = await Promise.all([
    getCategoryOptions(),
    activeCentres(),
    getPublishedCmsConfig(),
    listLineupxAssessmentOptions({ fresh: true }),
  ]);
  return (
    <JobForm
      mode="create"
      action={createJobAction}
      categories={categories}
      centres={centres}
      assessments={lineupx.assessments}
      assessmentsAvailable={lineupx.available}
      initialValues={DEFAULTS}
      levels={cms.levels}
    />
  );
}
