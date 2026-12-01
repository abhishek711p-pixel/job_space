import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import JobForm from "@/components/admin/JobForm";
import { updateJobAction } from "@/app/admin/actions";
import { getCategoryOptions } from "@/lib/services/admin-jobs";
import { getJobById } from "@/lib/services/jobs";
import { jobToFormValues } from "@/lib/admin/job-form";
import { activeCentres, jobCentreIds } from "@/lib/services/centres";

type Params = Promise<{ id: string }>;

export default function EditJobPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto w-full max-w-[820px]">
      <Link
        href="/admin/jobs"
        className="text-subtle hover:text-fg inline-flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft size={16} aria-hidden />
        All jobs
      </Link>
      <h1 className="text-fg mt-3 text-2xl font-bold tracking-tight md:text-3xl">Edit job</h1>
      <p className="text-subtle mt-1 text-[15px]">
        Changes go live on the site as soon as you save.
      </p>

      <div className="mt-6">
        <Suspense fallback={<div className="bg-line h-96 animate-pulse rounded-2xl" />}>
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
  const [job, categories, centres, picked] = await Promise.all([
    getJobById(id, true),
    getCategoryOptions(),
    activeCentres(),
    jobCentreIds(id),
  ]);
  if (!job) notFound();

  return (
    <JobForm
      mode="edit"
      jobId={job.id}
      action={updateJobAction.bind(null, job.id)}
      categories={categories}
      centres={centres}
      initialValues={{ ...jobToFormValues(job), centreIds: picked.join(",") }}
    />
  );
}
