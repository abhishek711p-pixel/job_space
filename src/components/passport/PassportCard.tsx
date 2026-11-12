import BrandLogo from "@/components/layout/BrandLogo";
import { LEVEL_INFO } from "@/lib/constants";
import { initials, LEVEL_MARKS, samplePattern, type PassportView } from "@/lib/passport/types";

function PatternCode({ seed, label }: { seed: string; label: string }) {
  const grid = samplePattern(seed);
  const size = grid.length;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      className="h-full w-full"
      shapeRendering="crispEdges"
    >
      {grid.flatMap((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#16191c" /> : null,
        ),
      )}
    </svg>
  );
}

function LevelRing({ level, score }: { level: number | string; score: number }) {
  const r = 34;
  const circumference = 2 * Math.PI * r;
  const filled = (Math.min(100, Math.max(0, score)) / 100) * circumference;
  return (
    <div className="relative h-[84px] w-[84px] shrink-0">
      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90" aria-hidden>
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="rgb(255 255 255 / 0.12)"
          strokeWidth="6"
        />
        {filled > 0 && (
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <span>
          <span className="block text-[30px] leading-none font-bold text-white">{level}</span>
          <span className="mt-1 block text-[10px] font-semibold tracking-[0.2em] text-white/70">
            LEVEL
          </span>
        </span>
      </div>
    </div>
  );
}

function ScoreTrack({ score, marker = true }: { score: number; marker?: boolean }) {
  const [l1, l2, l3] = LEVEL_MARKS;
  const clamp = Math.min(100, Math.max(0, score));
  return (
    <div className="mt-3">
      <div className="relative h-2 rounded-full bg-white/12">
        <span
          className="absolute inset-y-0 rounded-l-full bg-white/10"
          style={{ left: 0, width: `${l1}%` }}
        />
        <span
          className="bg-accent/35 absolute inset-y-0"
          style={{ left: `${l1}%`, width: `${l2 - l1}%` }}
        />
        <span
          className="bg-accent/65 absolute inset-y-0"
          style={{ left: `${l2}%`, width: `${l3 - l2}%` }}
        />
        <span
          className="bg-accent absolute inset-y-0 rounded-r-full"
          style={{ left: `${l3}%`, width: `${100 - l3}%` }}
        />
        {marker && (
          <span
            aria-hidden
            className="border-accent absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-white shadow"
            style={{ left: `${clamp}%` }}
          />
        )}
      </div>
      <div className="relative mt-2 h-4 text-[11px] font-semibold text-white/55" aria-hidden>
        {LEVEL_MARKS.map((mark) => (
          <span key={mark} className="absolute -translate-x-1/2" style={{ left: `${mark}%` }}>
            {mark}
          </span>
        ))}
      </div>
    </div>
  );
}

type Props = {
  passport: PassportView;
  sample?: boolean;
  /** Blank passport for explainers: no level or scores yet. validTo is shown as given ("3 months"). */
  notIssued?: boolean;
};

/** The PW JOB Passport card. Dark header and level band stay dark in both themes. */
export default function PassportCard({ passport, sample = false, notIssued = false }: Props) {
  const info = LEVEL_INFO[passport.level];
  // Not a scannable code yet. Verification is by Hunter ID until real QR codes are issued.
  const caption = sample ? "Sample" : "Show to verify";

  return (
    <div className="relative">
      {/* Stacked back sheet */}
      <div
        aria-hidden
        className="bg-accent/80 absolute inset-x-2 top-6 -bottom-3 translate-x-1.5 rotate-[1.2deg] rounded-[26px]"
      />
      <article
        aria-label={`PW JOB Passport for ${passport.name}`}
        className="border-line bg-surface relative overflow-hidden rounded-[26px] border shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)]"
      >
        <header className="bg-ink flex items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white">
              <BrandLogo size={26} className="text-[#1B2124]" />
            </span>
            <span className="leading-tight">
              <span className="block text-[17px] font-bold tracking-[0.22em] text-white">
                PW JOB
              </span>
              <span className="block text-[11px] font-semibold tracking-[0.32em] text-white/70">
                PASSPORT
              </span>
            </span>
          </div>
          {notIssued ? (
            <span className="rounded-full border border-white/30 px-2.5 py-1 text-[11px] font-bold tracking-[0.14em] text-white/80">
              NOT ISSUED
            </span>
          ) : (
            passport.verified && (
              <span className="flex items-center gap-2 text-[12px] font-bold tracking-[0.14em] text-white">
                <span className="bg-success h-2 w-2 rounded-full" aria-hidden />
                VERIFIED
              </span>
            )
          )}
        </header>

        <div className="flex gap-3 px-4 pt-5 sm:gap-4 sm:px-5">
          <span
            aria-hidden
            className="bg-accent-soft text-accent grid h-16 w-16 shrink-0 place-items-center rounded-xl text-2xl font-bold sm:h-20 sm:w-20"
          >
            {initials(passport.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-subtle text-[11px] font-semibold tracking-[0.16em]">HUNTER</p>
            <p className="text-fg mt-0.5 truncate text-[21px] font-bold tracking-tight">
              {passport.name}
            </p>
            <p className="text-subtle truncate text-[15px]">{passport.track}</p>
            <p className="text-subtle mt-4 text-[11px] font-semibold tracking-[0.16em]">
              HUNTER ID
            </p>
            <p className="text-accent mt-0.5 text-[15px] font-bold tracking-wide whitespace-nowrap sm:text-[17px]">
              {passport.hunterId}
            </p>
          </div>
          <div className="w-[72px] shrink-0 text-center sm:w-[84px]">
            <div className="border-line rounded-lg border bg-white p-1.5">
              <PatternCode
                seed={passport.hunterId}
                label={
                  sample
                    ? "Sample code, not scannable"
                    : `Pattern for ${passport.hunterId}, verify by Hunter ID`
                }
              />
            </div>
            <p className="text-subtle mt-2 text-[10px] leading-snug font-semibold tracking-[0.14em] uppercase">
              {caption}
            </p>
          </div>
        </div>

        <div className="bg-ink mx-3 mt-5 flex items-center gap-4 rounded-2xl px-4 py-4">
          <LevelRing
            level={notIssued ? "–" : passport.level}
            score={notIssued ? 0 : passport.score}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between">
              <span className="text-accent text-[13px] font-bold tracking-[0.16em] uppercase">
                {notIssued ? "Earn your level" : info.name}
              </span>
              {notIssued ? (
                <span className="text-[13px] font-semibold text-white/80">
                  {LEVEL_MARKS[0]}% to qualify
                </span>
              ) : (
                <span className="text-[20px] font-bold text-white">{passport.score}%</span>
              )}
            </div>
            <ScoreTrack score={passport.score} marker={!notIssued} />
          </div>
        </div>

        <dl className="grid grid-cols-4 gap-3 px-5 pt-5">
          {passport.areas.map((area) => (
            <div key={area.label} className="min-w-0">
              <dt className="text-subtle truncate text-[10px] font-semibold tracking-[0.12em] uppercase">
                {area.label}
              </dt>
              <dd className="text-fg mt-1.5 text-[20px] font-bold">
                {notIssued ? "–" : area.score}
              </dd>
              <div className="bg-line mt-2 h-1 rounded-full" aria-hidden>
                <div
                  className="bg-fg h-full rounded-full"
                  style={{ width: `${notIssued ? 0 : area.score}%` }}
                />
              </div>
            </div>
          ))}
        </dl>

        <div className="border-line mt-5 flex items-center justify-between gap-3 border-t px-5 py-3.5">
          <span className="text-subtle text-[11px] font-semibold tracking-[0.16em]">SKILLS</span>
          <ul className="flex flex-wrap justify-end gap-1.5">
            {passport.skills.map((skill) => (
              <li
                key={skill}
                className="bg-ink rounded-lg px-2.5 py-1.5 text-[13px] font-bold text-white"
              >
                {skill}
              </li>
            ))}
          </ul>
        </div>

        <footer className="bg-accent flex items-center justify-between gap-3 px-5 py-3 text-[11px] font-bold tracking-[0.1em] text-[#2a1510] uppercase">
          {notIssued ? (
            <>
              <span>
                {passport.applicationsTotal} applications · {passport.validTo}
              </span>
              <span>Not issued</span>
            </>
          ) : (
            <>
              <span>
                {passport.applicationsLeft} of {passport.applicationsTotal} applications left
              </span>
              <span>Valid to {passport.validTo}</span>
            </>
          )}
        </footer>
      </article>
    </div>
  );
}
