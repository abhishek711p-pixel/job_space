import type { Metadata } from "next";
import { Suspense } from "react";
import AccountShell from "@/components/account/AccountShell";
import MeView from "@/components/account/MeView";
import Overview from "@/components/account/Overview";
import { requireUser } from "@/lib/auth/session";
import { isProfileComplete } from "@/lib/auth/profile";

export const metadata: Metadata = { title: "Me | Job Space", robots: { index: false } };

async function Me() {
  const user = await requireUser("/profile", { allowUnfinished: true });
  const profileComplete = isProfileComplete(user);
  return (
    <>
      {/* Phones and tablets: the account menu. */}
      <div className="lg:hidden">
        <MeView
          name={user.name ?? "Your profile"}
          photoUrl={user.photoUrl}
          profileComplete={profileComplete}
        />
      </div>
      {/* Desktop: the overview the rail's first item opens. */}
      <div className="hidden lg:block">
        <Suspense fallback={null}>
          <Overview user={user} profileComplete={profileComplete} />
        </Suspense>
      </div>
    </>
  );
}

export default function ProfilePage() {
  return (
    <AccountShell narrow="until-desktop" desktopBack={false}>
      <h1 className="sr-only">Me</h1>
      <Me />
    </AccountShell>
  );
}
