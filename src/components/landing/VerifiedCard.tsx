import { ShieldCheck } from "lucide-react";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsContentConfig } from "@/lib/cms/types";

export default function VerifiedCard({
  copy = DEFAULT_CMS_CONFIG.content.hero,
  supportEmail = DEFAULT_CMS_CONFIG.content.footer.supportEmail,
}: {
  copy?: CmsContentConfig["hero"];
  supportEmail?: string;
}) {
  return (
    <section className="bg-success-soft mx-4 mt-8 flex gap-3 rounded-2xl p-5 md:hidden">
      <ShieldCheck size={22} className="text-success mt-0.5 shrink-0" aria-hidden />
      <div>
        <h2 className="text-fg text-[17px] font-semibold">{copy.verifiedCardTitle}</h2>
        <p className="text-fg/80 mt-1 text-[15px] leading-relaxed">{copy.verifiedCardBody}</p>
        <a
          href={`mailto:${supportEmail}?subject=Suspicious%20job%20report`}
          className="text-fg mt-3 inline-block text-[15px] font-medium underline underline-offset-4"
        >
          {copy.verifiedCardReportLabel}
        </a>
      </div>
    </section>
  );
}
