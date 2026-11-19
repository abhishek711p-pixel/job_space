import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplySteps from "@/components/apply/ApplySteps";
import BuildProfile from "@/components/apply/BuildProfile";
import { requireUser } from "@/lib/auth/session";
import { safeNextPath, signInHref } from "@/lib/auth/next-path";
import { isLearnerProfileComplete } from "@/lib/services/profile";

export const metadata: Metadata = { title: "Career profile | Job Space", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The profile builder outside a job: from Me, or before booking from Passport. */
async function Career({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next, "/profile");
  // First sign in: profile, then booking. Shown as the same 5 steps as applying.
  const onboarding = next.startsWith("/qualify/book");
  const here = `/profile/career?next=${encodeURIComponent(next)}`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  const editHref = `/profile/career/edit?next=${encodeURIComponent(next)}`;
  if (sp.start !== "1" && (await isLearnerProfileComplete(user.id))) {
    redirect(`${editHref}&from=edit`);
  }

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
      <BuildProfile profileHref={editHref} />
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
