import Link from "@/components/ui/Link";
import { ArrowRight, Check } from "lucide-react";
import SearchBar from "./SearchBar";
import CategoryChips, { type Chip } from "./CategoryChips";

const trustPoints = [
  "Every employer verified by PW",
  "Salary on every job",
  "No sign-up to search",
];

function HeroWave() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 900 560"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -right-20 bottom-0 hidden h-[560px] w-[900px] md:block"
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

type Props = { totalJobs: number; cities: string[]; chips: Chip[] };

export default function Hero({ totalJobs, cities, chips }: Props) {
  // Clip only sideways (the decoration is wider than the screen). Clipping
  // vertically would cut off dropdown menus that open below the hero.
  return (
    <section className="relative overflow-x-clip">
      <HeroWave />
      <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-8 md:px-6 md:pt-24 md:pb-16">
        <Link
          href="/passport"
          className="border-line bg-surface text-fg hover:bg-canvas hidden items-center gap-3 rounded-full border py-1.5 pr-1.5 pl-4 text-[15px] font-medium shadow-sm transition-colors md:inline-flex"
        >
          New: add skills to your PW JOB Passport
          <span className="bg-canvas grid h-7 w-7 place-items-center rounded-full">
            <ArrowRight size={14} aria-hidden />
          </span>
        </Link>

        <h1 className="text-fg font-bold tracking-[-0.035em] md:mt-8 md:max-w-4xl">
          <span className="block text-[34px] leading-[1.08] md:text-6xl lg:text-[72px] lg:leading-[1.02]">
            Jobs that hire on proof.
          </span>
          <span className="text-accent block text-[34px] leading-[1.08] md:hidden">
            Qualify once.
          </span>
          <span className="text-muted hidden md:block md:text-6xl lg:text-[72px] lg:leading-[1.02]">
            Qualify once, then skip the screening call.
          </span>
        </h1>

        <div className="mt-6 md:mt-12 md:max-w-4xl">
          <SearchBar initialCount={totalJobs} cities={cities} />
        </div>

        <CategoryChips chips={chips} />

        <ul className="mt-6 hidden flex-wrap gap-x-8 gap-y-2 md:flex">
          {trustPoints.map((t) => (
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
