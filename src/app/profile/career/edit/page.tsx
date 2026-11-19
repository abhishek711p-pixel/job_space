import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplySteps from "@/components/apply/ApplySteps";
import ProfileForm from "@/components/apply/ProfileForm";
import { requireUser } from "@/lib/auth/session";
import { safeNextPath, signInHref } from "@/lib/auth/next-path";
import { formatPhone } from "@/lib/auth/phone";
import { getProfileState } from "@/lib/services/profile";
import { getProfileOptions } from "@/lib/services/profile-options";
import { formatIstDate } from "@/lib/qualify/rules";

export const metadata: Metadata = { title: "Career profile | Job Space", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const FROM = ["resume", "linkedin", "manual", "edit"] as const;

async function CareerEdit({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const from = FROM.find((f) => f === sp.from) ?? "manual";
  const next = safeNextPath(sp.next, "/profile");
  // First sign in: profile, then booking. Shown as the same 5 steps as applying.
  const onboarding = next.startsWith("/qualify/book");
  const here = `/profile/career/edit?from=${from}&next=${encodeURIComponent(next)}`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));
  const [state, options] = await Promise.all([getProfileState(user), getProfileOptions()]);

  return (
    <>
      {!user.profileDone ? (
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
          className="text-subtle hover:text-fg mt-4 inline-flex items-center gap-1.5 text-[15px] font-medium"
        >
          <ArrowLeft size={16} aria-hidden />
          Me
        </Link>
      )}
      <ProfileForm
        doneHref={next}
        uploadHref={`/profile/career?start=1&next=${encodeURIComponent(next)}`}
        companyName="Employers"
        jobSkills={[]}
        roleOptions={options.roles}
        skillOptions={options.skills}
        initial={state.draft}
        phone={formatPhone(user.phone)}
        from={from}
        resumeName={state.resumeName}
        resumeUploaded={state.resumeUploadedAt ? formatIstDate(state.resumeUploadedAt) : null}
        hasResume={state.hasResume}
      />
    </>
  );
}

export default function CareerEditPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ApplyShell aside={<FlowAside kind="profile" searchParams={searchParams} />}>
      <CareerEdit searchParams={searchParams} />
    </ApplyShell>
  );
}
