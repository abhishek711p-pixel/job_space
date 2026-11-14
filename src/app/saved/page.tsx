import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import MyJobsTabs from "@/components/account/MyJobsTabs";
import SavedJobsView from "@/components/jobs/SavedJobsView";

export const metadata: Metadata = { title: "Saved jobs | Job Space", robots: { index: false } };

/** Bookmarked jobs. Open to guests too: their saves live in this browser. */
export default function SavedPage() {
  return (
    <AccountShell section="saved">
      <MyJobsTabs current="saved" />
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Saved jobs</h1>
      <SavedJobsView />
    </AccountShell>
  );
}
