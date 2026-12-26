import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { connection } from "next/server";
import AdminRoundsFilter from "@/components/admin/AdminRoundsFilter";
import ExpandableAdminRow from "@/components/admin/ExpandableAdminRow";
import LineupxResultControls from "@/components/admin/LineupxResultControls";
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
      <h1 className="text-fg text-2xl font-semibold tracking-tight md:text-[28px]">
        Qualification rounds
      </h1>
      <p className="text-subtle mt-1 text-[15px]">
        Rounds with a test ID get results automatically. Enter the rest here.
      </p>
      <Link
        href="/admin/rounds/slots"
        className="bg-fg text-canvas mt-4 inline-flex rounded-xl px-4 py-2 text-sm font-semibold"
      >
        Manage slots and registrations
      </Link>
      <Suspense
        fallback={
          <div className="border-line bg-surface mt-6 h-64 animate-pulse rounded-lg border" />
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
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <AdminRoundsFilter value={tab} options={TABS.map((item) => ({ value: item.key, label: `${item.label} (${counts[item.key]})` }))} />
        <p className="text-subtle text-sm">{total} {total === 1 ? "booking" : "bookings"}</p>
      </div>

      {rows.length === 0 ? (
        <p className="border-line bg-surface text-subtle mt-6 rounded-lg border p-8 text-center text-[15px]">
          {tab === "open"
            ? "No rounds booked yet. Bookings show here the moment a learner books."
            : "Nothing here."}
        </p>
      ) : (
        <div className="border-line bg-surface mt-4 overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-line bg-canvas text-subtle border-b text-xs">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Candidate</th>
                <th scope="col" className="px-4 py-3 font-semibold">Round & location</th>
                <th scope="col" className="px-4 py-3 font-semibold">Job</th>
                <th scope="col" className="px-4 py-3 font-semibold">Booking ID</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status / result</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {rows.map((b) => {
                const areas = readAreaScores(b.areaScores);
                const target = toLevel(b.targetLevel, cms.levels) ?? 1;
                const result = b.status === "RESULT_DECLARED" ? b.level ? `Passed Level ${b.level}` : `Failed (needed ${passMarkLabel(target, cms.levels)})` : b.status === "BOOKED" && b.scorePercent !== null ? "Completed · ready to publish" : b.status === "BOOKED" && b.resultNote?.startsWith("Submitted:") ? "Submitted · evaluating" : b.status === "BOOKED" && b.slotAt <= now ? "Awaiting result" : STATUS_LABEL[b.status];
                return (
                  <ExpandableAdminRow key={b.id} id={b.id} columns={6} actionLabel={b.status === "BOOKED" && b.scorePercent !== null ? "Review result" : b.status === "BOOKED" ? "Enter result" : "View details"} cells={
                    <>
                      <td className="px-4 py-3"><p className="text-fg font-semibold">{b.user.name ?? "No name"}</p><p className="text-subtle mt-0.5 text-xs">{formatPhone(b.user.phone)}</p></td>
                      <td className="px-4 py-3"><p className="text-fg font-medium">{formatIstDay(b.slotAt)}, {formatIstTime(b.slotAt)}</p><p className="text-subtle mt-0.5 text-xs">Level {b.targetLevel} · {b.centre ? b.centre.name : formatMap[b.mode].title}</p></td>
                      <td className="px-4 py-3"><p className="text-fg font-medium">{b.job?.title ?? "No job linked"}</p>{b.job && <p className="text-subtle mt-0.5 text-xs">{b.job.company.name}</p>}</td>
                      <td className="text-fg px-4 py-3 font-mono text-xs whitespace-nowrap">{b.passCode}</td>
                      <td className="px-4 py-3"><span className="bg-canvas text-fg inline-flex rounded-md px-2 py-1 text-xs font-medium">{result}</span>{b.scorePercent !== null && <p className="text-subtle mt-1 text-xs">{b.scorePercent}%</p>}</td>
                    </>
                  }>
                    {b.status === "BOOKED" && <LineupxResultControls bookingId={b.id} ready={b.scorePercent !== null} />}
                    {b.status === "BOOKED" && b.scorePercent === null && b.requestedSkills.length === 0 ? (
                      <ResultForm bookingId={b.id} early={b.slotAt > now} target={target} levels={cms.levels} areaLabels={cms.rules.areaLabels} />
                    ) : (
                      <div className="space-y-2 text-sm">
                        <p className="text-fg font-semibold">{result}{b.scorePercent !== null && ` · ${b.scorePercent}%`}</p>
                        {areas.length > 0 && <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{areas.map((area) => <div key={area.label}><dt className="text-subtle text-xs">{area.label}</dt><dd className="text-fg font-semibold">{area.score}%</dd></div>)}</dl>}
                        {b.passport && <p className="text-subtle">{b.passport.hunterId}, valid to {formatIstDate(b.passport.validTo)}</p>}
                      </div>
                    )}
                    {b.requestedSkills.length > 0 && <p className="text-subtle mt-3 text-sm">Skill assessment: {b.requestedSkills.join(", ")}</p>}
                    {(b.resultNote || b.violations) && <p className="text-subtle mt-3 text-sm">Sync note: {b.resultNote ?? ""}{b.violations && !b.resultNote?.includes("violations") ? ` · ${b.violations} proctoring violations` : ""}</p>}
                  </ExpandableAdminRow>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {total > 0 && (
        <nav
          aria-label="Pages"
          className="text-subtle mt-6 flex items-center justify-between gap-3 text-sm"
        >
          <span>
            {total} {total === 1 ? "booking" : "bookings"} page {page} of {pages}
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
