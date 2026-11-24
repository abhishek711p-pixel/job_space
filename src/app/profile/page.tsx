import { Suspense } from "react";
import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import MeView from "@/components/account/MeView";
import { RecommendedPreview } from "@/components/jobs/RecommendedJobs";
import { requireUser } from "@/lib/auth/session";
import { initialsOf, isProfileComplete } from "@/lib/auth/profile";

export const metadata: Metadata = { title: "Me | Job Space", robots: { index: false } };

function PicksSkeleton() {
  return (
    <div className="mt-8 animate-pulse" aria-busy="true" aria-label="Loading jobs for you">
      <div className="bg-line h-5 w-44 rounded" />
      <div className="border-line bg-surface mt-3 h-36 rounded-2xl border" />
    </div>
  );
}

async function Me() {
  const user = await requireUser("/profile", { allowUnfinished: true });
  return (
    <MeView
      name={user.name ?? "Your profile"}
      initials={initialsOf(user.name)}
      profileComplete={isProfileComplete(user)}
      whatsappOptIn={user.whatsappOptIn}
      picks={
        <Suspense fallback={<PicksSkeleton />}>
          <RecommendedPreview user={user} />
        </Suspense>
      }
    />
  );
}

export default function ProfilePage() {
  return (
    <AccountShell narrow>
      <h1 className="sr-only">Me</h1>
      <Me />
    </AccountShell>
  );
}
