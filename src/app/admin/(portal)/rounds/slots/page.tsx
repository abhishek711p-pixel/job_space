import Notice from "@/components/ui/Notice";
import { Suspense } from "react";
import Link from "@/components/ui/Link";
import SlotLocationPicker from "@/components/admin/SlotLocationPicker";
import { requireAdmin } from "@/lib/admin/auth";
import { saveSlotSchedule } from "@/app/admin/rounds/slot-actions";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import {
  ROSTER_PAGE_SIZE,
  scheduleCentres,
  schedulesFor,
  slotCounts,
  slotRoster,
} from "@/lib/services/qualification-schedule";
import { ONLINE_SCOPE, timesForSchedule, validScheduleDay } from "@/lib/qualify/schedule";
import { formatIstDate, formatIstTime, istDayKey, istInstant } from "@/lib/qualify/rules";
import { formatPhone } from "@/lib/auth/phone";

const path = "/admin/rounds/slots";
const card = "border-line bg-surface rounded-lg border p-4 sm:p-5";
const button = "bg-fg text-canvas rounded-xl px-4 py-2 text-sm font-semibold";
const statuses = {
  BOOKED: "Booked",
  RESULT_DECLARED: "Result declared",
  ABSENT: "Absent",
  CANCELLED: "Cancelled",
};
type Query = Promise<Record<string, string | string[] | undefined>>;

function Editor({
  scope,
  date,
  kind,
  times,
}: {
  scope: string;
  date: string;
  kind: "daily" | "dated";
  times: string[];
}) {
  const daily = kind === "daily";
  const label = daily ? "Daily slots" : "Extra slots for this date";
  return (
    <form action={saveSlotSchedule} className={card}>
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="kind" value={kind} />
      <label htmlFor={kind} className="text-fg block text-base font-semibold">
        {label}
      </label>
      <p className="text-subtle mt-1 text-sm" id={`${kind}-help`}>
        {daily
          ? "Leave blank to close the daily schedule."
          : "Leave blank to remove the extra times for this date."}{" "}
        Use 24-hour IST times separated by commas.
      </p>
      <input
        id={kind}
        aria-describedby={`${kind}-help`}
        name="times"
        className="ui-input mt-3 w-full"
        maxLength={200}
        placeholder="10:00, 14:30"
        defaultValue={times.join(", ")}
      />
      <button className={`${button} mt-3`}>
        {daily ? "Save daily slots" : "Save dated slots"}
      </button>
    </form>
  );
}

async function Slots({ searchParams }: { searchParams: Query }) {
  await requireAdmin(path);
  const query = await searchParams;
  const today = istDayKey(new Date());
  const date = typeof query.date === "string" && validScheduleDay(query.date) ? query.date : today;
  const [cms, centres] = await Promise.all([getPublishedCmsConfig(), scheduleCentres()]);
  const scope = centres.find((centre) => centre.id === query.scope)?.id ?? ONLINE_SCOPE;
  const [schedule, counts] = await Promise.all([
    schedulesFor([scope], [date]),
    slotCounts(scope, date),
  ]);
  const daily =
    schedule.find((row) => row.day === "")?.times ??
    (scope === ONLINE_SCOPE ? cms.rules.onlineRound.slots : cms.rules.centreRound.slots);
  const times = date >= today ? timesForSchedule(schedule, scope, date, cms.rules) : [];
  const byTime = new Map<string, { count: number; cancelled: number }>();
  for (const time of times)
    byTime.set(istInstant(date, time).toISOString(), { count: 0, cancelled: 0 });
  for (const row of counts) {
    const key = row.slotAt.toISOString();
    const tally = byTime.get(key) ?? { count: 0, cancelled: 0 };
    if (row.status === "CANCELLED") tally.cancelled += row._count._all;
    else tally.count += row._count._all;
    byTime.set(key, tally);
  }
  const selected = typeof query.slot === "string" && byTime.has(query.slot) ? query.slot : null;
  const tally = selected ? byTime.get(selected) : undefined;
  const pages = Math.max(
    1,
    Math.ceil(((tally?.count ?? 0) + (tally?.cancelled ?? 0)) / ROSTER_PAGE_SIZE),
  );
  const requestedPage = Number(query.page ?? 1);
  const page = Number.isFinite(requestedPage)
    ? Math.min(pages, Math.max(1, Math.floor(requestedPage)))
    : 1;
  const roster = selected ? await slotRoster(scope, new Date(selected), page) : [];
  const href = (slot: string, p = 1) =>
    `${path}?${new URLSearchParams({ scope, date, slot, page: String(p) })}#registrations`;

  return (
    <div className="mt-5 space-y-5">
      <form action={path} className={`${card} flex flex-wrap items-end gap-3`}>
        <div className="w-full min-w-0 sm:max-w-64">
          <p className="mb-1 text-sm font-semibold">Test location</p>
          <SlotLocationPicker
            key={scope}
            initial={scope}
            options={[
              { value: ONLINE_SCOPE, label: "Online from home" },
              ...centres.map((centre) => ({
                value: centre.id,
                label: `${centre.name} ${centre.city}${centre.active ? "" : " (inactive)"}`,
              })),
            ]}
          />
        </div>
        <div>
          <label htmlFor="slot-date" className="mb-1 block text-sm font-semibold">
            Date (IST)
          </label>
          <input
            id="slot-date"
            className="ui-input"
            type="date"
            name="date"
            defaultValue={date}
            required
          />
        </div>
        <button className={button}>View schedule</button>
      </form>
      {query.notice === "saved" && (
        <Notice clearParam="notice">Schedule saved for new bookings.
        </Notice>
      )}
      {query.notice === "invalid" && (
        <p role="alert" className="text-danger text-sm">
          Check the date and enter up to 24 times in HH:MM format. Dated slots can be edited from
          today onward.
        </p>
      )}
      <div key={`${scope}:${date}:${daily.join()}`} className="grid gap-4 lg:grid-cols-2">
        <Editor scope={scope} date={date} kind="daily" times={daily} />
        {date >= today && (
          <Editor
            key={schedule.find((row) => row.day === date)?.times.join()}
            scope={scope}
            date={date}
            kind="dated"
            times={schedule.find((row) => row.day === date)?.times ?? []}
          />
        )}
      </div>

      <section className={card} aria-labelledby="slot-counts">
        <h2 id="slot-counts" className="text-fg text-lg font-semibold">
          Slots on {formatIstDate(istInstant(date, "12:00"))}
        </h2>
        {byTime.size === 0 ? (
          <p className="text-subtle mt-2 text-sm">No slots or registrations for this date.</p>
        ) : (
          <ul className="divide-line mt-2 divide-y">
            {[...byTime.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([slot, value]) => (
                <li
                  key={slot}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span className="font-semibold">{formatIstTime(new Date(slot))}</span>
                  <Link
                    className="text-accent font-semibold"
                    href={href(slot)}
                    aria-current={slot === selected ? "true" : undefined}
                  >
                    {value.count} registered
                    {value.cancelled > 0 && ` ${value.cancelled} cancelled`}
                    <span className="sr-only"> for {formatIstTime(new Date(slot))}</span>
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </section>

      {selected && (
        <section id="registrations" className={card} aria-labelledby="registrations-title">
          <h2 id="registrations-title" className="text-fg text-lg font-semibold">
            Students at {formatIstTime(new Date(selected))}
          </h2>
          {roster.length === 0 ? (
            <p className="text-subtle mt-2 text-sm">No students registered for this slot.</p>
          ) : (
            <ul className="divide-line mt-2 divide-y">
              {roster.map((booking) => (
                <li key={booking.id} className="grid gap-1 py-3 text-sm sm:grid-cols-2">
                  <div className="min-w-0">
                    <Link href={`/admin/learners/${booking.user.id}`} className="font-semibold">
                      {booking.user.name ?? "Unnamed learner"}
                    </Link>
                    <p className="text-subtle break-all">
                      {[booking.user.email, booking.user.phone && formatPhone(booking.user.phone)]
                        .filter(Boolean)
                        .join(" ") || "No contact details"}
                    </p>
                  </div>
                  <p className="text-subtle sm:text-right">
                    {statuses[booking.status]} {booking.passCode} Booked{" "}
                    {formatIstDate(booking.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav
              aria-label="Registration pages"
              className="mt-4 flex flex-wrap items-center gap-4 text-sm"
            >
              {page > 1 && <Link href={href(selected, page - 1)}>Previous</Link>}
              <span>
                Page {page} of {pages}
              </span>
              {page < pages && <Link href={href(selected, page + 1)}>Next</Link>}
            </nav>
          )}
        </section>
      )}
    </div>
  );
}

export default function SlotSchedulePage({ searchParams }: { searchParams: Query }) {
  return (
    <>
      <Link href="/admin/rounds" className="text-subtle text-sm font-semibold">
        Back to rounds
      </Link>
      <h1 className="text-fg mt-3 text-2xl font-semibold tracking-tight md:text-[28px]">
        Test slots and registrations
      </h1>
      <p className="text-subtle mt-1 text-[15px]">
        Schedule online and PW centre tests. Changes apply to new bookings.
      </p>
      <Suspense
        fallback={
          <p role="status" className="text-subtle mt-5 text-sm">
            Loading slots…
          </p>
        }
      >
        <Slots searchParams={searchParams} />
      </Suspense>
    </>
  );
}
