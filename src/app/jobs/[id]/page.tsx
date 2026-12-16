import { jobPath, withQuery } from "@/lib/jobs/paths";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import SiteHeader from "@/components/layout/SiteHeader";
import Footer from "@/components/layout/Footer";
import JobDetail from "@/components/jobs/JobDetail";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { getJobDetail } from "@/lib/services/job-detail";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const detail = await getJobDetail(id);
  if (!detail) return { title: "Job not found · Job Space" };

  const { job } = detail;
  const title = `${job.title} at ${job.company.name} · Job Space`;
  return {
    title,
    description: job.summary,
    openGraph: { title, description: job.summary, type: "website" },
    alternates: { canonical: jobPath(job) },
  };
}

export default function JobPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<JobDetailSkeleton />}>
        <JobDetailLoader params={params} searchParams={searchParams} />
      </Suspense>
      <Footer reserveBottomBar />
    </>
  );
}

async function JobDetailLoader({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const [detail, cms] = await Promise.all([getJobDetail(id), getPublishedCmsConfig()]);
  if (!detail) notFound();
  if (detail.job.slug && id !== detail.job.slug)
    permanentRedirect(withQuery(jobPath(detail.job), await searchParams));
  return <JobDetail detail={detail} cms={cms} />;
}

function JobDetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-2xl animate-pulse px-4 pt-4 pb-14 md:max-w-3xl md:px-6 lg:max-w-6xl lg:pt-8"
      aria-busy="true"
      aria-label="Loading job"
    >
      <div className="bg-line h-5 w-24 rounded" />
      <div className="mt-6 flex gap-4">
        <div className="bg-line h-14 w-14 rounded-2xl" />
        <div className="flex-1 space-y-3">
          <div className="bg-line h-8 w-3/4 rounded-lg" />
          <div className="bg-line h-5 w-1/2 rounded" />
          <div className="bg-line h-5 w-1/3 rounded" />
        </div>
      </div>
      <div className="bg-line mt-8 h-72 rounded-2xl" />
      <div className="bg-line mt-6 h-40 rounded-2xl" />
    </div>
  );
}
