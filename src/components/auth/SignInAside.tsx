import { BadgeCheck, CalendarCheck, FileUp, UserRound } from "lucide-react";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import { getApplyJob } from "@/lib/services/apply-job";

const NEXT_STEPS = [
  { icon: UserRound, text: "Create your account. About 20 seconds." },
  { icon: FileUp, text: "Add your resume. We fill your profile." },
  { icon: CalendarCheck, text: "Book and take the Qualification round." },
  { icon: BadgeCheck, text: "Get your PW JOB Passport and apply." },
];

/** "/jobs/abc/apply" -> "abc" */
function jobIdFrom(nextPath: string): string | null {
  return /^\/jobs\/([^/?#]+)\/apply/.exec(nextPath)?.[1] ?? null;
}

/** Right column of the sign in page on laptops: the job being applied to and what comes next. */
export default async function SignInAside({ nextPath }: { nextPath: string }) {
  const id = jobIdFrom(nextPath);
  const job = id ? await getApplyJob(id) : null;

  return (
    <div className="border-line bg-canvas flex flex-col justify-center rounded-[28px] border p-8 lg:p-10">
      {job && (
        <div className="border-line bg-surface mb-4 flex items-center gap-4 rounded-2xl border p-4 shadow-sm">
          <CompanyLogo name={job.companyName} color={job.logoColor} logoUrl={job.logoUrl} />
          <div className="min-w-0">
            <p className="text-subtle text-[13px]">Applying to</p>
            <p className="text-fg truncate text-[16px] font-semibold">{job.title}</p>
            <p className="text-subtle truncate text-[14px]">
              {job.companyName}
              {job.pay ? ` · ${job.pay}` : ""}
            </p>
          </div>
        </div>
      )}
      <div className="border-line bg-surface rounded-2xl border p-6 shadow-sm">
        <p className="text-fg text-[17px] font-semibold">What happens next</p>
        <ul className="mt-5 space-y-4">
          {NEXT_STEPS.map(({ icon: Icon, text }) => (
            <li key={text} className="text-subtle flex items-center gap-3 text-[15px]">
              <Icon size={18} className="text-accent shrink-0" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-subtle mt-4 text-[14px]">
        {job
          ? "We'll bring you back to this job. Nothing you picked is lost."
          : "One account for searching, saving and applying."}
      </p>
    </div>
  );
}
