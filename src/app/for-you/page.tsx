import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import MyJobsTabs from "@/components/account/MyJobsTabs";
import { RecommendedList } from "@/components/jobs/RecommendedJobs";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Jobs for you | Job Space", robots: { index: false } };

async function ForYou() {
  const user = await requireUser("/for-you");
  return <RecommendedList user={user} />;
}

export default function ForYouPage() {
  return (
    <AccountShell>
      <MyJobsTabs current="for-you" />
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Jobs for you</h1>
      <ForYou />
    </AccountShell>
  );
}
