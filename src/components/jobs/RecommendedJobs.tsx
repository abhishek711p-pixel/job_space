import Link from "@/components/ui/Link";
import { ArrowRight, FileText, Sparkles } from "lucide-react";
import EmptyState from "@/components/account/EmptyState";
import MatchCard from "@/components/jobs/MatchCard";
import type { SessionUser } from "@/lib/auth/session";
import { getRecommendations } from "@/lib/services/recommendations";

const PROFILE_HREF = "/profile/career";

/** The full list on /for-you. */
export async function RecommendedList({ user }: { user: SessionUser }) {
  const recs = await getRecommendations(user, 20);

  if (recs.state === "needs-profile") {
    return (
      <EmptyState
        icon={FileText}
        title="Add your resume to see jobs picked for you"
        body="We read your skills, experience and the role you want, then match you with open jobs. It takes a minute."
        action={{ href: PROFILE_HREF, label: "Add your resume" }}
      />
    );
  }

  if (recs.items.length === 0) {
    return (
      <EmptyState
        icon={Sparkles}
        title="No close matches right now"
        body="New jobs are added every week. Add more skills to your profile to widen your matches."
        action={{ href: "/jobs", label: "Browse all jobs" }}
      />
    );
  }

  return (
    <>
      <p className="text-subtle mt-1 text-[15px]">
        Matched on {recs.skills.slice(0, 4).join(", ")}
        {recs.skills.length > 4 ? ` and ${recs.skills.length - 4} more skills` : ""}.{" "}
        <Link href={PROFILE_HREF} className="text-fg font-medium underline underline-offset-4">
          Update your profile
        </Link>
      </p>
      <ul className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {recs.items.map((item) => (
          <li key={item.job.id}>
            <MatchCard item={item} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** The top three on the Overview page. */
export async function RecommendedPreview({ user }: { user: SessionUser }) {
  const recs = await getRecommendations(user, 3);

  return (
    <section aria-labelledby="for-you-title" className="mt-8">
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h2 id="for-you-title" className="text-fg text-[19px] font-bold tracking-tight">
          Jobs picked for you
        </h2>
        {recs.state === "ready" && recs.items.length > 0 && (
          <Link
            href="/for-you"
            className="text-accent inline-flex shrink-0 items-center gap-1 text-[15px] font-semibold"
          >
            See all
            <ArrowRight size={15} aria-hidden />
          </Link>
        )}
      </div>

      {recs.state === "needs-profile" ? (
        <Link
          href={PROFILE_HREF}
          className="border-line bg-surface hover:bg-canvas flex items-center gap-4 rounded-2xl border p-4 transition-colors"
        >
          <span className="bg-accent-soft text-accent grid h-11 w-11 shrink-0 place-items-center rounded-xl">
            <FileText size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-fg block text-[16px] font-semibold">Add your resume</span>
            <span className="text-subtle block text-[14px]">
              We match your skills and experience with open jobs.
            </span>
          </span>
          <ArrowRight size={18} className="text-subtle shrink-0" aria-hidden />
        </Link>
      ) : recs.items.length === 0 ? (
        <p className="border-line bg-surface text-subtle rounded-2xl border p-4 text-[15px]">
          No close matches right now. Add more skills to your profile, or{" "}
          <Link href="/jobs" className="text-fg font-medium underline underline-offset-4">
            browse all jobs
          </Link>
          .
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {recs.items.map((item) => (
            <li key={item.job.id}>
              <MatchCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The strip on top of /jobs for a signed-in learner. Hidden while a search or filter is on. */
export async function RecommendedStrip({ user }: { user: SessionUser }) {
  const recs = await getRecommendations(user, 6);

  if (recs.state === "needs-profile") {
    return (
      <Link
        href={PROFILE_HREF}
        className="border-line bg-surface hover:bg-canvas mb-6 flex items-center gap-4 rounded-2xl border p-4 transition-colors"
      >
        <span className="bg-accent-soft text-accent grid h-11 w-11 shrink-0 place-items-center rounded-xl">
          <Sparkles size={20} aria-hidden />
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

  if (recs.items.length === 0) return null;

  return (
    <section aria-labelledby="picks-title" className="mb-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="picks-title"
            className="text-fg flex items-center gap-2 text-[20px] font-bold tracking-tight"
          >
            <Sparkles size={18} className="text-accent shrink-0" aria-hidden />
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
