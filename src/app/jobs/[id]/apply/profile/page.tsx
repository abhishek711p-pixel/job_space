import { jobPath, withQuery } from "@/lib/jobs/paths";
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import ProfileForm from "@/components/apply/ProfileForm";
import ApplySteps from "@/components/apply/ApplySteps";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { formatPhone } from "@/lib/auth/phone";
import { getApplyJob } from "@/lib/services/apply-job";
import { getQualifyState } from "@/lib/services/qualify";
import { getProfileState } from "@/lib/services/profile";
import { getProfileOptions } from "@/lib/services/profile-options";
import { formatIstDate } from "@/lib/qualify/rules";
import { readCheckParam } from "@/lib/resume/check";

export const metadata: Metadata = { title: "Your profile | Job Space", robots: { index: false } };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const FROM = ["resume", "linkedin", "manual", "edit"] as const;

async function Profile({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const job = await getApplyJob(id);
  if (!job) notFound();
  if (job.slug && id !== job.slug)
    permanentRedirect(withQuery(`${jobPath(job)}/apply/profile`, await searchParams));
  const sp = await searchParams;
  const raw = sp.from;
  if (raw === "edit" || raw === "manual") redirect(`/jobs/${id}/apply/profile`);
  const rawFrom = FROM.find((f) => f === raw);
  const here =
    rawFrom === "resume" || rawFrom === "linkedin"
      ? `/jobs/${id}/apply/profile?from=${rawFrom}`
      : `/jobs/${id}/apply/profile`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  const [state, options, qualification] = await Promise.all([
    getProfileState(user),
    getProfileOptions(),
    getQualifyState(user.id),
  ]);
  const from = rawFrom ?? (state.completedAt ? "edit" : "manual");

  return (
    <>
      <div className="pt-4">
        <ApplySteps current={2} jobId={job.slug || job.id} />
      </div>
      <ApplyJobCard job={job} />
      <ProfileForm
        forApply
        doneHref={`${jobPath(job)}/apply/ready`}
        uploadHref={`${jobPath(job)}/apply?start=1`}
        companyName={job.companyName}
        jobSkills={job.skills}
        passportSkills={qualification.passport?.skills ?? null}
        roleOptions={options.roles}
        skillOptions={options.skills}
        initial={state.draft}
        phone={user.phone ? formatPhone(user.phone) : ""}
        from={from}
        resumeName={state.resumeName}
        resumeUploaded={state.resumeUploadedAt ? formatIstDate(state.resumeUploadedAt) : null}
        hasResume={state.hasResume}
        check={rawFrom === "resume" || rawFrom === "linkedin" ? readCheckParam(sp.check) : []}
      />
    </>
  );
}

export default function ProfilePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <ApplyShell
      aside={<FlowAside kind="profile" params={params} />}
      backTo={params.then(({ id }) => `/jobs/${id}`)}
    >
      <Profile params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
