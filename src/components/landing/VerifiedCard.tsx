import { ShieldCheck } from "lucide-react";

export default function VerifiedCard() {
  return (
    <section className="bg-success-soft mx-4 mt-8 flex gap-3 rounded-2xl p-5 md:hidden">
      <ShieldCheck size={22} className="text-success mt-0.5 shrink-0" aria-hidden />
      <div>
        <h2 className="text-fg text-[17px] font-semibold">Verified employers only</h2>
        <p className="text-fg/80 mt-1 text-[15px] leading-relaxed">
          Every company is checked before it can post. We never ask you to pay to apply or
          interview.
        </p>
        <a
          href="mailto:support@pwskills.com?subject=Suspicious%20job%20report"
          className="text-fg mt-3 inline-block text-[15px] font-medium underline underline-offset-4"
        >
          Report a suspicious job
        </a>
      </div>
    </section>
  );
}
