import BrandLogo from "@/components/layout/BrandLogo";
import SkillChips from "@/components/passport/SkillChips";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsLevelConfig } from "@/lib/cms/types";
import {
  CARD_AREAS,
  CARD_SKILLS,
  initials,
  passMarksFromLevels,
  samplePattern,
  type PassportView,
  type ScoreTrackMark,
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

function scoreLabel(score: number) {
  if (score >= 80) return "Outstanding";
  if (score >= 61) return "Proficient";
  if (score >= 40) return "Satisfactory";
  return null;
}

function LevelRing({ level, score }: { level: number | string; score: number }) {
  const r = 35;
  const circumference = 2 * Math.PI * r;
  const filled = (Math.min(100, Math.max(0, score)) / 100) * circumference;
  return (
    <div className="relative h-16 w-16 shrink-0 sm:h-20 sm:w-20">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden>
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="rgb(255 255 255 / 0.12)"
          strokeWidth="6"
        />
        {filled > 0 && (
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="block text-[24px] leading-none font-bold text-white sm:text-[28px]">
          {level}
        </span>
        <span className="mt-1.5 block pl-[0.16em] text-[9px] leading-none font-semibold tracking-[0.16em] text-white/65">
          LEVEL
        </span>
      </div>
    </div>
  );
}

function ScoreTrack({
  score,
  marks,
  marker = true,
}: {
  score: number;
  marks: ScoreTrackMark[];
  marker?: boolean;
}) {
  const first = marks[0]?.at ?? 40;
  const last = marks[marks.length - 1]?.at ?? first;
  const clamp = Math.min(100, Math.max(0, score));
  return (
    // Inset by the thumb's radius so a 0% or 100% thumb stays inside the panel.
    <div className="mt-3 px-2.5 sm:mt-4">
      <div className="relative h-2 rounded-full bg-white/12">
        <span
          className="absolute inset-y-0 rounded-l-full bg-white/10"
          style={{ left: 0, width: `${first}%` }}
        />
        {last > first && (
          <span
            className="bg-accent/50 absolute inset-y-0"
            style={{ left: `${first}%`, width: `${last - first}%` }}
          />
        )}
        <span
          className="bg-accent absolute inset-y-0 rounded-r-full"
          style={{ left: `${last}%`, width: `${Math.max(0, 100 - last)}%` }}
        />
        {marker && (
          <span
            aria-hidden
            className="border-accent absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-white shadow"
            style={{ left: `${clamp}%` }}
          />
        )}
      </div>
      <div
        className="relative mt-2.5 h-4 text-[11px] leading-4 font-semibold text-white/55"
        aria-hidden
      >
        {marks.map((mark, i) => {
          const text = (
            <>
              {mark.label} <span className="text-white/35">{mark.levels}</span>
            </>
          );
          // The first label ends at its mark and the last starts at it, so neighbours
          // never collide. min-width: max-content pins a label that would spill past
          // either end of the bar to that end instead.
          if (i === 0 && marks.length > 1)
            return (
              <span
                key={`${mark.at}-${mark.levels}`}
                className="absolute left-0 min-w-max pr-1.5 text-right whitespace-nowrap"
                style={{ width: `${mark.at}%` }}
              >
                {text}
              </span>
            );
          if (i === marks.length - 1)
            return (
              <span
                key={`${mark.at}-${mark.levels}`}
                className="absolute right-0 min-w-max pl-1.5 text-left whitespace-nowrap"
                style={{ width: `${100 - mark.at}%` }}
              >
                {text}
              </span>
            );
          return (
            <span
              key={`${mark.at}-${mark.levels}`}
              className="absolute -translate-x-1/2 whitespace-nowrap"
              style={{ left: `${mark.at}%` }}
            >
              {text}
            </span>
          );
        })}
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
    <header className="bg-ink flex items-center justify-between gap-3 px-5 py-3 sm:py-4">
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
  levels?: readonly CmsLevelConfig[];
  /** Makes the "+N" assessed skills chip a button, for the popup with every assessed topic. */
  onMoreAssessed?: () => void;
  /** Makes the "+N" skills chip a button, for the popup with every skill. */
  onMoreSkills?: () => void;
  /** Makes "+N more areas" a button, for the popup with every area score. */
  onMoreAreas?: () => void;
  /**
   * From tablet up, grow to the height of the column it sits in (next to taller text),
   * sharing the extra room evenly between its sections.
   */
  stretch?: boolean;
};

/** The passport card. PassportPanel wraps it with the skills popup. */
export function passportDisplayAreas<T extends { label: string }>(areas: T[]): T[] {
  return areas.filter(
    ({ label }) => !/^\s*(?:mcq|multiple[\s_-]+choice)\b/i.test(label),
  );
}

export default function PassportCard({
  passport,
  sample = false,
  notIssued = false,
  levels,
  onMoreAssessed,
  onMoreSkills,
  onMoreAreas,
  stretch = false,
}: Props) {
  const activeLevels = levels && levels.length > 0 ? levels : DEFAULT_CMS_CONFIG.levels;
  const marks = passMarksFromLevels(activeLevels);
  const label = notIssued ? "Earn your level" : scoreLabel(passport.score);
  const displayAreas = passportDisplayAreas(passport.areas);
  const areas = displayAreas.slice(0, CARD_AREAS);
  const moreAreas = displayAreas.length - areas.length;
  const assessedSkills = passport.assessedSkills ?? [];

  return (
    <article
      aria-label={`PW Job Passport for ${passport.name}`}
      className={`border-line bg-surface @container relative overflow-hidden rounded-[26px] border shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)] ${
        stretch ? "md:flex md:h-full md:flex-col" : ""
      }`}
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

      <div className="flex gap-3 px-4 pt-4 sm:gap-4 sm:px-5 sm:pt-5">
        <PassportPhoto
          name={passport.name}
          photoUrl={passport.photoUrl}
          className="h-16 w-16 rounded-xl text-2xl sm:h-20 sm:w-20"
        />
        <div className="min-w-0 flex-1">
          <p className={LABEL}>Name</p>
          <p className="text-fg font-ocr mt-0.5 line-clamp-2 text-[17px] leading-tight font-bold tracking-[0.01em] break-words sm:text-[20px]">
            {passport.name}
          </p>
          {passport.stage && (
            <p className="text-subtle font-ocr mt-1 line-clamp-2 text-[13px] leading-snug tracking-[0.01em] break-words sm:text-[14px]">
              {passport.stage}
            </p>
          )}
          <p className={`${LABEL} mt-3 sm:mt-4`}>Passport ID</p>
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
                  : `Pattern for ${passport.hunterId}, verify by Passport ID`
              }
            />
          </div>
          {sample && <p className={`${LABEL} mt-2 text-[10px]`}>Sample</p>}
        </div>
      </div>

      {stretch && <div aria-hidden className="hidden md:block md:flex-1" />}
      <div className="bg-ink mx-3 mt-4 flex items-center gap-4 rounded-2xl py-3.5 pr-3 pl-4 sm:mt-5 sm:py-5 sm:pl-5">
        <LevelRing
          level={notIssued ? "–" : passport.level}
          score={notIssued ? 0 : passport.score}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 pr-2.5">
            {label && (
              <span className="text-accent font-ocr text-[11px] font-bold tracking-wide uppercase @sm:text-[13px]">
                {label}
              </span>
            )}
            {notIssued ? (
              <span className="text-[13px] font-semibold text-white/80">
                {marks[0]?.at ?? 40}% to qualify
              </span>
            ) : (
              <span className="ml-auto flex items-baseline gap-1.5 text-white">
                <span className="text-xs font-medium text-white/75">Score</span>
                <span className="font-ocr text-[20px] font-bold">{passport.score}%</span>
              </span>
            )}
          </div>
          <ScoreTrack score={passport.score} marks={marks} marker={!notIssued} />
        </div>
      </div>

      {stretch && <div aria-hidden className="hidden md:block md:flex-1" />}
      {areas.length > 0 && (
        <dl className="grid grid-cols-4 gap-x-3 gap-y-3 px-4 pt-4 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-4 sm:px-5 sm:pt-5 @sm:grid-cols-4 @sm:gap-3">
          {areas.map((area) => (
            <div key={area.label} className="flex min-w-0 flex-col">
              <dt
                title={area.label}
                className={`${LABEL} truncate text-[10px] leading-tight sm:line-clamp-2 sm:min-h-[2.5em] sm:whitespace-normal`}
              >
                {area.label}
              </dt>
              <dd className="text-fg font-ocr mt-0.5 text-[18px] font-bold sm:mt-1 sm:text-[20px]">
                {notIssued ? "–" : area.score}
              </dd>
              <div className="bg-line mt-1.5 h-1 rounded-full sm:mt-2" aria-hidden>
                <div
                  className="bg-fg h-full rounded-full"
                  style={{ width: `${notIssued ? 0 : area.score}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
      )}
      {moreAreas > 0 && (
        <div className="flex justify-end px-5 pt-2 sm:pt-3">
          {onMoreAreas ? (
            <button
              type="button"
              onClick={onMoreAreas}
              className={`${LABEL} border-line hover:bg-canvas hover:border-fg/40 rounded-lg border px-2.5 py-1 transition-colors`}
            >
              +{moreAreas} more {moreAreas === 1 ? "area" : "areas"}
            </button>
          ) : (
            <span className={LABEL}>
              +{moreAreas} more {moreAreas === 1 ? "area" : "areas"}
            </span>
          )}
        </div>
      )}

      {stretch && <div aria-hidden className="hidden md:block md:flex-1" />}
      {assessedSkills.length > 0 && (
        <div className="border-line relative mt-3 flex items-center justify-between gap-2 overflow-hidden border-t px-4 py-3 sm:mt-5 sm:gap-3 sm:px-5 sm:py-3.5">
          <span className={`${LABEL} shrink-0`}>Verified Skills</span>
          <SkillChips
            skills={assessedSkills}
            variant="assessed"
            max={CARD_SKILLS}
            onMore={onMoreAssessed}
            label="Verified skills"
          />
        </div>
      )}
      <div
        className={`border-line relative flex items-center justify-between gap-2 overflow-hidden border-t px-4 py-3 sm:gap-3 sm:px-5 sm:py-3.5 ${
          assessedSkills.length > 0 ? "bg-canvas/60" : "mt-3 sm:mt-5"
        }`}
      >
        <span className={`${LABEL} shrink-0`}>Skills</span>
        <SkillChips
          skills={passport.skills}
          max={CARD_SKILLS}
          onMore={onMoreSkills}
          label="Skills"
        />
      </div>

      <footer className="bg-accent font-ocr flex items-center justify-between gap-3 px-5 py-3 text-[11px] font-bold tracking-[0.06em] text-[#2a1510] uppercase">
        {notIssued ? (
          <>
            <span>
              {passport.applicationsTotal} applications {passport.validTo}
            </span>
            <span>Not issued</span>
          </>
        ) : (
          <>
            <span>
              {passport.applicationsLeft} of {passport.applicationsTotal} applications left
            </span>
            <span>{sample ? `Valid for ${passport.validTo}` : `Valid to ${passport.validTo}`}</span>
          </>
        )}
      </footer>
    </article>
  );
}
