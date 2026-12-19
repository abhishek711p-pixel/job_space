import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { formatPhone } from "@/lib/auth/phone";
import { passMarkLabel } from "@/lib/constants";
import { formatLpa } from "@/lib/format";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  roundFormatFor,
  toLevel,
} from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { findLevelConfig } from "@/lib/cms/helpers";
import { readAreaScores } from "@/lib/services/qualify";
import { getLearnerForAdmin } from "@/lib/services/admin-learners";
import StatusPill from "@/components/applications/StatusPill";
import { AttemptResult, PassportBadge } from "@/components/admin/LearnerBadges";

export const metadata: Metadata = { title: "Learner Admin Job Space" };

type Params = Promise<{ id: string }>;

export default function AdminLearnerPage({ params }: { params: Params }) {
  return (
    <>
      <Link
        href="/admin/learners"
        className="text-subtle hover:text-fg hidden items-center gap-1.5 text-sm font-medium md:inline-flex"
      >
        <ArrowLeft size={15} aria-hidden />
        Back
      </Link>
      <Suspense fallback={<div className="bg-line mt-4 h-96 animate-pulse rounded-lg" />}>
        <Learner params={params} />
      </Suspense>
    </>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-subtle text-xs font-semibold tracking-wide uppercase">{label}</dt>
      <dd className="text-fg mt-1 text-[15px] break-words">{value}</dd>
    </div>
  );
}

async function Learner({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  await requireAdmin(`/admin/learners/${id}`);
  const [cms, learner] = await Promise.all([getPublishedCmsConfig(), getLearnerForAdmin(id)]);
  if (!learner) notFound();
  const formatMap = roundFormatFor(cms.rules, cms.levels);

  const now = new Date();
  const passport = learner.passports[0] ?? null;
  const valid = passport ? passport.validTo > now && passport.booking.level !== null : false;
  const level = toLevel(passport?.level, cms.levels);
  const levelDef = level ? findLevelConfig(cms.levels, level) : null;
  const profile = learner.profile;
  const taken = learner.bookings.filter(
    (b) => b.status === "RESULT_DECLARED" || b.status === "ABSENT",
  ).length;
  const passed = learner.bookings.filter((b) => b.level !== null).length;

  return (
    <>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-fg text-2xl font-semibold tracking-tight md:text-[28px]">
            {learner.name ?? "No name"}
          </h1>
          <p className="text-subtle mt-1 text-[15px]">
            {formatPhone(learner.phone)}
            {learner.email ? ` ${learner.email}` : ""}
            {learner.city ? ` ${learner.city}` : ""}
          </p>
        </div>
        <PassportBadge level={passport?.level ?? null} valid={valid} levels={cms.levels} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="border-line bg-surface rounded-lg border p-4 md:p-5 lg:col-span-2">
          <h2 className="text-fg text-[17px] font-semibold">Passport</h2>
          {passport && level && levelDef ? (
            <>
              <p className="text-subtle mt-1 text-sm">
                One passport per learner. Passing a higher level upgrades it in place and restarts
                the {cms.rules.passportValidMonths} months.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <Fact label="Level" value={`Level ${level} ${levelDef.name}`} />
                <Fact
                  label="Passport ID"
                  value={<span className="font-mono">{passport.hunterId}</span>}
                />
                <Fact label="Status" value={valid ? "Valid" : "Expired"} />
                <Fact label="Valid from" value={formatIstDate(passport.issuedAt)} />
                <Fact label="Valid to" value={formatIstDate(passport.validTo)} />
                <Fact
                  label="Applications"
                  value={`${passport._count.applications} used of ${passport.applicationsTotal}`}
                />
                <Fact label="Score" value={`${passport.score}%`} />
                <Fact label="Earned" value={formatMap[passport.round].title} />
                <Fact label="Track" value={passport.track} />
              </dl>
            </>
          ) : (
            <p className="text-subtle mt-2 text-[15px]">
              No passport yet. It is issued when the learner passes a round.
            </p>
          )}
        </section>

        <section className="border-line bg-surface rounded-lg border p-4 md:p-5">
          <h2 className="text-fg text-[17px] font-semibold">Profile</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <Fact label="Tests taken" value={taken} />
            <Fact label="Passed" value={passed} />
            <Fact
              label="Target roles"
              value={
                profile?.targetRoles.length
                  ? profile.targetRoles.join(", ")
                  : (profile?.targetRole ?? "Not set")
              }
            />
            <Fact
              label="Experience"
              value={
                profile?.totalExpYears != null
                  ? `${profile.totalExpYears} ${profile.totalExpYears === 1 ? "year" : "years"}`
                  : "Not set"
              }
            />
            <Fact
              label="Expected pay"
              value={
                profile?.expectedCtc ? (formatLpa(profile.expectedCtc) ?? "Not set") : "Not set"
              }
            />
            <Fact
              label="College"
              value={
                learner.college
                  ? `${learner.college}${learner.gradYear ? `, ${learner.gradYear}` : ""}`
                  : "Not set"
              }
            />
            <div className="col-span-2">
              <Fact
                label="Skills"
                value={profile?.skills.length ? profile.skills.join(", ") : "None added"}
              />
            </div>
            <Fact label="Joined" value={formatIstDate(learner.createdAt)} />
          </dl>
        </section>
      </div>

      <section className="border-line bg-surface mt-6 rounded-lg border p-4 md:p-5">
        <h2 className="text-fg text-[17px] font-semibold">
          Test history{" "}
          <span className="text-subtle font-normal tabular-nums">{learner.bookings.length}</span>
        </h2>
        {learner.bookings.length === 0 ? (
          <p className="text-subtle mt-2 text-[15px]">No rounds booked.</p>
        ) : (
          <ul className="divide-line mt-2 divide-y">
            {learner.bookings.map((b) => {
              const target = toLevel(b.targetLevel, cms.levels) ?? 1;
              const areas = readAreaScores(b.areaScores);
              return (
                <li key={b.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-fg text-[15px] font-semibold">
                      Level {target} round {b.centre ? b.centre.name : formatMap[b.mode].title}
                    </p>
                    <p className="text-subtle text-sm">
                      {formatIstDay(b.slotAt)}, {formatIstTime(b.slotAt)} pass mark{" "}
                      {passMarkLabel(target, cms.levels)}
                      {b.job ? ` for ${b.job.title} at ${b.job.company.name}` : ""}
                    </p>
                    {areas.length > 0 && (
                      <p className="text-subtle mt-1 text-sm">
                        {areas.map((a) => `${a.label} ${a.score}%`).join(" ")}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {b.scorePercent !== null && (
                      <span className="text-fg text-[15px] font-semibold tabular-nums">
                        {b.scorePercent}%
                      </span>
                    )}
                    <AttemptResult attempt={b} levels={cms.levels} />
                    <span className="bg-canvas text-fg rounded-lg px-2 py-1 font-mono text-xs font-semibold">
                      {b.passCode}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="border-line bg-surface mt-6 rounded-lg border p-4 md:p-5">
        <h2 className="text-fg text-[17px] font-semibold">
          Applications{" "}
          <span className="text-subtle font-normal tabular-nums">
            {learner.applications.length}
          </span>
        </h2>
        {learner.applications.length === 0 ? (
          <p className="text-subtle mt-2 text-[15px]">No applications yet.</p>
        ) : (
          <ul className="divide-line mt-2 divide-y">
            {learner.applications.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-fg truncate text-[15px] font-medium">{a.job.title}</p>
                  <p className="text-subtle truncate text-sm">
                    {a.job.company.name} applied with Level {a.level} on{" "}
                    {formatIstDate(a.createdAt)}
                  </p>
                </div>
                <StatusPill status={a.status} />
                <Link
                  href={`/admin/applications?job=${a.job.id}`}
                  className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-medium"
                >
                  Open
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
