import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import ProfileView from "@/components/account/ProfileView";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Me | Job Space", robots: { index: false } };

async function Profile() {
  const user = await requireUser("/profile");
  return (
    <>
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Me</h1>
      <ProfileView
        user={{
          name: user.name,
          phone: user.phone,
          email: user.email,
          careerStage: user.careerStage,
          whatsappOptIn: user.whatsappOptIn,
          isInternalStudent: user.isInternalStudent,
          memberSince: user.createdAt.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
          }),
        }}
      />
    </>
  );
}

export default function ProfilePage() {
  return (
    <AccountShell>
      <Profile />
    </AccountShell>
  );
}
