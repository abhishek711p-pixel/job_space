import Link from "next/link";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import type { ApplyJob } from "@/lib/services/apply-job";

/** "Applying to" strip shown on each apply step. */
export default function ApplyJobCard({ job }: { job: ApplyJob }) {
  return (
    <Link
      href={`/jobs/${job.id}`}
      className="border-line bg-surface hover:bg-canvas mt-5 flex items-center gap-3.5 rounded-2xl border p-3.5 transition-colors"
    >
      <CompanyLogo name={job.companyName} color={job.logoColor} logoUrl={job.logoUrl} size={44} />
      <span className="min-w-0">
        <span className="text-subtle block text-[13px]">Applying to</span>
        <span className="text-fg block truncate text-[16px] font-semibold">{job.title}</span>
        <span className="text-subtle block truncate text-sm">
          {[job.companyName, job.pay].filter(Boolean).join(" · ")}
        </span>
      </span>
    </Link>
  );
}
