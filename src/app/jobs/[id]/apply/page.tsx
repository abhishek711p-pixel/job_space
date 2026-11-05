import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Hammer } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import ApplySteps from "@/components/auth/ApplySteps";
import { requireUser } from "@/lib/auth/session";
import { getJobDetail } from "@/lib/services/job-detail";
import { formatLpa, formatStipend } from "@/lib/format";

export const metadata: Metadata = { title: "Apply | Job Space", robots: { index: false } };

type Params = Promise<{ id: string }>;

async function Apply({ params }: { params: Params }) {
  const { id } = await params;
  await requireUser(`/jobs/${id}/apply`);
  const detail = await getJobDetail(id);
  if (!detail) notFound();
  const { job } = detail;

  const stipend = formatStipend(job.stipendMin, job.stipendMax);
  const pay =
    job.type === "INTERNSHIP" && stipend
      ? `${stipend} /mo`
      : formatLpa(job.salaryMin, job.salaryMax);

  return (
    <div className="pt-4">
      <ApplySteps current={2} />

      <section className="border-line bg-surface mt-6 flex items-center gap-4 rounded-2xl border p-4">
        <span
          aria-hidden
          className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg font-semibold text-white"
          style={{ backgroundColor: job.company.logoColor }}
        >
          {job.company.name.charAt(0)}
        </span>
        <div className="min-w-0">
          <p className="text-subtle text-sm">Applying to</p>
          <p className="text-fg truncate text-[17px] font-semibold">{job.title}</p>
          <p className="text-subtle truncate text-sm">
            {[job.company.name, pay].filter(Boolean).join(" · ")}
          </p>
        </div>
      </section>

      <div className="border-line bg-surface mt-6 rounded-2xl border p-6 text-center">
        <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
          <Hammer size={22} aria-hidden />
        </span>
        <p className="text-fg mt-3 text-[17px] font-semibold">You&apos;re signed in</p>
        <p className="text-subtle mx-auto mt-1 max-w-sm text-[15px] leading-relaxed">
          The next step, building your profile, is being added now. Your sign in is saved, so you
          won&apos;t need to do it again.
        </p>
        <Link
          href={`/jobs/${job.id}`}
          className="bg-fg text-canvas mt-5 block rounded-xl py-3 text-[15px] font-semibold"
        >
          Back to the job
        </Link>
      </div>
    </div>
  );
}

export default function ApplyPage({ params }: { params: Params }) {
  return (
    <AccountShell>
      <Apply params={params} />
    </AccountShell>
  );
}
