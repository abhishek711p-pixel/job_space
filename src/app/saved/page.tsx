import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import MyJobsTabs from "@/components/account/MyJobsTabs";
import SavedJobsView from "@/components/jobs/SavedJobsView";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Saved jobs | Job Space", robots: { index: false } };

// Saving needs an account, so the list does too.
async function Saved() {
  await requireUser("/saved");
  return (
    <>
      <MyJobsTabs current="saved" />
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Saved jobs</h1>
      <SavedJobsView />
    </>
  );
}

export default function SavedPage() {
  return (
    <AccountShell>
      <Saved />
    </AccountShell>
  );
}
