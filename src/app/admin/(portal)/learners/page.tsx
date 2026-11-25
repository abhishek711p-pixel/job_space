import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { connection } from "next/server";
import { ChevronRight, Search, Users } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { formatPhone } from "@/lib/auth/phone";
import { formatIstDate, formatIstDay, ROUND_FORMAT } from "@/lib/qualify/rules";
import { AttemptResult, PassportBadge } from "@/components/admin/LearnerBadges";
import {
  countLearnersForAdmin,
  isLearnerFilter,
  listLearnersForAdmin,
  type LearnerFilter,
} from "@/lib/services/admin-learners";

export const metadata: Metadata = { title: "Learners · Admin · Job Space" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const FILTERS: { key: LearnerFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "level1", label: "Level 1" },
  { key: "level2", label: "Level 2" },
  { key: "level3", label: "Level 3" },
  { key: "none", label: "No passport" },
  { key: "booked", label: "Round booked" },
];

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function hrefWith(p: { filter?: LearnerFilter; q?: string; page?: number }) {
  const s = new URLSearchParams();
  if (p.filter && p.filter !== "all") s.set("filter", p.filter);
  if (p.q) s.set("q", p.q);
  if (p.page && p.page > 1) s.set("page", String(p.page));
  const qs = s.toString();
  return `/admin/learners${qs ? `?${qs}` : ""}`;
}

export default function AdminLearnersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <h1 className="text-fg text-[28px] font-bold tracking-tight">Learners</h1>
      <p className="text-subtle mt-1 text-[15px]">
        Everyone who has booked or taken a Qualification round: their passport level, validity,
        applications and every test.
      </p>
      <Suspense fallback={<div className="bg-line mt-6 h-96 animate-pulse rounded-2xl" />}>
        <LearnersTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function LearnersTable({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/learners");
  const sp = await searchParams;
  const raw = one(sp.filter);
  const filter: LearnerFilter = isLearnerFilter(raw) ? raw : "all";
  const q = one(sp.q).trim();
  const requested = Number(one(sp.page)) || 1;
  const now = new Date();

  const [{ rows, total, page, pages }, counts] = await Promise.all([
    listLearnersForAdmin({ filter, q, page: requested, now }),
    countLearnersForAdmin(now),
  ]);

  return (
    <>
      <form action="/admin/learners" className="mt-6 flex gap-2" role="search">
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search learners</span>
          <Search
            size={17}
            className="text-subtle pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
            aria-hidden
          />
          <input
            name="q"
            defaultValue={q}
            placeholder="Name, phone, email or Hunter ID"
            className="ui-input h-11 pl-10 text-[15px]"
          />
        </label>
        <button
          type="submit"
          className="bg-fg text-canvas h-11 shrink-0 rounded-xl px-4 text-[15px] font-semibold"
        >
          Search
        </button>
      </form>

      <nav aria-label="Filter learners" className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const on = f.key === filter;
          return (
            <Link
              key={f.key}
              href={hrefWith({ filter: f.key, q })}
              aria-current={on ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                on ? "border-fg bg-fg text-canvas" : "border-line text-fg hover:bg-canvas"
              }`}
            >
              {f.label}
              <span className="ml-1.5 tabular-nums opacity-70">{counts[f.key]}</span>
            </Link>
          );
        })}
      </nav>

      <p className="text-subtle mt-5 text-sm">
        {total} {total === 1 ? "learner" : "learners"}
        {q ? ` matching "${q}"` : ""}
      </p>

      {rows.length === 0 ? (
        <div className="border-line bg-surface mt-4 rounded-2xl border p-10 text-center">
          <Users size={24} className="text-subtle mx-auto" aria-hidden />
          <p className="text-fg mt-3 font-semibold">No learners here yet</p>
          <p className="text-subtle mt-1 text-sm">
            Learners show up the moment they book a Qualification round.
          </p>
        </div>
      ) : (
        <ul className="border-line bg-surface divide-line mt-4 divide-y rounded-2xl border">
          <li
            aria-hidden
            className="text-subtle hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_110px_minmax(0,1.5fr)_20px] gap-4 px-4 py-2.5 text-xs font-semibold tracking-wide uppercase lg:grid"
          >
            <span>Learner</span>
            <span>Passport</span>
            <span>Applications</span>
            <span>Latest test</span>
            <span />
          </li>
          {rows.map((u) => {
            const passport = u.passports[0] ?? null;
            const valid = passport ? passport.validTo > now : false;
            const last = u.bookings[0] ?? null;
            return (
              <li key={u.id}>
                <Link
                  href={`/admin/learners/${u.id}`}
                  className="hover:bg-canvas grid grid-cols-1 gap-3 px-4 py-4 transition-colors lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_110px_minmax(0,1.5fr)_20px] lg:items-center lg:gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-fg truncate text-[16px] font-semibold">
                      {u.name ?? "No name"}
                    </p>
                    <p className="text-subtle truncate text-sm">
                      {formatPhone(u.phone)}
                      {u.city ? ` · ${u.city}` : ""}
                    </p>
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <PassportBadge level={passport?.level ?? null} valid={valid} />
                    {passport && (
                      <span className="text-subtle truncate text-sm">
                        {passport.hunterId} · {valid ? "to" : "ended"}{" "}
                        {formatIstDate(passport.validTo)}
                      </span>
                    )}
                  </div>

                  <p className="text-fg text-sm">
                    <span className="text-subtle lg:hidden">Applications: </span>
                    {passport && valid
                      ? `${passport._count.applications} of ${passport.applicationsTotal}`
                      : "None"}
                  </p>

                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                    {last ? (
                      <>
                        <AttemptResult attempt={last} />
                        <span className="text-subtle truncate">
                          Level {last.targetLevel} · {ROUND_FORMAT[last.mode].title}
                          {last.scorePercent !== null ? ` · ${last.scorePercent}%` : ""} ·{" "}
                          {formatIstDay(last.slotAt)}
                        </span>
                        <span className="text-subtle">
                          · {u._count.bookings} {u._count.bookings === 1 ? "test" : "tests"} taken
                        </span>
                      </>
                    ) : (
                      <span className="text-subtle">No tests</span>
                    )}
                  </div>

                  <ChevronRight
                    size={18}
                    className="text-subtle hidden justify-self-end lg:block"
                    aria-hidden
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3 text-sm">
          {page > 1 ? (
            <Link
              href={hrefWith({ filter, q, page: page - 1 })}
              className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 font-medium"
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-subtle">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link
              href={hrefWith({ filter, q, page: page + 1 })}
              className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 font-medium"
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
