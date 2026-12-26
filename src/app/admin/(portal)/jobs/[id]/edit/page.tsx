import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import JobForm from "@/components/admin/JobForm";
import { updateJobAction } from "@/app/admin/actions";
import { getCategoryOptions } from "@/lib/services/admin-jobs";
import { getJobById } from "@/lib/services/jobs";
import { jobToFormValues } from "@/lib/admin/job-form";
import { activeCentres, jobCentreIds } from "@/lib/services/centres";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { listLineupxAssessmentOptions } from "@/lib/services/lineupx-rounds";

type Params = Promise<{ id: string }>;

export default function EditJobPage({ params }: { params: Params }) {
  return (
    <div className="w-full max-w-5xl">
      <Link
        href="/admin/jobs"
        className="text-subtle hover:text-fg hidden items-center gap-1.5 text-sm font-medium md:inline-flex"
      >
        <ArrowLeft size={16} aria-hidden />
        Back
      </Link>
      <h1 className="text-fg text-2xl font-bold tracking-tight md:mt-3 md:text-3xl">Edit job</h1>
      <p className="text-subtle mt-1 text-[15px]">
        Changes go live on the site as soon as you save.
      </p>

      <div className="mt-6">
        <Suspense fallback={<div className="bg-line h-96 animate-pulse rounded-lg" />}>
          <EditJobForm params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function EditJobForm({ params }: { params: Params }) {
  await connection();
  await requireAdmin("/admin/jobs");
  const { id } = await params;
  const [job, categories, centres, cms, lineupx] = await Promise.all([
    getJobById(id, true),
    getCategoryOptions(),
    activeCentres(),
    getPublishedCmsConfig(),
    listLineupxAssessmentOptions({ fresh: true }),
  ]);
  if (!job) notFound();
  if (job.slug && id !== job.slug) permanentRedirect(`/admin/jobs/${job.slug}/edit`);
  const picked = await jobCentreIds(job.id);

  return (
    <JobForm
      mode="edit"
      jobId={job.id}
      action={updateJobAction.bind(null, job.id)}
      categories={categories}
      centres={centres}
      assessments={lineupx.assessments}
      assessmentsAvailable={lineupx.available}
      initialValues={{ ...jobToFormValues(job), centreIds: picked.join(",") }}
      levels={cms.levels}
    />
  );
}
