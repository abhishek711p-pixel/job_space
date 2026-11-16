import {
  Briefcase,
  Check,
  Code2,
  GraduationCap,
  Lock,
  RotateCcw,
  Target,
  UserRound,
} from "lucide-react";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import PrepCourseCard from "@/components/qualify/PrepCourseCard";
import { getSessionUser } from "@/lib/auth/session";
import { getApplyJob } from "@/lib/services/apply-job";
import { getBookingByCode } from "@/lib/services/qualify";
import { REATTEMPT_DAYS } from "@/lib/qualify/rules";

export type FlowAsideKind = "profile" | "book" | "booked" | "result";

type Source = {
  params?: Promise<{ id?: string; code?: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const LOOK_FOR = [
  { icon: UserRound, text: "Contact details" },
  { icon: Briefcase, text: "Work experience" },
  { icon: GraduationCap, text: "Education" },
  { icon: Code2, text: "Skills" },
  { icon: Target, text: "Role and salary you want" },
];

const YOU_NEED = [
  "A laptop or desktop with a webcam",
  "A steady internet connection",
  "A quiet, well-lit room",
  "A government photo ID for centre rounds",
];

const card = "border-line bg-surface rounded-2xl border p-5 shadow-sm";

/** Which job the user is applying to, from the route, the ?job= query or the booking. */
async function resolveJobId({ params, searchParams }: Source): Promise<string | null> {
  const p = (await params) ?? {};
  if (p.id) return p.id;
  const job = (await searchParams)?.job;
  if (typeof job === "string" && job) return job;
  if (p.code) {
    const user = await getSessionUser();
    if (!user) return null;
    return (await getBookingByCode(user.id, p.code))?.jobId ?? null;
  }
  return null;
}

/**
 * Right column of the apply and qualify steps on laptops, like the desktop
 * design: the job being applied to, then help for the step you're on.
 * Phones never see it; they show the job card at the top of the step.
 */
/** True once this round's result is out and it issued a passport. */
async function roundCleared({ params }: Source): Promise<boolean> {
  const code = ((await params) ?? {}).code;
  if (!code) return false;
  const user = await getSessionUser();
  if (!user) return false;
  const booking = await getBookingByCode(user.id, code);
  return booking?.status === "RESULT_DECLARED" && booking.level !== null;
}

export default async function FlowAside({ kind, ...source }: Source & { kind: FlowAsideKind }) {
  const [jobId, cleared] = await Promise.all([
    resolveJobId(source),
    kind === "result" ? roundCleared(source) : false,
  ]);
  const job = jobId ? await getApplyJob(jobId) : null;

  return (
    <div className="space-y-4">
      {job && <ApplyJobCard job={job} placement="aside" />}

      {kind === "profile" && (
        <>
          <div className={card}>
            <p className="text-fg text-[16px] font-semibold">What we look for</p>
            <ul className="mt-4 space-y-3">
              {LOOK_FOR.map(({ icon: Icon, text }) => (
                <li key={text} className="text-subtle flex items-center gap-3 text-[14px]">
                  <Icon size={16} className="text-accent shrink-0" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className="border-line bg-canvas text-subtle flex gap-2.5 rounded-xl border p-4 text-[13px] leading-relaxed">
            <Lock size={14} className="text-fg mt-0.5 shrink-0" aria-hidden />
            Employers see your profile only for jobs you apply to. Your resume is never public.
          </p>
        </>
      )}

      {kind === "book" && (
        <div className={card}>
          <p className="text-fg text-[16px] font-semibold">You&apos;ll need</p>
          <ul className="mt-4 space-y-3">
            {YOU_NEED.map((text) => (
              <li key={text} className="text-subtle flex gap-3 text-[14px] leading-relaxed">
                <Check size={16} className="text-success mt-0.5 shrink-0" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(kind === "book" || (kind === "result" && !cleared)) && (
        <p className="border-line bg-canvas text-subtle flex gap-2.5 rounded-xl border p-4 text-[13px] leading-relaxed">
          <RotateCcw size={14} className="text-fg mt-0.5 shrink-0" aria-hidden />
          Not cleared? You see where you fell short and can book again after {REATTEMPT_DAYS} days.
        </p>
      )}

      {(kind === "booked" || kind === "book") && <PrepCourseCard />}
    </div>
  );
}
