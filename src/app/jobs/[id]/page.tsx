import { Suspense } from "react";
import { jobSnippet } from "@/lib/jobs/seo";
import { jobPath, withQuery } from "@/lib/jobs/paths";
import type { Metadata } from "next";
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
  if (!detail) return { title: "Job not found Job Space" };

  const { job } = detail;
  const title = `${job.title} at ${job.company.name} Job Space`;
  const description = jobSnippet(job);
  return {
    title,
    description,
    openGraph: { title, description, type: "website", url: jobPath(job) },
    alternates: { canonical: jobPath(job) },
  };
}

export default function JobPage(props: { params: Params; searchParams: SearchParams }) {
  return (
    <Suspense fallback={null}>
      <JobPageContent {...props} />
    </Suspense>
  );
}

async function JobPageContent({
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
  return (
    <>
      <SiteHeader />
      <JobDetail detail={detail} cms={cms} />
      <Footer reserveBottomBar />
    </>
  );
}
