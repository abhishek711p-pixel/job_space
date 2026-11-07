import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import MyJobsTabs from "@/components/account/MyJobsTabs";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Applied | Job Space", robots: { index: false } };

async function Applications() {
  const user = await requireUser("/applications");
  // In-portal applications arrive with the apply flow. Until then every account starts empty.
  return (
    <>
      <MyJobsTabs current="applied" />
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Applied</h1>
      <p className="text-subtle mt-1 text-[15px]">
        {user.name ? `${user.name.split(" ")[0]}, every` : "Every"} job you apply to shows up here,
        with each status update.
      </p>
      <EmptyState
        icon={Inbox}
        title="No applications yet"
        body="Find a job you like and apply. You'll see when it's reviewed, shortlisted or moved to interview."
        action={{ href: "/jobs", label: "Browse jobs" }}
      />
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <AccountShell>
      <Applications />
    </AccountShell>
  );
}
