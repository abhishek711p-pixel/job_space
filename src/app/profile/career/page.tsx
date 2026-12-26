import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplySteps from "@/components/apply/ApplySteps";
import BuildProfile from "@/components/apply/BuildProfile";
import ProfileForm from "@/components/apply/ProfileForm";
import { requireUser } from "@/lib/auth/session";
import { compactNextQuery, safeNextPath, signInHref } from "@/lib/auth/next-path";
import { formatPhone } from "@/lib/auth/phone";
import { getProfileState } from "@/lib/services/profile";
import { getProfileOptions } from "@/lib/services/profile-options";
import { formatIstDate } from "@/lib/qualify/rules";
import { readCheckParam } from "@/lib/resume/check";

export const metadata: Metadata = { title: "Career profile | Job Space", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const REVIEW_FROM = ["resume", "linkedin"] as const;

async function Career({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rawNext = safeNextPath(sp.next, "/profile");
  const rawReview = REVIEW_FROM.find((f) => f === sp.from);
  const nextQuery = compactNextQuery(rawNext, "/profile");
  const here = `/profile/career${nextQuery}`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  const start = sp.start === "1";
  const edit = sp.edit === "1" || sp.from === "manual" || sp.from === "edit";
  const done = user.profileDone;
  // Keep explicit post-save destinations (/passport, /qualify/book, or unfinished onboarding);
  // drop leftover redirect params once the user is already done.
  const keepNext =
    !done || rawNext === "/passport" || rawNext.startsWith("/qualify/book") ? rawNext : "/profile";
  const canonicalQuery = new URLSearchParams();
  if (rawReview) canonicalQuery.set("from", rawReview);
  if (start) canonicalQuery.set("start", "1");
  else if (edit && !done && !rawReview) canonicalQuery.set("edit", "1");
  if (keepNext !== "/profile") canonicalQuery.set("next", keepNext);
  const canonical = `/profile/career${canonicalQuery.size ? `?${canonicalQuery}` : ""}`;

  const hasStaleParam =
    sp.from === "edit" ||
    sp.from === "manual" ||
    (edit && done) ||
    sp.next === "/profile" ||
    (done && rawNext !== keepNext);
  if (hasStaleParam) redirect(canonical);

  const onboarding = keepNext.startsWith("/qualify/book");
  const topNav = !done ? (
    <p className="text-accent mt-5 text-sm font-semibold tracking-wide uppercase">
      Last step to finish signing up
    </p>
  ) : onboarding ? (
    <div className="pt-4">
      <ApplySteps current={2} />
    </div>
  ) : (
    <Link
      href="/profile"
      className="text-subtle hover:text-fg mt-4 hidden items-center gap-1.5 text-[15px] font-medium md:inline-flex"
    >
      <ArrowLeft size={16} aria-hidden />
      Back
    </Link>
  );

  const state = start ? null : await getProfileState(user);
  if (state && (done || rawReview || edit || state.hasResume)) {
    const options = await getProfileOptions();
    const from = rawReview ?? (state.completedAt ? "edit" : "manual");
    const uploadQuery = compactNextQuery(keepNext, "/profile");
    const uploadHref = uploadQuery
      ? `/profile/career?start=1&${uploadQuery.slice(1)}`
      : "/profile/career?start=1";

    return (
      <>
        {topNav}
        <ProfileForm
          doneHref={keepNext}
          uploadHref={uploadHref}
          companyName="Employers"
          jobSkills={[]}
          roleOptions={options.roles}
          skillOptions={options.skills}
          initial={state.draft}
          phone={user.phone ? formatPhone(user.phone) : ""}
          from={from}
          resumeName={state.resumeName}
          resumeUploaded={state.resumeUploadedAt ? formatIstDate(state.resumeUploadedAt) : null}
          hasResume={state.hasResume}
          check={rawReview ? readCheckParam(sp.check) : []}
        />
      </>
    );
  }

  const manualHref = `/profile/career${compactNextQuery(keepNext, "/profile")}`;
  return (
    <>
      {topNav}
      <BuildProfile profileHref={manualHref} />
    </>
  );
}

export default function CareerPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ApplyShell aside={<FlowAside kind="profile" searchParams={searchParams} />}>
      <Career searchParams={searchParams} />
    </ApplyShell>
  );
}
