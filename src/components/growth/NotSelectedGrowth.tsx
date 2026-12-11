import Link from "@/components/ui/Link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, MessageSquareText, X } from "lucide-react";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import type { NotSelectedView } from "@/lib/services/growth";
import { formatIstShortDate } from "@/lib/qualify/rules";
import { PW_SKILLS_CHECKED_ON } from "@/lib/growth/pwskills-courses";
import type { CourseMatch } from "@/lib/growth/plan";

const card = "border-line bg-surface rounded-2xl border";
const PROFILE_HREF = "/profile/career";

function Chip({ tone, children }: { tone: "have" | "gap" | "nice"; children: React.ReactNode }) {
  const cls =
    tone === "have"
      ? "bg-success-soft text-success"
      : tone === "gap"
        ? "border-line text-fg border border-dashed"
        : "bg-canvas text-subtle";
  return (
    <li
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13.5px] font-medium ${cls}`}
    >
      {tone === "have" && <Check size={13} strokeWidth={2.75} aria-hidden />}
      {children}
    </li>
  );
}

function SkillCompare({ view }: { view: NotSelectedView }) {
  const { plan, profile } = view;
  const listed = plan.matched.length + plan.notOnProfile.length;

  if (!plan.comparable) {
    return (
      <p className="text-subtle mt-3 text-[15px]">
        This job didn&rsquo;t list specific skills, so there is nothing to compare against your
        profile.
      </p>
    );
  }

  return (
    <>
      {listed > 0 && (
        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-3 text-[14px]">
            <span className="text-subtle">On your profile</span>
            <span className="text-fg font-semibold tabular-nums">
              {plan.matched.length} of {listed} listed skills
            </span>
          </div>
          <div className="bg-canvas mt-2 h-2 overflow-hidden rounded-full" aria-hidden>
            <span
              className="bg-success block h-full rounded-full"
              style={{ width: `${(plan.matched.length / listed) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="text-fg text-[14px] font-semibold">Already on your profile</h3>
          {plan.matched.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {plan.matched.map((s) => (
                <Chip key={s} tone="have">
                  {s}
                </Chip>
              ))}
            </ul>
          ) : (
            <p className="text-subtle mt-1.5 text-[14px]">
              None of this job&rsquo;s listed skills yet.
            </p>
          )}
        </div>
        <div>
          <h3 className="text-fg text-[14px] font-semibold">Not on your profile yet</h3>
          {plan.notOnProfile.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {plan.notOnProfile.map((s) => (
                <Chip key={s} tone="gap">
                  {s}
                </Chip>
              ))}
            </ul>
          ) : (
            <p className="text-subtle mt-1.5 text-[14px]">You list every skill this job named.</p>
          )}
        </div>
      </div>

      {plan.niceToHave.length > 0 && (
        <div className="mt-5">
          <h3 className="text-fg text-[14px] font-semibold">Good to have</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {plan.niceToHave.map((s) => (
              <Chip key={s} tone="nice">
                {s}
              </Chip>
            ))}
          </ul>
        </div>
      )}

      <p className="text-subtle mt-5 text-[13px] leading-relaxed">
        Compared from the skills this job listed and what is on your Job Space profile. A skill
        missing here may only be missing from your profile, and none of this is the company&rsquo;s
        reason.
        {!profile.hasSkills &&
          " Your profile has no skills yet, so everything shows as missing."}{" "}
        <Link href={PROFILE_HREF} className="text-fg font-medium underline underline-offset-4">
          Add skills you have
        </Link>
      </p>
    </>
  );
}

function CourseCard({ match }: { match: CourseMatch }) {
  const { course, covers } = match;
  const facts = [course.duration, course.mode, course.language].filter(Boolean).join(" · ");
  return (
    <li className={`${card} flex flex-col overflow-hidden`}>
      <div className="bg-canvas aspect-[16/7] overflow-hidden">
        {course.image ? (
          // A PW Skills course image: external, small, not worth the image optimiser.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-subtle grid h-full place-items-center text-[13px] font-semibold tracking-[0.12em] uppercase">
            PW Skills
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-fg text-[16px] leading-snug font-semibold">{course.name}</h3>
        {facts && <p className="text-subtle mt-1 text-[13px]">{facts}</p>}
        <p className="text-fg/80 mt-2 text-[14px] leading-relaxed">{course.about}</p>
        {covers.length > 0 && (
          <p className="text-subtle mt-3 text-[13px]">
            Covers <span className="text-fg font-medium">{covers.slice(0, 5).join(", ")}</span>
          </p>
        )}
        <a
          href={course.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent mt-auto inline-flex items-center gap-1 pt-4 text-[14.5px] font-semibold"
        >
          View course on PW Skills
          <ArrowUpRight size={15} aria-hidden />
        </a>
      </div>
    </li>
  );
}

function Roadmap({ view }: { view: NotSelectedView }) {
  const gaps = [...view.plan.notOnProfile, ...view.plan.niceToHave];
  const focus = gaps.slice(0, 2);
  const steps: { title: string; body: string; href?: string; cta?: string; external?: boolean }[] =
    [
      {
        title: "Pick what to build on",
        body:
          gaps.length > 0
            ? `Start with ${focus.join(" and ")}${gaps.length > 2 ? `, then the rest` : ""}.`
            : "Your profile already lists this job's skills. Go deeper in the ones you use least.",
      },
      {
        title: "Learn it properly",
        body:
          view.plan.courses.length > 0
            ? "One focused course beats several half-finished ones."
            : "Use a course, docs or a book you trust. Finish one before starting another.",
        href: view.plan.courses[0]?.course.url ?? "https://pwskills.com/",
        cta:
          view.plan.courses.length > 0
            ? "Open the course on PW Skills"
            : "Browse PW Skills courses",
        external: true,
      },
      {
        title: "Build one small project",
        body:
          focus.length > 0
            ? `Make something real with ${focus.join(" and ")}, and put it somewhere you can link to: GitHub, a portfolio or a short write-up.`
            : `Make something a ${view.job.title} would make, and put it somewhere you can link to: GitHub, a portfolio or a short write-up.`,
      },
      {
        title: "Update your profile",
        body: "Add the new skills and the project link. Employers see your profile when you apply.",
        href: PROFILE_HREF,
        cta: "Update profile",
      },
      {
        title: "Apply again",
        body: "Look for roles like this one, and apply when the skills are on your profile.",
        href: `/jobs?search=${encodeURIComponent(view.job.title)}`,
        cta: "Find similar jobs",
      },
    ];
  return (
    <ol className="mt-4 space-y-3">
      {steps.map((step, i) => (
        <li key={step.title} className={`${card} flex gap-4 p-4`}>
          <span className="bg-fg text-canvas grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] font-semibold">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-fg text-[15.5px] font-semibold">{step.title}</p>
            <p className="text-subtle mt-0.5 text-[14px] leading-relaxed">{step.body}</p>
            {step.href &&
              (step.external ? (
                <a
                  href={step.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent mt-1.5 inline-flex items-center gap-1 text-[14px] font-semibold"
                >
                  {step.cta}
                  <ArrowUpRight size={14} aria-hidden />
                </a>
              ) : (
                <Link
                  href={step.href}
                  className="text-accent mt-1.5 inline-flex items-center gap-1 text-[14px] font-semibold"
                >
                  {step.cta}
                  <ArrowRight size={14} aria-hidden />
                </Link>
              ))}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The "Not selected" page: what the job asked for, the learner's profile next to it, courses and a plan. */
export default function NotSelectedGrowth({ view, now }: { view: NotSelectedView; now: Date }) {
  const { job, plan } = view;

  return (
    <>
      <Link
        href="/applications"
        className="text-subtle hover:text-fg mt-2 inline-flex items-center gap-1.5 text-[14px] font-medium"
      >
        <ArrowLeft size={15} aria-hidden />
        Applications
      </Link>

      <div className={`${card} mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 p-4`}>
        <CompanyLogo name={job.companyName} color={job.logoColor} logoUrl={job.logoUrl} size={48} />
        <div className="min-w-0 flex-1 basis-52">
          <Link
            href={`/jobs/${job.id}`}
            className="text-fg block truncate text-[17px] font-semibold hover:underline"
          >
            {job.title}
          </Link>
          <p className="text-subtle truncate text-[14px]">
            {job.companyName}
            {job.category ? ` · ${job.category}` : ""}
          </p>
          <p className="text-subtle mt-0.5 text-[13px]">
            Applied {formatIstShortDate(view.appliedAt, now)}
            {view.decidedAt ? ` · Decided ${formatIstShortDate(view.decidedAt, now)}` : ""}
          </p>
        </div>
        <span className="bg-danger-soft text-danger inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold max-sm:ml-16">
          <X size={13} strokeWidth={2.75} aria-hidden />
          Not selected
        </span>
      </div>

      <h1 className="text-fg mt-8 text-[28px] leading-tight font-bold tracking-tight md:text-[34px]">
        This one didn&rsquo;t work out. The next one can.
      </h1>
      <p className="text-subtle mt-2 max-w-2xl text-[16px] leading-relaxed">
        The right role often takes more than one try. Here is what this job asked for next to your
        profile, and a short plan for the next application.
      </p>

      <section className={`${card} mt-6 flex gap-3 p-4`} aria-label="Feedback">
        <MessageSquareText size={20} className="text-subtle mt-0.5 shrink-0" aria-hidden />
        {view.feedback ? (
          <div className="min-w-0">
            <p className="text-subtle text-[13px] font-semibold">From {job.companyName}</p>
            <p className="text-fg mt-1 text-[15px] leading-relaxed [overflow-wrap:anywhere]">
              {view.feedback}
            </p>
          </div>
        ) : (
          <p className="text-fg text-[15px] leading-relaxed">
            {job.companyName} didn&rsquo;t share a reason for this decision. We won&rsquo;t guess
            one.
          </p>
        )}
      </section>

      <section className="mt-10" aria-labelledby="compare">
        <h2 id="compare" className="text-fg text-[20px] font-bold tracking-tight">
          This job against your profile
        </h2>
        <div className={`${card} mt-3 p-5`}>
          <SkillCompare view={view} />
        </div>
        {(!view.profile.hasResume || !view.profile.hasEducation) && (
          <p className="text-subtle mt-3 text-[14px]">
            Your profile is missing {!view.profile.hasResume ? "a resume" : ""}
            {!view.profile.hasResume && !view.profile.hasEducation ? " and " : ""}
            {!view.profile.hasEducation ? "education" : ""}.{" "}
            <Link href={PROFILE_HREF} className="text-fg font-medium underline underline-offset-4">
              Complete it
            </Link>{" "}
            so employers, and this comparison, see the full picture.
          </p>
        )}
      </section>

      <section id="courses" className="mt-10 scroll-mt-6" aria-labelledby="courses-heading">
        <h2 id="courses-heading" className="text-fg text-[20px] font-bold tracking-tight">
          Want to work on it now?
        </h2>
        <p className="text-subtle mt-1 text-[15px]">
          PW Skills courses that teach what this job asked for.
        </p>
        {plan.courses.length > 0 ? (
          <>
            <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {plan.courses.map((m) => (
                <CourseCard key={m.course.id} match={m} />
              ))}
            </ul>
            <p className="text-subtle mt-3 text-[12.5px]">
              Course details from pwskills.com, checked on {PW_SKILLS_CHECKED_ON}. Prices, plans and
              batch dates are on each course page.
            </p>
          </>
        ) : (
          <p className={`${card} text-fg mt-4 p-4 text-[15px] leading-relaxed`}>
            No PW Skills course matches this job&rsquo;s skills closely enough to recommend.{" "}
            <a
              href="https://pwskills.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent font-semibold"
            >
              Browse PW Skills
            </a>{" "}
            if you want to look yourself.
          </p>
        )}
      </section>

      <section className="mt-10" aria-labelledby="plan">
        <h2 id="plan" className="text-fg text-[20px] font-bold tracking-tight">
          Your next steps
        </h2>
        <Roadmap view={view} />
      </section>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/jobs"
          className="bg-fg text-canvas flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold"
        >
          Explore more jobs
          <ArrowRight size={18} aria-hidden />
        </Link>
        <Link
          href={PROFILE_HREF}
          className="border-line bg-surface text-fg flex h-12 flex-1 items-center justify-center rounded-2xl border text-[16px] font-semibold"
        >
          Update my profile
        </Link>
      </div>
    </>
  );
}
