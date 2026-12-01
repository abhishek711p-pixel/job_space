import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { connection } from "next/server";
import ResultForm from "@/components/admin/ResultForm";
import { formatPhone } from "@/lib/auth/phone";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  roundFormatFor,
  toLevel,
} from "@/lib/qualify/rules";
import { passMarkLabel } from "@/lib/constants";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import {
  countBookingsForAdmin,
  listBookingsForAdmin,
  readAreaScores,
  type AdminBookingFilter,
} from "@/lib/services/qualify";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TABS: { key: AdminBookingFilter; label: string }[] = [
  { key: "open", label: "All booked" },
  { key: "awaiting", label: "Awaiting result" },
  { key: "upcoming", label: "Upcoming" },
  { key: "done", label: "Done" },
];

const STATUS_LABEL: Record<string, string> = {
  RESULT_DECLARED: "Result declared",
  ABSENT: "Absent",
  CANCELLED: "Cancelled",
  BOOKED: "Booked",
};

export default function AdminRoundsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <h1 className="text-fg text-2xl font-bold tracking-tight md:text-3xl">
        Qualification rounds
      </h1>
      <p className="text-subtle mt-1 text-[15px]">
        Each round is for one level, set by the job. Level 1 and Level 2 pass at 40%, Level 3 passes
        above 60% and runs only at a PW centre. Below the pass mark the round fails. A pass issues
        the passport, or upgrades the learner&apos;s passport in place, valid for 3 months from that
        day. Rounds with an automated test id get results automatically; enter the rest here.
      </p>
      <Suspense
        fallback={
          <div className="border-line bg-surface mt-6 h-64 animate-pulse rounded-2xl border" />
        }
      >
        <Rounds searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Rounds({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/rounds");
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "open";
  const requested = Number(typeof sp.page === "string" ? sp.page : 1);
  const now = new Date();
  const [cms, { rows, total, page, pages }, counts] = await Promise.all([
    getPublishedCmsConfig(),
    listBookingsForAdmin(tab, Number.isFinite(requested) ? requested : 1, now),
    countBookingsForAdmin(now),
  ]);
  const formatMap = roundFormatFor(cms.rules, cms.levels);
  const pageHref = (p: number) => `/admin/rounds?tab=${tab}${p > 1 ? `&page=${p}` : ""}`;

  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filter rounds">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/rounds?tab=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              t.key === tab ? "bg-fg text-canvas" : "border-line text-fg hover:bg-canvas border"
            }`}
          >
            {t.label}
            <span className="ml-1.5 tabular-nums opacity-70">{counts[t.key]}</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="border-line bg-surface text-subtle mt-6 rounded-2xl border p-8 text-center text-[15px]">
          {tab === "open"
            ? "No rounds booked yet. Bookings show here the moment a learner books."
            : "Nothing here."}
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((b) => {
            const centre = b.centre;
            const areas = readAreaScores(b.areaScores);
            return (
              <li key={b.id} className="border-line bg-surface rounded-2xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-fg text-[16px] font-semibold">
                      {b.user.name ?? "No name"}{" "}
                      <span className="text-subtle font-normal">· {formatPhone(b.user.phone)}</span>
                    </p>
                    <p className="text-subtle text-sm">
                      {formatIstDay(b.slotAt)}, {formatIstTime(b.slotAt)} ·{" "}
                      {centre ? centre.name : formatMap[b.mode].title}
                      {b.job ? ` · for ${b.job.title} at ${b.job.company.name}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="bg-accent-soft text-accent rounded-lg px-2.5 py-1 text-sm font-semibold">
                      Level {b.targetLevel}
                    </span>
                    <span className="bg-canvas text-fg rounded-lg px-2.5 py-1 font-mono text-sm font-semibold">
                      {b.passCode}
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  {b.status === "BOOKED" ? (
                    <ResultForm
                      bookingId={b.id}
                      early={b.slotAt > now}
                      target={toLevel(b.targetLevel, cms.levels) ?? 1}
                      levels={cms.levels}
                      areaLabels={cms.rules.areaLabels}
                    />
                  ) : (
                    <p className="text-fg text-sm">
                      <span className="font-semibold">
                        {b.status === "RESULT_DECLARED"
                          ? b.level
                            ? `Passed Level ${b.level}`
                            : `Failed (needed ${passMarkLabel(toLevel(b.targetLevel, cms.levels) ?? 1, cms.levels)})`
                          : STATUS_LABEL[b.status]}
                      </span>
                      {b.scorePercent !== null && ` · ${b.scorePercent}%`}
                      {areas.length > 0 && (
                        <span className="text-subtle">
                          {" "}
                          ({areas.map((a) => `${a.label} ${a.score}`).join(", ")})
                        </span>
                      )}
                      {b.passport && (
                        <span className="text-subtle">
                          {" "}
                          · {b.passport.hunterId}, valid to {formatIstDate(b.passport.validTo)}
                        </span>
                      )}
                    </p>
                  )}
                  {(b.resultNote || b.violations) && (
                    <p className="text-subtle mt-2 text-sm">
                      Sync note: {b.resultNote ?? ""}
                      {b.violations && !b.resultNote?.includes("violations")
                        ? ` · ${b.violations} proctoring violations`
                        : ""}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {total > 0 && (
        <nav
          aria-label="Pages"
          className="text-subtle mt-6 flex items-center justify-between gap-3 text-sm"
        >
          <span>
            {total} {total === 1 ? "booking" : "bookings"} · page {page} of {pages}
          </span>
          <span className="flex gap-2">
            {page > 1 && (
              <Link
                href={pageHref(page - 1)}
                className="border-line text-fg hover:bg-canvas rounded-xl border px-3 py-2 font-semibold"
              >
                Previous
              </Link>
            )}
            {page < pages && (
              <Link
                href={pageHref(page + 1)}
                className="border-line text-fg hover:bg-canvas rounded-xl border px-3 py-2 font-semibold"
              >
                Next
              </Link>
            )}
          </span>
        </nav>
      )}
    </>
  );
}
