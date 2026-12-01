import { Check } from "lucide-react";
import PassportPromoPill from "./PassportPromoPill";
import SearchBar from "./SearchBar";
import CategoryChips, { type Chip } from "./CategoryChips";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsContentConfig } from "@/lib/cms/types";

function HeroWave() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 900 560"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -right-20 bottom-0 hidden h-[560px] w-[900px] [mask-image:linear-gradient(to_bottom,black_70%,transparent)] md:block"
    >
      <path
        d="M120 560 C 320 420, 420 260, 900 120 L 900 560 Z"
        className="fill-accent"
        opacity="0.08"
      />
      <path
        d="M260 560 C 440 440, 560 330, 900 250 L 900 560 Z"
        className="fill-accent"
        opacity="0.14"
      />
      <path
        d="M420 560 C 560 470, 700 400, 900 360 L 900 560 Z"
        className="fill-accent"
        opacity="0.22"
      />
      <path
        d="M600 560 C 700 500, 800 470, 900 455 L 900 560 Z"
        className="fill-accent"
        opacity="0.32"
      />
    </svg>
  );
}

type Props = {
  totalJobs: number;
  cities: string[];
  chips: Chip[];
  copy?: CmsContentConfig["hero"];
};

export default function Hero({
  totalJobs,
  cities,
  chips,
  copy = DEFAULT_CMS_CONFIG.content.hero,
}: Props) {
  return (
    <section className="relative overflow-x-clip">
      <HeroWave />
      <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-8 md:px-6 md:pt-16 md:pb-12">
        <PassportPromoPill visible={copy.promoPillVisible} text={copy.promoPillText} />

        <h1 className="text-fg font-bold tracking-[-0.035em] md:mt-6 md:max-w-4xl">
          <span className="block text-[34px] leading-[1.08] md:text-6xl lg:text-[72px] lg:leading-[1.02]">
            {copy.headlinePrimary}
          </span>
          <span className="text-accent block text-[34px] leading-[1.08] md:hidden">
            {copy.headlineMobileAccent}
          </span>
          <span className="text-muted hidden md:block md:text-6xl lg:text-[72px] lg:leading-[1.02]">
            {copy.headlineSecondary}
          </span>
        </h1>

        <div className="mt-6 md:mt-10 md:max-w-4xl">
          <SearchBar initialCount={totalJobs} cities={cities} />
        </div>

        <CategoryChips chips={chips} />

        <ul className="mt-6 hidden flex-wrap gap-x-8 gap-y-2 md:flex">
          {copy.trustPoints.map((t) => (
            <li key={t} className="text-subtle flex items-center gap-2 text-[15px] font-medium">
              <Check size={16} className="text-success" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
