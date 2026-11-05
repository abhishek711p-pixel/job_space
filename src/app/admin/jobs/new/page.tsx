import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import JobForm from "@/components/admin/JobForm";
import { createJobAction } from "@/app/admin/actions";
import { getCategoryOptions } from "@/lib/services/admin-jobs";

const DEFAULTS: Record<string, string> = {
  logoColor: "#2A2E33",
  verified: "on",
  workMode: "ON_SITE",
  type: "FULL_TIME",
  level: "1",
  expMin: "0",
  expMax: "0",
  audience: "PUBLIC",
  applicationMode: "IN_PORTAL",
};

export default function NewJobPage() {
  return (
    <>
      <Link href="/admin/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-subtle hover:text-fg">
        <ArrowLeft size={16} aria-hidden />
        All jobs
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-fg md:text-3xl">Post a job</h1>
      <p className="mt-1 text-[15px] text-subtle">It goes live on the site as soon as you publish.</p>

      <div className="mt-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line" />}>
          <NewJobForm />
        </Suspense>
      </div>
    </>
  );
}

async function NewJobForm() {
  await connection();
  const categories = await getCategoryOptions();
  return <JobForm mode="create" action={createJobAction} categories={categories} initialValues={DEFAULTS} />;
}
