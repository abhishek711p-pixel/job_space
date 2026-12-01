import Link from "@/components/ui/Link";
import { BadgeCheck, ClipboardCheck, Search } from "lucide-react";
import ScrollToHash from "@/components/ui/ScrollToHash";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsContentConfig } from "@/lib/cms/types";

const STEP_ICONS = [Search, ClipboardCheck, BadgeCheck] as const;

// "How it works" links point at /#how; on phones this is the section that shows.
const HASHES = ["how-it-works", "how"];

export default function HowItWorksMobile({
  copy = DEFAULT_CMS_CONFIG.content.hero,
}: {
  copy?: CmsContentConfig["hero"];
}) {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="mt-10 scroll-mt-20 px-4 md:hidden"
    >
      <ScrollToHash id="how-it-works" hashes={HASHES} />
      <h2 id="how-heading" className="text-fg text-[22px] font-bold tracking-tight">
        {copy.howMobileHeading}
      </h2>

      <ol className="divide-line border-line bg-surface mt-4 divide-y rounded-2xl border px-4">
        {copy.howMobileSteps.map(({ title, text }, i) => {
          const Icon = STEP_ICONS[i] ?? BadgeCheck;
          return (
            <li key={title} className="flex items-center gap-4 py-4">
              <span className="bg-accent-soft text-accent grid h-12 w-12 shrink-0 place-items-center rounded-xl">
                <Icon size={20} aria-hidden />
              </span>
              <div>
                <p className="text-fg text-[17px] font-semibold">{title}</p>
                <p className="text-subtle mt-0.5 text-[15px]">{text}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <Link
        href="/passport/sample"
        className="border-line bg-surface text-fg active:bg-canvas mt-3 block rounded-2xl border py-3.5 text-center text-[16px] font-semibold transition-colors"
      >
        {copy.howMobileCta}
      </Link>
    </section>
  );
}
