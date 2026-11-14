import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import { Home, Hourglass } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import ApplySteps from "@/components/auth/ApplySteps";
import PassportCard from "@/components/passport/PassportCard";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { SAMPLE_PASSPORT } from "@/lib/passport/sample";
import { getApplyJob } from "@/lib/services/apply-job";
import { getBookingByCode } from "@/lib/services/qualify";
import { findCentre } from "@/lib/qualify/centres";
import { formatIstDay, formatIstTime, roundPhase, ROUND_FORMAT } from "@/lib/qualify/rules";

export const metadata: Metadata = { title: "Your result | Job Space", robots: { index: false } };

type Params = Promise<{ code: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Step 4. Until an admin declares the result: "yet to be announced" and a
 * preview of the passport. Once declared, the learner goes to their passport.
 */
async function Result({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { code } = await params;
  const rawJob = (await searchParams).job;
  const here = `/qualify/${code}/result`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  const booking = await getBookingByCode(user.id, code);
  if (!booking) notFound();

  const jobId = typeof rawJob === "string" ? rawJob : booking.jobId;
  if (booking.status === "CANCELLED") redirect(`/qualify/${booking.passCode}`);
  if (booking.status === "RESULT_DECLARED" || booking.status === "ABSENT") {
    // Applying to a job: the apply page checks the job against the new passport.
    redirect(booking.status === "RESULT_DECLARED" && jobId ? `/jobs/${jobId}/apply` : "/passport");
  }

  const job = jobId ? await getApplyJob(jobId) : null;
  const centre = findCentre(booking.centreId);
  const taken = roundPhase(booking.slotAt, booking.durationMin, new Date()) === "ended";
  const where = centre ? ` at ${centre.name}` : " online";

  return (
    <>
      <div className="pt-4">
        <ApplySteps current={4} />
      </div>
      {job && <ApplyJobCard job={job} />}

      <span className="bg-accent-soft text-accent mt-7 grid h-12 w-12 place-items-center rounded-2xl">
        <Hourglass size={22} aria-hidden />
      </span>
      <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
        Your results are yet to be announced
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {taken
          ? `You took the round on ${formatIstDay(booking.slotAt)}${where}.`
          : `Your round is on ${formatIstDay(booking.slotAt)}, ${formatIstTime(booking.slotAt)} IST${where}.`}{" "}
        Results come 3 to 5 working days after the round. Your passport is made from your score and
        stays valid for 3 months.
      </p>

      <div className="border-line bg-surface mt-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5">
        <span className="min-w-0">
          <span className="text-subtle block text-sm">{ROUND_FORMAT[booking.mode].title}</span>
          <span className="text-fg block font-mono text-[16px] font-bold tracking-wider">
            {booking.passCode}
          </span>
        </span>
        <Link
          href={`/qualify/${booking.passCode}${job ? `?job=${job.id}` : ""}`}
          className="text-accent shrink-0 text-[15px] font-semibold"
        >
          Booking pass
        </Link>
      </div>

      <section className="mt-8" aria-labelledby="preview-heading">
        <h2 id="preview-heading" className="text-fg text-[19px] font-bold">
          How your passport will look
        </h2>
        <p className="text-subtle mt-1 text-[15px]">
          A sample. Yours shows your own level, area scores and skills.
        </p>
        <div className="mx-auto mt-5 max-w-md pb-4">
          <PassportCard passport={SAMPLE_PASSPORT} sample />
        </div>
      </section>

      <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:static lg:mt-8 lg:rounded-2xl lg:border lg:pb-0">
        <div className="mx-auto max-w-2xl px-4 py-3 lg:max-w-none lg:px-5 lg:py-4">
          <Link
            href="/"
            className="bg-fg text-canvas flex h-12 items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold"
          >
            <Home size={18} aria-hidden />
            Go to home
          </Link>
        </div>
      </div>
    </>
  );
}

export default function ResultPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <ApplyShell aside={<FlowAside kind="result" params={params} searchParams={searchParams} />}>
      <Result params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
