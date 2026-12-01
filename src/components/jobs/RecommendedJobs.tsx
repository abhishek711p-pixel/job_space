import Link from "@/components/ui/Link";
import { ArrowRight, FileText } from "lucide-react";
import JobCard from "@/components/jobs/JobCard";
import MatchCard from "@/components/jobs/MatchCard";
import type { SessionUser } from "@/lib/auth/session";
import { getRecommendations, listOtherJobs } from "@/lib/services/recommendations";

const PROFILE_HREF = "/profile/career";

const MATCH_LIMIT = 50;
const OTHER_LIMIT = 50;

function ResumePrompt({ className = "" }: { className?: string }) {
  return (
    <Link
      href={PROFILE_HREF}
      className={`border-line bg-surface hover:bg-canvas flex items-center gap-4 rounded-2xl border p-4 transition-colors ${className}`}
    >
      <span className="bg-accent-soft text-accent grid h-11 w-11 shrink-0 place-items-center rounded-xl">
        <FileText size={20} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-fg block text-[16px] font-semibold">
          Add your resume to see jobs picked for you
        </span>
        <span className="text-subtle block text-[14px]">
          We match your skills and experience with every open job.
        </span>
      </span>
      <ArrowRight size={18} className="text-subtle shrink-0" aria-hidden />
    </Link>
  );
}

/** Every open job that was not matched, newest first. */
async function OtherJobs({ exclude, title }: { exclude: string[]; title: string }) {
  const { items, hasMore } = await listOtherJobs(exclude, OTHER_LIMIT);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="other-jobs-title" className="mt-10">
      <h2 id="other-jobs-title" className="text-fg text-[20px] font-bold tracking-tight">
        {title}
      </h2>
      <ul className="mt-4 space-y-4">
        {items.map((job) => (
          <li key={job.id}>
            <JobCard job={job} />
          </li>
        ))}
      </ul>
      {hasMore && (
        <Link
          href="/jobs"
          className="text-accent mt-6 inline-flex items-center gap-1 text-[15px] font-semibold"
        >
          Browse all jobs
          <ArrowRight size={15} aria-hidden />
        </Link>
      )}
    </section>
  );
}

/**
 * /for-you: jobs matched to the resume on top, best match first, then every
 * other open job below them.
 */
export async function RecommendedList({ user }: { user: SessionUser }) {
  const recs = await getRecommendations(user, MATCH_LIMIT);

  if (recs.state === "needs-profile") {
    return (
      <>
        <ResumePrompt className="mt-6" />
        <OtherJobs exclude={[]} title="All jobs" />
      </>
    );
  }

  if (recs.items.length === 0) {
    return (
      <>
        <p className="border-line bg-surface text-subtle mt-6 rounded-2xl border p-4 text-[15px]">
          No close matches for your resume right now. Add more skills to{" "}
          <Link href={PROFILE_HREF} className="text-fg font-medium underline underline-offset-4">
            your profile
          </Link>{" "}
          to widen your matches.
        </p>
        <OtherJobs exclude={[]} title="All jobs" />
      </>
    );
  }

  return (
    <>
      <section aria-labelledby="matches-title" className="mt-6">
        <h2 id="matches-title" className="text-fg text-[20px] font-bold tracking-tight">
          Best matches for your resume
        </h2>
        <p className="text-subtle mt-1 text-[15px]">
          Matched on {recs.skills.slice(0, 4).join(", ")}
          {recs.skills.length > 4 ? ` and ${recs.skills.length - 4} more skills` : ""}.{" "}
          <Link href={PROFILE_HREF} className="text-fg font-medium underline underline-offset-4">
            Update your profile
          </Link>
        </p>
        <ul className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {recs.items.map((item) => (
            <li key={item.job.id}>
              <MatchCard item={item} />
            </li>
          ))}
        </ul>
      </section>
      <OtherJobs exclude={recs.items.map((item) => item.job.id)} title="More jobs" />
    </>
  );
}

/** The strip on top of /jobs for a signed-in learner. Hidden while a search or filter is on. */
export async function RecommendedStrip({ user }: { user: SessionUser }) {
  const recs = await getRecommendations(user, 6);

  if (recs.state === "needs-profile") return <ResumePrompt className="mb-6" />;

  if (recs.items.length === 0) return null;

  return (
    <section aria-labelledby="picks-title" className="mb-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h2 id="picks-title" className="text-fg text-[20px] font-bold tracking-tight">
            Picked for you
          </h2>
          <p className="text-subtle mt-0.5 truncate text-[14px]">
            From your resume: {recs.skills.slice(0, 4).join(", ")}
            {recs.skills.length > 4 ? ` +${recs.skills.length - 4} more` : ""}
          </p>
        </div>
        <Link
          href="/for-you"
          className="text-accent inline-flex shrink-0 items-center gap-1 text-[15px] font-semibold"
        >
          See all
          <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
        {recs.items.slice(0, 3).map((item, i) => (
          <li
            key={item.job.id}
            className={`w-[85%] shrink-0 snap-start md:w-auto ${i === 2 ? "md:hidden lg:block" : ""}`}
          >
            <MatchCard item={item} />
          </li>
        ))}
      </ul>
      <p className="text-subtle mt-6 text-[13px] font-semibold tracking-wide uppercase">All jobs</p>
    </section>
  );
}
