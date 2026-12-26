import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { ArrowLeft, BadgeCheck } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EditDetails from "@/components/account/EditDetails";
import { requireUser } from "@/lib/auth/session";
import { formatPhone } from "@/lib/auth/phone";

export const metadata: Metadata = { title: "Edit profile | Job Space", robots: { index: false } };

async function Edit() {
  const user = await requireUser("/profile/edit", { allowUnfinished: true });
  return (
    <>
      <Link
        href="/profile"
        className="text-subtle hover:text-fg mt-4 hidden items-center gap-1.5 text-[15px] font-medium md:inline-flex"
      >
        <ArrowLeft size={16} aria-hidden />
        Back
      </Link>
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Your details</h1>

      {user.phone && (
        <div className="border-line bg-surface mt-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5">
          <span>
            <span className="text-subtle block text-sm">Mobile</span>
            <span className="text-fg block text-[16px]">{formatPhone(user.phone)}</span>
          </span>
          <span className="bg-success-soft text-success flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium">
            <BadgeCheck size={14} aria-hidden />
            Verified
          </span>
        </div>
      )}

      <div className="mt-6">
        <EditDetails
          verifiedEmail={user.emailVerifiedAt ? user.email : null}
          initial={{
            name: user.name ?? "",
            email: user.email ?? "",
            careerStage: user.careerStage ?? undefined,
            whatsappOptIn: user.whatsappOptIn,
            college: user.college ?? undefined,
            gradYear: user.gradYear ?? undefined,
          }}
        />
      </div>
    </>
  );
}

export default function EditProfilePage() {
  return (
    <AccountShell narrow back={false}>
      <Edit />
    </AccountShell>
  );
}
