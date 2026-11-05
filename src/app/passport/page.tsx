import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import { requireUser } from "@/lib/auth/session";
import { LEVEL_INFO, type LevelValue } from "@/lib/constants";

export const metadata: Metadata = { title: "Passport | Job Space", robots: { index: false } };

const LEVELS: LevelValue[] = [1, 2, 3];

async function Passport() {
  await requireUser("/passport");
  // Qualification rounds and scores are not stored yet, so nobody has a passport.
  return (
    <>
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">PW JOB Passport</h1>
      <p className="text-subtle mt-1 text-[15px]">
        Prove it once, apply with proof. Your best score sets your level.
      </p>
      <EmptyState
        icon={BadgeCheck}
        title="No passport yet"
        body="Clear one Qualification round to get your passport. It unlocks every job at your level."
      >
        <ul className="border-line mt-5 divide-y rounded-xl border text-left">
          {LEVELS.map((level) => {
            const info = LEVEL_INFO[level];
            return (
              <li
                key={level}
                className="border-line flex items-center justify-between gap-3 px-4 py-3"
              >
                <span>
                  <span className="text-fg block text-[15px] font-semibold">Level {level}</span>
                  <span className="text-subtle block text-sm">
                    {info.where} · {info.roundMinutes} min
                  </span>
                </span>
                <span className="text-fg text-[15px] font-semibold">{info.minScore}%+</span>
              </li>
            );
          })}
        </ul>
        <p className="text-subtle mt-4 text-sm">Round booking opens soon.</p>
        <Link
          href="/passport/sample"
          className="border-line text-fg hover:bg-canvas mt-4 block rounded-xl border py-3 text-[15px] font-semibold"
        >
          See what a passport looks like
        </Link>
      </EmptyState>
    </>
  );
}

export default function PassportPage() {
  return (
    <AccountShell>
      <Passport />
    </AccountShell>
  );
}
