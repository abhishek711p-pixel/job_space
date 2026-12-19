import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import EmailVerify from "@/components/coding/EmailVerify";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Account email | Job Space", robots: { index: false } };

async function AccountEmail() {
  const user = await requireUser("/profile/email");
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { email: true, emailVerifiedAt: true } });
  return <><h1 className="text-fg text-2xl font-bold">Account email</h1><div className="mt-6"><EmailVerify email={account?.email ?? null} verified={Boolean(account?.email && account.emailVerifiedAt)} /></div></>;
}

export default function AccountEmailPage() {
  return <AccountShell><AccountEmail /></AccountShell>;
}
