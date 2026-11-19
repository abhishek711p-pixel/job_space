"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  Home,
  IdCard,
  Info,
  Laptop,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
  Smartphone,
  Ticket,
  Timer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { bookRoundAction } from "@/app/qualify/actions";
import Dropdown from "@/components/ui/Dropdown";
import PrepCourseCard from "@/components/qualify/PrepCourseCard";
import { LEVEL_INFO } from "@/lib/constants";
import {
  CENTRE_BRAND_LABELS,
  formatKm,
  mapsUrl,
  sortCentres,
  type Centre,
  type LatLng,
} from "@/lib/qualify/centres";
import { REATTEMPT_DAYS, ROUND_FORMAT, type RoundModeValue } from "@/lib/qualify/rules";

export type DayOption = { key: string; weekday: string; day: string; month: string };
export type SlotOption = { at: string; label: string; open: boolean; reason: string };

type Props = {
  jobId: string | null;
  days: DayOption[];
  onlineSlots: Record<string, SlotOption[]>;
  centreSlots: Record<string, Record<string, SlotOption[]>>;
  /** The centres this booking can use: the job's picks, or every active centre. */
  centres: Centre[];
  /** Fallback order when the browser can't share a location: their city first. */
  userCity: string | null;
  hasPassportLevel: number | null;
  lastScore: number | null;
  /** Level 3 jobs: an online round can't reach the level, so only the centre is offered. */
  centreOnly?: boolean;
};

const REASON: Record<string, string> = { full: "Full", soon: "Closed", closed: "Closed" };

const BRING = [
  { icon: IdCard, text: "A government photo ID: Aadhaar, PAN, passport or driving licence" },
  { icon: Ticket, text: "Your booking pass, on your phone or printed" },
  { icon: Timer, text: "Arrive 20 minutes early. Late entry isn't allowed." },
];

export default function BookingForm({
  jobId,
  days,
  onlineSlots,
  centreSlots,
  centres,
  userCity,
  hasPassportLevel,
  lastScore,
  centreOnly = false,
}: Props) {
  const router = useRouter();
  const noCentres = centres.length === 0;
  const [mode, setMode] = useState<RoundModeValue>(
    (centreOnly || hasPassportLevel === 2) && !noCentres ? "CENTRE" : "ONLINE",
  );
  // Where the learner is, only in this browser tab: never sent to the server.
  const [here, setHere] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState<"idle" | "asking" | "denied" | "unavailable">("idle");
  const [pickedCentre, setPickedCentre] = useState<string | null>(null);
  const sorted = useMemo(() => sortCentres(centres, here, userCity), [centres, here, userCity]);
  // Nearest first, and the nearest is chosen until the learner picks another.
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

  // Location already allowed for this site: sort by distance straight away, no prompt.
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
  const slots = slotsByDay[day] ?? [];
  const chosen =
    Object.values(slotsByDay)
      .flat()
      .find((s) => s.at === slotAt && s.open) ?? null;
  const chosenDay = days.find((d) => (slotsByDay[d.key] ?? []).some((s) => s.at === slotAt));

  function pickMode(next: RoundModeValue) {
    setMode(next);
    setSlotAt("");
    setError("");
    // Asking only when they choose a centre round, so the prompt makes sense.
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
        Book your Qualification round
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        One proctored round. Your score sets your passport level, and the passport is valid for 3
        months.
      </p>

      {/* Mode */}
      <h2 className="text-fg mt-7 text-[19px] font-bold">
        {centreOnly ? "Where you'll take it" : "How do you want to take it?"}
      </h2>
      {centreOnly && (
        <p className="bg-accent-soft text-fg mt-3 flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-relaxed">
          <Info size={15} className="text-accent mt-0.5 shrink-0" aria-hidden />
          This job needs Level 3, which is given only at a PW centre. So this round is at a centre.
        </p>
      )}
      <div
        className={`mt-3 grid gap-3 ${centreOnly ? "" : "sm:grid-cols-2"}`}
        role="radiogroup"
        aria-label="Round type"
      >
        {!centreOnly && (
          <ModeCard
            icon={Home}
            title={ROUND_FORMAT.ONLINE.title}
            level="Up to Level 2"
            meta={`${ROUND_FORMAT.ONLINE.questions} questions · ${ROUND_FORMAT.ONLINE.minutes} min · ${ROUND_FORMAT.ONLINE.areas} areas`}
            selected={mode === "ONLINE"}
            disabled={hasPassportLevel === 2}
            disabledNote="You're already Level 2. Level 3 needs a centre round."
            onSelect={() => pickMode("ONLINE")}
          />
        )}
        <ModeCard
          icon={Building2}
          title={ROUND_FORMAT.CENTRE.title}
          level="Up to Level 3"
          meta={`${ROUND_FORMAT.CENTRE.questions} questions · ${ROUND_FORMAT.CENTRE.minutes} min · ${ROUND_FORMAT.CENTRE.areas} areas`}
          selected={mode === "CENTRE"}
          disabled={noCentres}
          disabledNote="This job's round is online only. No PW centre was picked for it."
          onSelect={() => pickMode("CENTRE")}
          recommended={!noCentres && !centreOnly}
        />
      </div>
      <p className="text-subtle mt-3 flex items-start gap-2 text-sm leading-relaxed">
        <Info size={15} className="mt-0.5 shrink-0" aria-hidden />
        {LEVEL_INFO[1].minScore}% to qualify. Level 3 needs {LEVEL_INFO[3].minScore}% and is only
        given at a PW centre.
        {lastScore !== null ? ` Your last score was ${lastScore}%.` : ""}
      </p>

      {/* Centre */}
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
                  ? `Location is off for this site, so ${userCity ? `centres in ${userCity} come first` : "centres are A to Z by city"}.`
                  : userCity
                    ? `Centres in ${userCity} first.`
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
              label: `${c.name} · ${c.km !== null ? formatKm(c.km) : c.city}`,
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
                  {centre.km !== null ? ` · ${formatKm(centre.km)} away` : ""}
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

      {/* When */}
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
              {ROUND_FORMAT.ONLINE.minutes} minutes.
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
          {days.map((d) => {
            const on = d.key === day;
            const any = (slotsByDay[d.key] ?? []).some((s) => s.open);
            return (
              <button
                key={d.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setDay(d.key)}
                className={`flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2.5 transition-colors ${
                  on
                    ? "border-fg bg-fg text-canvas"
                    : "border-line bg-surface text-fg hover:bg-canvas"
                } ${any || on ? "" : "opacity-50"}`}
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

        {slots.every((s) => !s.open) && slots[0]?.reason === "closed" ? (
          <p className="text-subtle mt-4 text-[15px]">
            Centres are closed on Sundays. Pick another day.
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
                  disabled={!s.open}
                  onClick={() => setSlotAt(s.at)}
                  className={`flex h-14 flex-col items-center justify-center rounded-xl border text-[15px] font-semibold transition-colors ${
                    on
                      ? "border-accent bg-accent text-white"
                      : s.open
                        ? "border-line bg-surface text-fg hover:bg-canvas"
                        : "border-line bg-canvas text-subtle cursor-not-allowed line-through decoration-1"
                  }`}
                >
                  {s.label}
                  {!s.open && (
                    <span className="text-xs font-medium no-underline">
                      {REASON[s.reason] ?? "Closed"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {mode === "CENTRE" && (
        <section className="mt-8" aria-labelledby="bring-heading">
          <h2 id="bring-heading" className="text-fg text-[19px] font-bold">
            Bring with you
          </h2>
          <ul className="border-line bg-surface mt-3 divide-y rounded-2xl border">
            {BRING.map(({ icon: Icon, text }) => (
              <li key={text} className="border-line flex items-start gap-3 px-4 py-3.5">
                <Icon size={18} className="text-fg mt-0.5 shrink-0" aria-hidden />
                <span className="text-fg text-[15px] leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-subtle mt-6 flex items-start gap-2 text-sm leading-relaxed">
        <RotateCcw size={15} className="mt-0.5 shrink-0" aria-hidden />
        You can reattempt after {REATTEMPT_DAYS} days. Your best valid score sets your level.
      </p>

      <PrepCourseCard />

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
                  {chosenDay.weekday} {chosenDay.day} {chosenDay.month} · {chosen.label}
                </span>
                <span className="text-subtle block truncate">
                  {mode === "CENTRE" ? centre?.name : "Online from home"}
                </span>
              </>
            ) : (
              <span className="text-subtle">Pick a time to book</span>
            )}
          </p>
          <button
            type="button"
            onClick={book}
            disabled={!chosen || pending}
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

/** A quiet street-map pattern behind the pin. Decorative: the address and Directions carry the info. */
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
