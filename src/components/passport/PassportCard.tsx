import BrandLogo from "@/components/layout/BrandLogo";
import { LEVEL_INFO, LEVELS, passMarkShort } from "@/lib/constants";
import {
  CARD_SKILLS,
  initials,
  PASS_MARKS,
  samplePattern,
  type LevelStamp,
  type PassportView,
} from "@/lib/passport/types";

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
          <span className="mt-1 block text-[10px] font-semibold tracking-[0.12em] text-white/70">
            LEVEL
          </span>
        </span>
      </div>
    </div>
  );
}

/**
 * Score track with the pass marks: below 40 does not qualify, 40 to 60 is
 * Level 1 and Level 2, above 60 is Level 3.
 */
function ScoreTrack({ score, marker = true }: { score: number; marker?: boolean }) {
  const [low, high] = PASS_MARKS;
  const clamp = Math.min(100, Math.max(0, score));
  return (
    <div className="mt-3">
      <div className="relative h-2 rounded-full bg-white/12">
        <span
          className="absolute inset-y-0 rounded-l-full bg-white/10"
          style={{ left: 0, width: `${low.at}%` }}
        />
        <span
          className="bg-accent/50 absolute inset-y-0"
          style={{ left: `${low.at}%`, width: `${high.at - low.at}%` }}
        />
        <span
          className="bg-accent absolute inset-y-0 rounded-r-full"
          style={{ left: `${high.at}%`, width: `${100 - high.at}%` }}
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
        {/* The two marks sit close together, so the first label ends at its mark
            and the second starts at its mark; they never overlap on a phone. */}
        {PASS_MARKS.map((mark, i) => (
          <span
            key={mark.at}
            className={`absolute whitespace-nowrap ${i === 0 ? "-translate-x-full pr-1.5" : "pl-1.5"}`}
            style={{ left: `${mark.at}%` }}
          >
            {mark.label} <span className="text-white/35">{mark.levels}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function PassportPhoto({
  name,
  photoUrl,
  className = "",
}: {
  name: string;
  photoUrl?: string | null;
  className?: string;
}) {
  return photoUrl ? (
    // A learner's own photo: small, private, not worth the image optimiser.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl}
      alt=""
      referrerPolicy="no-referrer"
      className={`bg-accent-soft shrink-0 object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      className={`bg-accent-soft text-accent grid shrink-0 place-items-center font-bold ${className}`}
    >
      {initials(name)}
    </span>
  );
}

function PassportHeader({ right }: { right: React.ReactNode }) {
  return (
    <header className="bg-ink flex items-center justify-between gap-3 px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white">
          <BrandLogo size={26} className="text-[#1B2124]" />
        </span>
        <span className="font-ocr leading-tight">
          <span className="block text-[17px] font-bold tracking-[0.18em] text-white">PW JOB</span>
          <span className="block text-[11px] font-semibold tracking-[0.24em] text-white/70">
            PASSPORT
          </span>
        </span>
      </div>
      {right}
    </header>
  );
}

const LABEL = "text-subtle font-ocr text-[11px] font-semibold tracking-[0.08em] uppercase";

type Props = {
  passport: PassportView;
  sample?: boolean;
  notIssued?: boolean;
};

/** The front of the passport. Server rendered; the flip and the skills popup wrap it. */
export default function PassportCard({ passport, sample = false, notIssued = false }: Props) {
  const info = LEVEL_INFO[passport.level];
  const shown = passport.skills.slice(0, CARD_SKILLS);
  const more = passport.skills.length - shown.length;

  return (
    <article
      aria-label={`PW Job Passport for ${passport.name}`}
      className="border-line bg-surface @container relative overflow-hidden rounded-[26px] border shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)]"
    >
      <PassportHeader
        right={
          notIssued ? (
            <span className="font-ocr rounded-full border border-white/30 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-white/80">
              NOT ISSUED
            </span>
          ) : (
            passport.verified && (
              <span className="font-ocr flex items-center gap-2 text-[12px] font-bold tracking-[0.08em] text-white">
                <span className="bg-success h-2 w-2 rounded-full" aria-hidden />
                VERIFIED
              </span>
            )
          )
        }
      />

      <div className="flex gap-3 px-4 pt-5 sm:gap-4 sm:px-5">
        <PassportPhoto
          name={passport.name}
          photoUrl={passport.photoUrl}
          className="h-16 w-16 rounded-xl text-2xl sm:h-20 sm:w-20"
        />
        <div className="min-w-0 flex-1">
          <p className={LABEL}>Hunter</p>
          <p className="text-fg font-ocr mt-0.5 truncate text-[20px] font-bold tracking-[0.01em]">
            {passport.name}
          </p>
          <p className="text-subtle font-ocr truncate text-[14px] tracking-[0.01em]">
            {passport.track}
          </p>
          <p className={`${LABEL} mt-4`}>Hunter ID</p>
          <p className="text-accent font-ocr mt-0.5 text-[15px] font-bold tracking-[0.04em] whitespace-nowrap sm:text-[17px]">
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
          {sample && <p className={`${LABEL} mt-2 text-[10px]`}>Sample</p>}
        </div>
      </div>

      <div className="bg-ink mx-3 mt-5 flex items-center gap-4 rounded-2xl px-4 py-4">
        <LevelRing
          level={notIssued ? "–" : passport.level}
          score={notIssued ? 0 : passport.score}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between">
            <span className="text-accent font-ocr text-[13px] font-bold tracking-[0.08em] uppercase">
              {notIssued ? "Earn your level" : info.name}
            </span>
            {notIssued ? (
              <span className="text-[13px] font-semibold text-white/80">
                {PASS_MARKS[0].at}% to qualify
              </span>
            ) : (
              <span className="font-ocr text-[20px] font-bold text-white">{passport.score}%</span>
            )}
          </div>
          <ScoreTrack score={passport.score} marker={!notIssued} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 px-5 pt-5 @sm:grid-cols-4 @sm:gap-3">
        {passport.areas.map((area) => (
          <div key={area.label} className="flex min-w-0 flex-col">
            <dt className={`${LABEL} line-clamp-2 min-h-[2.5em] text-[10px] leading-tight`}>
              {area.label}
            </dt>
            <dd className="text-fg font-ocr mt-1 text-[20px] font-bold">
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
        <span className={LABEL}>Skills</span>
        <ul className="flex flex-wrap justify-end gap-1.5">
          {shown.map((skill) => (
            <li
              key={skill}
              className="bg-ink font-ocr rounded-lg px-2.5 py-1.5 text-[13px] font-bold text-white"
            >
              {skill}
            </li>
          ))}
          {more > 0 && (
            <li className="border-line text-fg font-ocr rounded-lg border px-2.5 py-1.5 text-[13px] font-bold">
              +{more}
            </li>
          )}
        </ul>
      </div>

      <footer className="bg-accent font-ocr flex items-center justify-between gap-3 px-5 py-3 text-[11px] font-bold tracking-[0.06em] text-[#2a1510] uppercase">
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
  );
}

/** The back of the passport: one stamp per level, earned or still open. */
export function PassportStamps({
  stamps = [],
  name,
  sample = false,
}: {
  stamps?: LevelStamp[];
  name: string;
  sample?: boolean;
}) {
  const byLevel = new Map(stamps.map((s) => [s.level, s]));
  const top = Math.max(0, ...stamps.map((s) => s.level));
  return (
    <article
      aria-label={`Level stamps for ${name}`}
      className="border-line bg-surface relative flex h-full flex-col overflow-hidden rounded-[26px] border shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)]"
    >
      <PassportHeader
        right={
          <span className="font-ocr text-[12px] font-bold tracking-[0.08em] text-white/80">
            LEVEL STAMPS
          </span>
        }
      />
      <div className="flex flex-1 flex-col px-5 py-5">
        <p className="text-fg text-[16px] font-semibold">
          {stamps.length === 0
            ? "No stamps yet"
            : `Level ${top} reached${sample ? " (sample)" : ""}`}
        </p>
        <p className="text-subtle mt-1 text-[14px] leading-relaxed">
          One passport holds every level. Each pass is stamped here with its date, round and score.
        </p>
        <ul className="mt-5 grid flex-1 grid-cols-3 content-center gap-3">
          {LEVELS.map((level) => {
            const stamp = byLevel.get(level);
            return (
              <li key={level} className="grid place-items-center">
                {stamp ? (
                  <div className="border-accent text-accent grid aspect-square w-full -rotate-6 place-items-center rounded-full border-[3px] border-double p-2 text-center">
                    <span className="font-ocr leading-tight">
                      <span className="block text-[10px] font-bold tracking-[0.08em]">LEVEL</span>
                      <span className="block text-[30px] leading-none font-bold">{level}</span>
                      <span className="block text-[11px] font-bold">{stamp.score}%</span>
                      <span className="mt-0.5 block text-[9px] font-semibold tracking-[0.04em]">
                        {stamp.date.toUpperCase()}
                      </span>
                      <span className="block text-[9px] font-semibold tracking-[0.04em]">
                        {stamp.round === "centre" ? "PW CENTRE" : "ONLINE"}
                      </span>
                    </span>
                  </div>
                ) : level < top ? (
                  <div className="border-accent/40 text-accent/70 grid aspect-square w-full place-items-center rounded-full border-2 p-2 text-center">
                    <span className="font-ocr leading-tight">
                      <span className="block text-[10px] font-bold tracking-[0.08em]">LEVEL</span>
                      <span className="block text-[26px] leading-none font-bold">{level}</span>
                      <span className="mt-1 block text-[9px] font-semibold tracking-[0.04em]">
                        COVERED BY L{top}
                      </span>
                    </span>
                  </div>
                ) : (
                  <div className="border-line text-subtle grid aspect-square w-full place-items-center rounded-full border-2 border-dashed p-2 text-center">
                    <span className="font-ocr leading-tight">
                      <span className="block text-[10px] font-bold tracking-[0.08em]">LEVEL</span>
                      <span className="block text-[26px] leading-none font-bold">{level}</span>
                      <span className="mt-1 block text-[10px] font-semibold">
                        {passMarkShort(level)}
                      </span>
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <footer className="bg-ink font-ocr px-5 py-3 text-[11px] font-bold tracking-[0.06em] text-white/80 uppercase">
        Pass marks · L1 40% · L2 40% · L3 over 60%
      </footer>
    </article>
  );
}
