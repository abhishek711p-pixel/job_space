import { ShieldCheck } from "lucide-react";

export default function VerifiedCard() {
  return (
    <section className="mx-4 mt-8 flex gap-3 rounded-2xl bg-success-soft p-5 md:hidden">
      <ShieldCheck size={22} className="mt-0.5 shrink-0 text-success" aria-hidden />
      <div>
        <h2 className="text-[17px] font-semibold text-fg">Verified employers only</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-fg/80">
          Every company is checked before it can post. We never ask you to pay to apply or interview.
        </p>
        <a
          href="mailto:support@pwskills.com?subject=Suspicious%20job%20report"
          className="mt-3 inline-block text-[15px] font-medium text-fg underline underline-offset-4"
        >
          Report a suspicious job
        </a>
      </div>
    </section>
  );
}