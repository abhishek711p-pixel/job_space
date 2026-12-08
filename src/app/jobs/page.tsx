import { Suspense } from "react";
import type { Metadata } from "next";
import SiteHeader from "@/components/layout/SiteHeader";
import BackButton from "@/components/ui/BackButton";
import BottomNav from "@/components/layout/BottomNav";
import JobsToolbar from "@/components/jobs/list/JobsToolbar";
import JobsList from "@/components/jobs/list/JobsList";
import FilterSidebar from "@/components/jobs/list/FilterSidebar";
import Link from "@/components/ui/Link";
import { JobsNavProvider } from "@/components/jobs/list/JobsNav";
import { filtersQuery, pickFilters } from "@/lib/jobs/list-params";
import { parseListQuery } from "@/lib/jobs/list-query";
import { listJobsCached } from "@/lib/services/jobs";
import { getJobFilterOptions } from "@/lib/services/job-filters";
import SectionBoundary from "@/components/feedback/SectionBoundary";
import { RecommendedStrip } from "@/components/jobs/RecommendedJobs";
import { getSessionUser } from "@/lib/auth/session";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export const metadata: Metadata = {
  title: "Jobs | Job Space by PW Skills",
  description:
    "Browse verified jobs and internships. Salary and the qualification round shown upfront.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function JobsResults({ searchParams }: { searchParams: SearchParams }) {
  const [{ query, filters }, cms] = await Promise.all([
    Promise.resolve(parseListQuery(pickFilters(await searchParams))),
    getPublishedCmsConfig(),
  ]);
  const [result, options] = await Promise.all([listJobsCached(query), getJobFilterOptions()]);
  const queryKey = filtersQuery(filters);

  return (
    <JobsNavProvider filters={filters}>
      <div className="lg:grid lg:grid-cols-[272px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <FilterSidebar
          categories={options.categories}
          salarySteps={cms.rules.salaryFilterStepsLpa}
        />
        <div className="min-w-0">
          <JobsToolbar
            cities={options.cities}
            categories={options.categories}
            salarySteps={cms.rules.salaryFilterStepsLpa}
          />
          <JobsList
            key={queryKey}
            initial={result}
            queryKey={queryKey}
            levels={cms.levels}
            jobsCopy={cms.content.jobs}
            heroCopy={cms.content.hero}
          />
        </div>
      </div>
    </JobsNavProvider>
  );
}

async function JobsIntro() {
  const cms = await getPublishedCmsConfig();
  return (
    <>
      <h1 className="text-fg text-[44px] leading-tight font-bold tracking-[-0.035em] lg:text-[56px]">
        {cms.content.jobs.jobsPageTitle}
      </h1>
      <p className="text-subtle mt-2 text-[16px]">{cms.content.jobs.jobsPageSubtitle}</p>
    </>
  );
}

/** Jobs matched to the learner's resume, above the full list. Only on the unfiltered list. */
async function ForYou({ searchParams }: { searchParams: SearchParams }) {
  const filters = pickFilters(await searchParams);
  if (Object.keys(filters).length > 0) return null;
  const user = await getSessionUser();
  if (!user) return null;
  return <RecommendedStrip user={user} />;
}

function CardSkeleton() {
  return (
    <div className="border-line bg-surface rounded-2xl border">
      <div className="p-4">
        <div className="flex gap-3">
          <div className="bg-line h-12 w-12 rounded-xl" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="bg-line h-4 w-2/3 rounded" />
            <div className="bg-line h-3.5 w-1/3 rounded" />
          </div>
        </div>
        <div className="bg-line mt-5 h-6 w-1/3 rounded" />
        <div className="bg-line mt-3 h-3.5 w-3/4 rounded" />
        <div className="bg-line mt-3 h-3.5 w-1/2 rounded" />
      </div>
      <div className="border-line bg-canvas h-16 rounded-b-2xl border-t" />
    </div>
  );
}

function JobsSkeleton() {
  return (
    <div className="animate-pulse pt-2" aria-busy="true" aria-label="Loading jobs">
      <div className="flex gap-3">
        <div className="border-line bg-surface h-[3.75rem] flex-1 rounded-2xl border" />
        <div className="border-line bg-surface h-[3.75rem] w-[3.75rem] rounded-2xl border" />
      </div>
      <div className="mt-4 flex gap-2.5">
        <div className="bg-line h-10 w-24 rounded-full" />
        <div className="bg-line h-10 w-28 rounded-full" />
        <div className="bg-line h-10 w-24 rounded-full" />
      </div>
      <div className="bg-line mt-6 h-4 w-20 rounded" />
      <div className="mt-4 flex flex-col gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}

export default function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 pb-28 md:max-w-3xl md:px-6 md:pb-16 lg:max-w-6xl lg:pb-20">
        <div className="hidden md:block md:pt-6">
          <BackButton className="h-9" />
        </div>
        <div className="hidden md:block md:pt-4 md:pb-5">
          <JobsIntro />
          <nav aria-label="Job lists" className="mt-6 flex gap-2">
            <Link
              href="/jobs"
              aria-current="page"
              className="bg-fg text-canvas rounded-full px-4 py-1.5 text-[14px] font-semibold"
            >
              All jobs
            </Link>
            <Link
              href="/for-you"
              className="border-line bg-surface text-subtle hover:text-fg rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors"
            >
              For you
            </Link>
            <Link
              href="/saved"
              className="border-line bg-surface text-subtle hover:text-fg rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors"
            >
              Saved
            </Link>
          </nav>
        </div>
        <h1 className="sr-only md:hidden">Jobs</h1>
        <Suspense fallback={null}>
          <SectionBoundary what="jobs picked for you">
            <ForYou searchParams={searchParams} />
          </SectionBoundary>
        </Suspense>
        <Suspense fallback={<JobsSkeleton />}>
          <SectionBoundary what="jobs">
            <JobsResults searchParams={searchParams} />
          </SectionBoundary>
        </Suspense>
      </main>
      <BottomNav />
    </>
  );
}
