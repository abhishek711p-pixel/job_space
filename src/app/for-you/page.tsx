import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import { RecommendedList } from "@/components/jobs/RecommendedJobs";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Jobs | Job Space", robots: { index: false } };

async function ForYou() {
  const user = await requireUser("/for-you");
  return <RecommendedList user={user} />;
}

export default function ForYouPage() {
  return (
    <AccountShell>
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Jobs</h1>
      <ForYou />
    </AccountShell>
  );
}
