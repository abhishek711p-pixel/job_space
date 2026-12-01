import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { ArrowLeft, CircleAlert, Clock, ExternalLink } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EmailVerify from "@/components/coding/EmailVerify";
import CodingForm from "@/components/coding/CodingForm";
import RefreshWhileQueued from "@/components/coding/RefreshWhileQueued";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getCodingState, lineupxConfig } from "@/lib/services/coding";
import { CODING_SITES, CODING_SITE_LABELS, profileUrl, type CodingSite } from "@/lib/lineupx/links";
import type { StoredCodingResult } from "@/lib/lineupx/outcome";

export const metadata: Metadata = {
  title: "Coding Arena & Rankings | Job Space",
  robots: { index: false },
};

function problem(result: StoredCodingResult | null, email: string | null): string | null {
  if (!result) return null;
  switch (result.status) {
    case "not_found":
      return result.message.includes("another institute")
        ? "Your coding profiles are linked under another institute. Save your links in your PW IOI coding profile once; after that they can be updated from here."
        : `No PW IOI student record was found for ${email ?? "this email"}. Verify the email registered with PW IOI, or ask PW IOI to add you.`;
    case "ambiguous":
      return "More than one student record uses this email. Ask PW IOI support to resolve the duplicate.";
    case "invalid":
      return "Some links couldn't be verified. Fix the ones marked below and save again.";
    case "email_unverified":
    case "no_email":
      return "Verify your email above so we can score your coding links.";
    default:
      return null;
  }
}

async function Coding() {
  const user = await requireUser("/profile/coding");
  const [state, account] = await Promise.all([
    getCodingState(user.id),
    prisma.user.findUnique({
      where: { id: user.id },
      select: { email: true, emailVerifiedAt: true },
    }),
  ]);
  const verified = Boolean(account?.email && account.emailVerifiedAt);
  const on = lineupxConfig() !== null;
  const result = state.result;
  const issue = problem(result, account?.email ?? null);

  const initial: Partial<Record<CodingSite, string>> = {};
  for (const site of CODING_SITES) if (state.links[site]) initial[site] = state.links[site];

  return (
    <>
      <RefreshWhileQueued queued={on && verified && state.queued} />
      <Link
        href="/profile"
        className="text-subtle hover:text-fg mt-4 inline-flex items-center gap-1.5 text-[15px] font-medium"
      >
        <ArrowLeft size={16} aria-hidden />
        Back
      </Link>
      <h1 className="text-fg mt-3 text-[28px] font-bold tracking-tight">
        Coding Arena &amp; Rankings
      </h1>
      <p className="text-subtle mt-1 text-[15px] leading-relaxed">
        Add your LeetCode, Codeforces, CodeChef, HackerRank and HackerEarth profiles. We read them
        and score your work, and PW IOI sees it on the Coding Ranking.
      </p>

      {!verified && (
        <div className="mt-6">
          <EmailVerify email={account?.email ?? null} verified={verified} />
        </div>
      )}

      {(state.score !== null || state.queued || issue) && (
        <section
          aria-label="Coding sync status"
          className="border-line bg-surface mt-4 rounded-2xl border p-4"
        >
          {state.score !== null && (
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-subtle text-[14px]">Coding score</p>
              <p className="text-fg text-[26px] font-bold">{state.score.toLocaleString("en-IN")}</p>
            </div>
          )}
          {state.queued && verified && (
            <p className="text-subtle mt-2 flex items-center gap-2 text-[14px] first:mt-0">
              <Clock size={15} aria-hidden />
              {on
                ? "Syncing your profiles. Reading five sites can take up to a minute."
                : "Saved. Scoring will run once profile sync is enabled."}
            </p>
          )}
          {issue && (
            <p className="text-fg mt-2 flex items-start gap-2 text-[14px] leading-relaxed first:mt-0">
              <CircleAlert size={16} className="text-danger mt-0.5 shrink-0" aria-hidden />
              {issue}
            </p>
          )}
          {result && Object.keys(result.profiles).length > 0 && (
            <ul className="divide-line mt-3 divide-y">
              {CODING_SITES.filter((s) => result.profiles[s]).map((site) => {
                const p = result.profiles[site]!;
                return (
                  <li key={site} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <a
                        href={p.url || profileUrl(site, p.handle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-fg inline-flex items-center gap-1 text-[15px] font-semibold hover:underline"
                      >
                        {CODING_SITE_LABELS[site]} · {p.handle}
                        <ExternalLink size={13} aria-hidden />
                      </a>
                      <p className="text-subtle text-[13px]">
                        {p.status === "ok"
                          ? p.headline || "Read"
                          : p.message || "Couldn't read it yet"}
                      </p>
                    </div>
                    <span className="text-fg shrink-0 text-[15px] font-bold">
                      {p.status === "ok" && p.score !== null ? p.score : "–"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {state.syncedAt && (
            <p className="text-subtle mt-2 text-[12px]">
              Last read{" "}
              {state.syncedAt.toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
                timeZone: "Asia/Kolkata",
              })}
            </p>
          )}
        </section>
      )}

      {result?.status === "invalid" && Object.keys(result.errors).length > 0 && (
        <ul className="bg-danger-soft mt-4 space-y-1 rounded-2xl p-4 text-[14px]">
          {Object.entries(result.errors).map(([site, msg]) => (
            <li key={site} className="text-fg">
              <span className="font-semibold">
                {CODING_SITE_LABELS[site as CodingSite] ?? site}:
              </span>{" "}
              {msg}
            </li>
          ))}
        </ul>
      )}

      <CodingForm initial={initial} live={on} />
    </>
  );
}

export default function CodingPage() {
  return (
    <AccountShell>
      <Coding />
    </AccountShell>
  );
}
