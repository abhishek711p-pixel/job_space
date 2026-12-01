"use client";

import { useState, useTransition } from "react";
import Link from "@/components/ui/Link";
import { BadgeCheck, CircleAlert } from "lucide-react";
import PassportPanel from "@/components/passport/PassportPanel";
import SectionTitle from "./SectionTitle";
import { SAMPLE_PASSPORT } from "@/lib/passport/sample";
import { APPLICATIONS_PER_PASSPORT, PASSPORT_VALID_MONTHS } from "@/lib/qualify/rules";
import { verifyHunterIdAction, type VerifyResult } from "@/app/recruiters/actions";
import type { PassportView } from "@/lib/passport/types";
import ScrollToHash, { scrollToSection } from "@/components/ui/ScrollToHash";

const BLANK: PassportView = {
  ...SAMPLE_PASSPORT,
  level: 1,
  score: 0,
  applicationsLeft: APPLICATIONS_PER_PASSPORT,
  applicationsTotal: APPLICATIONS_PER_PASSPORT,
  validTo: `${PASSPORT_VALID_MONTHS} months`,
  verified: false,
};

const EARNS = [
  {
    title: "HUNTER ID",
    text: "Read in four short parts: programme, track, year, number. Recruiters shortlist by it.",
  },
  {
    title: "Level and scores",
    text: "Your level and a score for each area, from one proctored round.",
  },
  {
    title: "Verified skills",
    text: "The skills you proved in the round, on the front where recruiters see them first.",
  },
  {
    title: "Verify by Hunter ID",
    text: "Anyone can check a passport is real with its Hunter ID. Try it below.",
  },
];

function VerifyBox() {
  const [id, setId] = useState(SAMPLE_PASSPORT.hunterId);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        setResult(await verifyHunterIdAction(id));
      } catch {
        setResult({ ok: false, message: "Couldn't check right now. Try again." });
      }
    });
  }

  return (
    <div className="mt-8 rounded-2xl bg-white/5 p-4">
      <form onSubmit={onSubmit}>
        <label htmlFor="verify-id" className="text-ink-fg text-[15px] font-semibold">
          Try it: verify a passport
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="verify-id"
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              setResult(null);
            }}
            placeholder="HNT-FE-26-1048"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            className="text-ink-fg focus:border-accent min-w-0 flex-1 rounded-xl border border-white/20 bg-transparent px-3.5 py-3 font-mono text-[16px] tracking-wide placeholder:text-white/35 focus:outline-none"
          />
          <button
            type="submit"
            disabled={pending}
            className="bg-ink-fg text-ink shrink-0 rounded-xl px-5 py-3 text-[15px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Checking…" : "Verify"}
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {result &&
          (result.ok ? (
            <div className="mt-3 flex gap-3 rounded-xl bg-white/5 p-3.5">
              <BadgeCheck
                size={20}
                className={`mt-0.5 shrink-0 ${result.valid ? "text-success" : "text-white/50"}`}
                aria-hidden
              />
              <div className="text-[14px] leading-relaxed">
                <p className="text-ink-fg font-semibold">
                  {result.valid ? "Real passport" : "Real passport, expired"}
                  {result.sample && " (sample)"}
                </p>
                <p className="text-ink-fg/75">
                  {result.name} · {result.track}
                </p>
                <p className="text-ink-fg/75">
                  Level {result.level} · {result.score}% ·{" "}
                  {result.valid
                    ? result.sample
                      ? `Valid for ${result.validTo}`
                      : `Valid to ${result.validTo}`
                    : `Expired on ${result.validTo}`}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-3 flex items-start gap-2 text-[14px] text-white/80">
              <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
              {result.message}
            </p>
          ))}
      </div>
    </div>
  );
}

export default function PassportShowcase() {
  return (
    <section
      id="passport"
      aria-labelledby="earn-heading"
      className="bg-ink text-ink-fg mt-16 scroll-mt-16 py-12 md:py-16"
    >
      <ScrollToHash id="passport" />
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-4 md:grid-cols-2 md:px-6">
        <div className="mx-auto w-full max-w-[420px] text-[var(--fg)]">
          <PassportPanel passport={BLANK} sample notIssued />
        </div>

        <div>
          <SectionTitle id="earn-heading" title="What you earn." rest="The PW Job Passport." dark />
          <p className="text-ink-fg/75 mt-3 text-[16px] leading-relaxed">
            One verified ID with your scores. Your level, from 1 to 3, shows employers exactly which
            roles you&apos;re ready for.
          </p>

          <ol className="mt-6 space-y-5">
            {EARNS.map((item, i) => (
              <li key={item.title} className="flex gap-4">
                <span className="text-accent grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-[14px] font-bold">
                  {i + 1}
                </span>
                <span>
                  <span className="text-ink-fg block text-[16px] font-semibold">{item.title}</span>
                  <span className="text-ink-fg/70 mt-0.5 block text-[15px] leading-relaxed">
                    {item.text}
                  </span>
                </span>
              </li>
            ))}
          </ol>

          <VerifyBox />

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/jobs"
              className="bg-accent rounded-xl px-5 py-3.5 text-center text-[16px] font-semibold text-white transition hover:brightness-95"
            >
              Find a job to qualify for
            </Link>
            <a
              href="#how"
              onClick={(e) => {
                if (scrollToSection("how")) e.preventDefault();
              }}
              className="hover:bg-ink-fg/10 rounded-xl border border-white/25 px-5 py-3.5 text-center text-[16px] font-semibold transition-colors"
            >
              How qualifying works
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
