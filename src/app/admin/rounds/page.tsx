import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import ResultForm from "@/components/admin/ResultForm";
import { formatPhone } from "@/lib/auth/phone";
import { findCentre } from "@/lib/qualify/centres";
import { formatIstDate, formatIstDay, formatIstTime, ROUND_FORMAT } from "@/lib/qualify/rules";
import {
  listBookingsForAdmin,
  readAreaScores,
  type AdminBookingFilter,
} from "@/lib/services/qualify";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TABS: { key: AdminBookingFilter; label: string }[] = [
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
        Enter scores after each round. 40% gives Level 1, 50% Level 2, 70% Level 3 (centre rounds
        only). A qualifying score issues a passport valid for 3 months.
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
  const raw = (await searchParams).tab;
  const tab = TABS.find((t) => t.key === raw)?.key ?? "awaiting";
  const now = new Date();
  const rows = await listBookingsForAdmin(tab, now);

  return (
    <>
      <nav className="mt-6 flex gap-2" aria-label="Filter rounds">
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
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="border-line bg-surface text-subtle mt-6 rounded-2xl border p-8 text-center text-[15px]">
          Nothing here.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((b) => {
            const centre = findCentre(b.centreId);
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
                      {centre ? centre.name : ROUND_FORMAT[b.mode].title}
                      {b.job ? ` · for ${b.job.title} at ${b.job.company.name}` : ""}
                    </p>
                  </div>
                  <span className="bg-canvas text-fg rounded-lg px-2.5 py-1 font-mono text-sm font-semibold">
                    {b.passCode}
                  </span>
                </div>

                <div className="mt-3">
                  {b.status === "BOOKED" ? (
                    <ResultForm bookingId={b.id} early={b.slotAt > now} />
                  ) : (
                    <p className="text-fg text-sm">
                      <span className="font-semibold">{STATUS_LABEL[b.status]}</span>
                      {b.scorePercent !== null && ` · ${b.scorePercent}%`}
                      {b.level
                        ? ` · Level ${b.level}`
                        : b.status === "RESULT_DECLARED"
                          ? " · not qualified"
                          : ""}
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
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
