"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  Home,
  Info,
  Laptop,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { bookRoundAction } from "@/app/qualify/actions";
import { RolesField, fieldLabel } from "@/components/apply/ProfileFields";
import { addRole } from "@/lib/profile/strength";
import { MAX_TARGET_ROLES } from "@/lib/validators/profile";
import Dropdown from "@/components/ui/Dropdown";
import BringWithYou from "@/components/qualify/BringWithYou";
import { passMarkPhrase, type JobRoundModeValue, type LevelValue } from "@/lib/constants";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { findLevelConfig, sortedLevels } from "@/lib/cms/helpers";
import type { CmsContentConfig, CmsLevelConfig, CmsRulesConfig } from "@/lib/cms/types";
import {
  CENTRE_BRAND_LABELS,
  formatKm,
  mapsUrl,
  sortCentres,
  type Centre,
  type LatLng,
} from "@/lib/qualify/centres";
import { reattemptWait, roundFormatFor, type RoundModeValue } from "@/lib/qualify/rules";

export type DayOption = { key: string; weekday: string; day: string; month: string };
export type SlotOption = { at: string; label: string; open: boolean; reason: string };

type Props = {
  jobId: string | null;
  rolePicker?: { roles: string[]; options: string[] } | null;
  days: DayOption[];
  onlineSlots: Record<string, SlotOption[]>;
  centreSlots: Record<string, Record<string, SlotOption[]>>;
  centres: Centre[];
  userCity: string | null;
  hasPassportLevel: number | null;
  lastScore: number | null;
  /** The job poster's level. Null when booking without a job: the learner picks. */
  jobLevel: LevelValue | null;
  /** The job poster's exam mode choice. Null when booking without a job. */
  jobRoundMode?: JobRoundModeValue | null;
  levels?: CmsLevelConfig[];
  rules?: CmsRulesConfig;
  copy?: CmsContentConfig["passport"];
};

export default function BookingForm({
  jobId,
  rolePicker,
  days,
  onlineSlots,
  centreSlots,
  centres,
  userCity,
  hasPassportLevel,
  lastScore,
  jobLevel,
  jobRoundMode = null,
  levels = DEFAULT_CMS_CONFIG.levels,
  rules = DEFAULT_CMS_CONFIG.rules,
  copy = DEFAULT_CMS_CONFIG.content.passport,
}: Props) {
  const router = useRouter();
  const orderedLevels = sortedLevels(levels);
  const maxLevel = orderedLevels[orderedLevels.length - 1]?.level ?? 3;
  const maxOnlineLevel =
    orderedLevels.filter((l) => l.online).reduce((m, l) => Math.max(m, l.level), 0) || 0;
  const formatMap = roundFormatFor(rules, orderedLevels);
  const noCentres = centres.length === 0;
  const held = hasPassportLevel ?? 0;
  const firstOpen = (Math.min(maxLevel, held + 1) || 1) as LevelValue;
  const [pickedLevel, setPickedLevel] = useState<LevelValue>(firstOpen);
  const level: LevelValue = jobLevel ?? pickedLevel;
  const [targetRoles, setTargetRoles] = useState(rolePicker?.roles.slice(0, MAX_TARGET_ROLES) ?? []);
  const overviewOnline = Boolean(rolePicker) && level <= 3;
  const levelInfo = findLevelConfig(orderedLevels, level);
  const centreOnly = jobRoundMode !== null ? jobRoundMode === "CENTRE" : !overviewOnline && !levelInfo.online;
  const onlineOnly = jobRoundMode === "ONLINE";
  const upgrade = held > 0 && level > held;
  const [chosenMode, setMode] = useState<RoundModeValue>(
    centreOnly && !noCentres ? "CENTRE" : "ONLINE",
  );
  const mode: RoundModeValue = centreOnly ? "CENTRE" : onlineOnly ? "ONLINE" : chosenMode;
  const [here, setHere] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState<"idle" | "asking" | "denied" | "unavailable">("idle");
  const [pickedCentre, setPickedCentre] = useState<string | null>(null);
  const sorted = useMemo(() => sortCentres(centres, here, userCity), [centres, here, userCity]);
  const centreId = pickedCentre ?? sorted[0]?.id ?? "";
  const [day, setDay] = useState(days[0]?.key ?? "");
  const [slotAt, setSlotAt] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const centre = sorted.find((c) => c.id === centreId) ?? null;

  function locate() {
    if (!("geolocation" in navigator)) {
      setLocating("unavailable");
      return;
    }
    setLocating("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHere({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocating("idle");
      },
      (err) => setLocating(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }

  useEffect(() => {
    if (noCentres || !navigator.permissions) return;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted") locate();
      })
      .catch(() => undefined);
  }, [noCentres]);
  const slotsByDay = mode === "ONLINE" ? onlineSlots : (centreSlots[centreId] ?? {});
  // Only bookable days and times are shown. Nothing reads as full or closed.
  const openDays = days.filter((d) => (slotsByDay[d.key] ?? []).some((s) => s.open));
  const activeDay = openDays.some((d) => d.key === day) ? day : (openDays[0]?.key ?? day);
  const slots = (slotsByDay[activeDay] ?? []).filter((s) => s.open);
  const chosen =
    Object.values(slotsByDay)
      .flat()
      .find((s) => s.at === slotAt && s.open) ?? null;
  const chosenDay = days.find((d) => (slotsByDay[d.key] ?? []).some((s) => s.at === slotAt));

  function pickMode(next: RoundModeValue) {
    setMode(next);
    setSlotAt("");
    setError("");
    if (next === "CENTRE" && !here && locating === "idle") locate();
  }

  function book() {
    if (!chosen) return;
    setError("");
    startTransition(async () => {
      const result = await bookRoundAction({
        mode,
        centreId: mode === "CENTRE" ? centreId : null,
        slotAt: chosen.at,
        jobId,
        targetLevel: level,
        targetRoles: rolePicker ? targetRoles : undefined,
      });
      if (result.ok) {
        router.push(`/qualify/${result.passCode}${jobId ? `?job=${jobId}` : ""}`);
        router.refresh();
      } else {
        setError(result.error);
        router.refresh();
      }
    });
  }

  return (
    <div className="mt-6">
      <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight">
        {copy.bookingHeading}
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {upgrade
          ? `One proctored round. Pass it to move up to Level ${level}, with a fresh ${rules.passportValidMonths} months and ${rules.applicationsPerPassport} applications.`
          : `One proctored round. Pass it for a Level ${level} passport: ${rules.applicationsPerPassport} applications over ${rules.passportValidMonths} months.`}
      </p>

      {rolePicker && (
        <section className="mt-7 max-w-xl">
          <label className={fieldLabel} htmlFor="booking-target-role">Target your role</label>
          <p className="text-subtle mb-2 text-sm">
            Add up to {MAX_TARGET_ROLES} roles. We assign one assessment using the first role that matches an available test.
          </p>
          <RolesField
            id="booking-target-role"
            roles={targetRoles}
            options={rolePicker.options}
            max={MAX_TARGET_ROLES}
            onAdd={(role) => setTargetRoles((roles) => addRole(roles, role))}
            onRemove={(role) => setTargetRoles((roles) => roles.filter((item) => item !== role))}
          />
        </section>
      )}

      {jobLevel === null ? (
        <>
          <h2 className="text-fg mt-7 text-[19px] font-bold">Which level?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Level">
            {orderedLevels.map((lvl) => {
              const l = lvl.level;
              const covered = l <= held;
              const on = l === level;
              return (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={covered}
                  onClick={() => {
                    setPickedLevel(l);
                    setSlotAt("");
                    setError("");
                  }}
                  className={`bg-surface flex flex-col items-start rounded-2xl p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                    on ? "border-fg border-[1.5px]" : "border-line hover:bg-canvas border"
                  }`}
                >
                  <span className="text-fg text-[17px] font-semibold">Level {l}</span>
                  <span className="text-subtle text-sm">{lvl.name}</span>
                  <span className="text-accent mt-2 text-[14px] font-semibold">
                    Pass with {passMarkPhrase(l, orderedLevels)}
                  </span>
                  <span className="text-subtle mt-0.5 text-[13px]">
                    {covered ? `Your passport covers it` : rolePicker && l <= 3 ? "Online or PW centre" : lvl.where}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <p className="bg-canvas text-fg mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-[15px] leading-relaxed">
          <Info size={16} className="text-accent mt-0.5 shrink-0" aria-hidden />
          <span>
            This job needs <span className="font-semibold">Level {level}</span>, set by the company.
            Pass with {passMarkPhrase(level, orderedLevels)}.
          </span>
        </p>
      )}

      <h2 className="text-fg mt-7 text-[19px] font-bold">
        {centreOnly || onlineOnly ? "Where you'll take it" : "How do you want to take it?"}
      </h2>
      {centreOnly && (
        <p className="bg-accent-soft text-fg mt-3 flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-relaxed">
          <Info size={15} className="text-accent mt-0.5 shrink-0" aria-hidden />
          {jobRoundMode === "CENTRE"
            ? "Rounds for this job run only at a PW centre."
            : `Level ${level} rounds run only at a PW centre.`}
        </p>
      )}
      {onlineOnly && (
        <p className="bg-accent-soft text-fg mt-3 flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-relaxed">
          <Info size={15} className="text-accent mt-0.5 shrink-0" aria-hidden />
          Rounds for this job run online.
        </p>
      )}
      <div
        className={`mt-3 grid gap-3 ${centreOnly || onlineOnly ? "" : "sm:grid-cols-2"}`}
        role="radiogroup"
        aria-label="Round type"
      >
        {!centreOnly && (
          <ModeCard
            icon={Home}
            title={/^online from home$/i.test(formatMap.ONLINE.title.trim()) ? "Online" : formatMap.ONLINE.title}
            level={
              jobRoundMode !== null
                ? `Level ${level}`
                : maxOnlineLevel > 0
                  ? `Up to Level ${overviewOnline ? Math.max(3, maxOnlineLevel) : maxOnlineLevel}`
                  : "Online"
            }
            meta={`${formatMap.ONLINE.questions} questions ${formatMap.ONLINE.minutes} min ${formatMap.ONLINE.areas} areas`}
            selected={mode === "ONLINE"}
            onSelect={() => pickMode("ONLINE")}
          />
        )}
        {!onlineOnly && (
          <ModeCard
            icon={Building2}
            title={formatMap.CENTRE.title}
            level={jobRoundMode !== null ? `Level ${level}` : `Up to Level ${maxLevel}`}
            meta={`${formatMap.CENTRE.questions} questions ${formatMap.CENTRE.minutes} min ${formatMap.CENTRE.areas} areas`}
            selected={mode === "CENTRE"}
            disabled={noCentres}
            disabledNote="This job's round is online only. No PW centre was picked for it."
            onSelect={() => pickMode("CENTRE")}
          />
        )}
      </div>
      <p className="text-subtle mt-3 flex items-start gap-2 text-sm leading-relaxed">
        <Info size={15} className="mt-0.5 shrink-0" aria-hidden />
        {copy.bookingFailureNote}
        {lastScore !== null ? ` Your last score was ${lastScore}%.` : ""}
      </p>

      {mode === "CENTRE" && centre && (
        <section className="mt-8" aria-labelledby="centre-heading">
          <h2 id="centre-heading" className="text-fg text-[19px] font-bold">
            Choose your centre
          </h2>
          <p className="text-subtle mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {here ? (
              <>
                <LocateFixed size={14} className="text-success" aria-hidden />
                Nearest first, by distance from you.
              </>
            ) : locating === "asking" ? (
              "Finding your location to show the nearest centres first…"
            ) : (
              <>
                {locating === "denied"
                  ? `Location is off for this site, so ${userCity ? `centres near ${userCity} come first` : "centres are A to Z by city"}.`
                  : userCity
                    ? `Centres near ${userCity} first.`
                    : "Centres A to Z by city."}
                {locating !== "denied" && (
                  <button
                    type="button"
                    onClick={locate}
                    className="text-accent inline-flex items-center gap-1 font-semibold"
                  >
                    <LocateFixed size={14} aria-hidden />
                    Use my location
                  </button>
                )}
              </>
            )}
          </p>
          <Dropdown
            label="Centre"
            value={centreId}
            onChange={(id) => {
              setPickedCentre(id);
              setSlotAt("");
            }}
            options={sorted.map((c) => ({
              value: c.id,
              label: `${c.name} ${c.km !== null ? formatKm(c.km) : c.city}`,
            }))}
            icon={MapPin}
            triggerClassName="ui-input mt-3 h-13 w-full justify-between text-[16px]"
            menuClassName="w-full"
          />
          <div className="border-line bg-surface mt-3 overflow-hidden rounded-2xl border">
            <MapArt />
            <div className="flex items-start gap-3 p-4">
              <span className="min-w-0 flex-1">
                <span className="text-fg block text-[16px] font-semibold">{centre.name}</span>
                <span className="text-subtle block text-[15px]">
                  {[centre.address, centre.city, centre.pincode].filter(Boolean).join(", ")}
                </span>
                <span className="text-subtle mt-1 block text-[13px]">
                  {CENTRE_BRAND_LABELS[centre.brand]}
                  {centre.km !== null ? ` ${formatKm(centre.km)} away` : ""}
                </span>
              </span>
              <a
                href={mapsUrl(centre)}
                target="_blank"
                rel="noopener noreferrer"
                className="border-line text-fg hover:bg-canvas flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold"
              >
                <Navigation size={14} aria-hidden />
                Google Maps
              </a>
            </div>
          </div>
        </section>
      )}

      <section className="mt-8" aria-labelledby="when-heading">
        <h2 id="when-heading" className="text-fg text-[19px] font-bold">
          When?
        </h2>
        {mode === "ONLINE" ? (
          <div className="bg-accent-soft mt-3 flex items-start gap-3 rounded-2xl p-4">
            <Laptop size={20} className="text-accent mt-0.5 shrink-0" aria-hidden />
            <p className="text-fg text-[15px] leading-relaxed">
              <span className="font-semibold">Laptop or desktop only.</span> The round won&apos;t
              open on a phone. You need a webcam and a steady connection for{" "}
              {formatMap.ONLINE.minutes} minutes.
            </p>
          </div>
        ) : (
          <div className="bg-canvas mt-3 flex items-start gap-3 rounded-2xl p-4">
            <Smartphone size={20} className="text-subtle mt-0.5 shrink-0" aria-hidden />
            <p className="text-fg text-[15px] leading-relaxed">
              The centre gives you a computer. Your phone stays in a locker during the round.
            </p>
          </div>
        )}

        <p className="text-fg mt-5 text-[15px] font-semibold">Pick a time</p>
        <div
          className="-mx-4 mt-2.5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Day"
        >
          {openDays.map((d) => {
            const on = d.key === activeDay;
            return (
              <button
                key={d.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setDay(d.key)}
                className={`flex min-w-[4.5rem] shrink-0 flex-col items-center rounded-2xl border px-3 py-3.5 transition-colors md:w-16 md:min-w-0 md:px-0 md:py-2.5 ${
                  on
                    ? "border-fg bg-fg text-canvas"
                    : "border-line bg-surface text-fg hover:bg-canvas"
                }`}
              >
                <span className={`text-[13px] ${on ? "text-canvas/75" : "text-subtle"}`}>
                  {d.weekday}
                </span>
                <span className="text-[20px] leading-tight font-bold">{d.day}</span>
                <span className={`text-[13px] ${on ? "text-canvas/75" : "text-subtle"}`}>
                  {d.month}
                </span>
              </button>
            );
          })}
        </div>

        {slots.length === 0 ? (
          <p className="text-subtle mt-4 text-[15px]">
            New times open every morning. Check back tomorrow.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Time">
            {slots.map((s) => {
              const on = s.at === slotAt;
              return (
                <button
                  key={s.at}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setSlotAt(s.at)}
                  className={`flex h-14 items-center justify-center rounded-xl border text-[15px] font-semibold transition-colors ${
                    on
                      ? "border-accent bg-accent text-white"
                      : "border-line bg-surface text-fg hover:bg-canvas"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {mode === "CENTRE" && <BringWithYou />}

      <p className="text-subtle mt-6 flex items-start gap-2 text-sm leading-relaxed">
        <RotateCcw size={15} className="mt-0.5 shrink-0" aria-hidden />
        If you don&apos;t clear it, you can book again {reattemptWait(rules.reattemptDays)}.
      </p>

      {error && (
        <p
          role="alert"
          className="bg-danger-soft text-danger mt-5 rounded-xl px-4 py-3 text-[15px]"
        >
          {error}
        </p>
      )}

      <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:static lg:mt-8 lg:rounded-2xl lg:border lg:pb-0">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 lg:max-w-none lg:px-5 lg:py-4">
          <p className="min-w-0 flex-1 text-sm leading-snug" aria-live="polite">
            {chosen && chosenDay ? (
              <>
                <span className="text-fg block font-semibold">
                  {chosenDay.weekday} {chosenDay.day} {chosenDay.month} {chosen.label}
                </span>
                <span className="text-subtle block truncate">
                  {mode === "CENTRE" ? centre?.name : "Online"}
                </span>
              </>
            ) : (
              <span className="text-subtle">Pick a time to book</span>
            )}
          </p>
          <button
            type="button"
            onClick={book}
            disabled={!chosen || pending || Boolean(rolePicker && targetRoles.length === 0)}
            className="bg-fg text-canvas h-12 shrink-0 rounded-2xl px-6 text-[16px] font-semibold transition-opacity disabled:opacity-40"
          >
            {pending ? "Booking…" : "Book this slot"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ModeCard({
  icon: Icon,
  title,
  level,
  meta,
  selected,
  onSelect,
  disabled = false,
  disabledNote,
  recommended = false,
}: {
  icon: LucideIcon;
  title: string;
  level: string;
  meta: string;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  disabledNote?: string;
  recommended?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`bg-surface relative flex flex-col items-start rounded-2xl p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
        selected ? "border-fg border-[1.5px]" : "border-line hover:bg-canvas border"
      }`}
    >
      <span className="flex w-full items-center justify-between">
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl ${
            selected ? "bg-accent text-white" : "bg-canvas text-fg"
          }`}
        >
          <Icon size={19} aria-hidden />
        </span>
        {selected ? (
          <span className="bg-fg text-canvas grid h-6 w-6 place-items-center rounded-full">
            <Check size={14} strokeWidth={3} aria-hidden />
          </span>
        ) : (
          recommended && (
            <span className="bg-accent-soft text-accent rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Highest level
            </span>
          )
        )}
      </span>
      <span className="text-fg mt-3 text-[17px] font-semibold">{title}</span>
      <span className="text-accent text-[15px] font-semibold">{level}</span>
      <span className="text-subtle mt-1 text-sm">{meta}</span>
      {disabled && disabledNote && <span className="text-subtle mt-2 text-sm">{disabledNote}</span>}
    </button>
  );
}

function MapArt() {
  return (
    <div className="bg-canvas relative h-28 overflow-hidden" aria-hidden>
      <svg
        className="text-line absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
        viewBox="0 0 400 112"
      >
        <g stroke="currentColor" strokeWidth="10" fill="none" strokeLinecap="round">
          <path d="M-10 70 C 80 60, 140 90, 230 62 S 360 40, 420 52" />
          <path d="M120 -10 L 150 130" />
          <path d="M290 -10 C 280 40, 300 80, 270 130" />
        </g>
        <g stroke="currentColor" strokeWidth="4" fill="none" opacity="0.7">
          <path d="M-10 28 L 420 18" />
          <path d="M40 -10 L 60 130" />
          <path d="M-10 100 L 420 108" />
          <path d="M350 -10 L 340 130" />
        </g>
      </svg>
      <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full">
        <span className="bg-accent grid h-9 w-9 [transform:rotate(45deg)] place-items-center rounded-full rounded-br-none text-white shadow-md">
          <MapPin size={16} className="[transform:rotate(-45deg)]" />
        </span>
      </span>
    </div>
  );
}
