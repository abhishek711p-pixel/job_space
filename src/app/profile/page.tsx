import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import MeView from "@/components/account/MeView";
import { requireUser } from "@/lib/auth/session";
import { isProfileComplete } from "@/lib/auth/profile";

export const metadata: Metadata = { title: "Me | Job Space", robots: { index: false } };

async function Me() {
  const user = await requireUser("/profile", { allowUnfinished: true });
  return (
    <MeView
      name={user.name ?? "Your profile"}
      photoUrl={user.photoUrl}
      profileComplete={isProfileComplete(user)}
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
