"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, LogOut, Mail, Pencil, Phone } from "lucide-react";
import DetailsForm from "@/components/auth/DetailsForm";
import { signOutAction } from "@/app/signin/actions";
import { formatPhone } from "@/lib/auth/phone";
import { CAREER_STAGE_LABELS, type CareerStageValue } from "@/lib/validators/account";

type Props = {
  user: {
    name: string | null;
    phone: string;
    email: string | null;
    careerStage: CareerStageValue | null;
    whatsappOptIn: boolean;
    isInternalStudent: boolean;
    memberSince: string;
  };
};

function initials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")
  ).toUpperCase();
}

export default function ProfileView({ user }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(!user.name);

  if (editing) {
    return (
      <div className="mt-6">
        <h2 className="text-fg text-[22px] font-bold tracking-tight">Your details</h2>
        <div className="mt-6">
          <DetailsForm
            initial={{
              name: user.name ?? "",
              email: user.email ?? "",
              careerStage: user.careerStage ?? undefined,
              whatsappOptIn: user.whatsappOptIn,
            }}
            submitLabel="Save changes"
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
            onCancel={user.name ? () => setEditing(false) : undefined}
          />
        </div>
      </div>
    );
  }

  const stage = user.careerStage ? CAREER_STAGE_LABELS[user.careerStage].title : null;

  return (
    <>
      <section className="border-line bg-surface mt-6 rounded-2xl border p-5">
        <div className="flex items-center gap-4">
          <span className="bg-accent-soft text-accent grid h-16 w-16 shrink-0 place-items-center rounded-full text-xl font-bold">
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="text-fg truncate text-[22px] font-bold tracking-tight">{user.name}</p>
            <p className="text-subtle text-[15px]">
              {[stage, user.isInternalStudent ? "PW student" : null].filter(Boolean).join(" · ") ||
                "Learner"}
            </p>
          </div>
        </div>

        <dl className="border-line mt-5 space-y-4 border-t pt-5 text-[15px]">
          <div className="flex items-center gap-3">
            <Phone size={18} className="text-subtle shrink-0" aria-hidden />
            <dt className="sr-only">Mobile</dt>
            <dd className="text-fg flex flex-1 items-center justify-between gap-2">
              {formatPhone(user.phone)}
              <span className="bg-success-soft text-success flex items-center gap-1 rounded-lg px-2 py-0.5 text-sm font-medium">
                <BadgeCheck size={14} aria-hidden />
                Verified
              </span>
            </dd>
          </div>
          <div className="flex items-center gap-3">
            <Mail size={18} className="text-subtle shrink-0" aria-hidden />
            <dt className="sr-only">Email</dt>
            <dd className="text-fg min-w-0 truncate">{user.email ?? "No email added"}</dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={() => setEditing(true)}
          className="border-line text-fg hover:bg-canvas mt-5 flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-[15px] font-semibold"
        >
          <Pencil size={16} aria-hidden />
          Edit details
        </button>
      </section>

      <section className="border-line bg-surface mt-4 rounded-2xl border p-5">
        <h2 className="text-fg text-[17px] font-semibold">Notifications</h2>
        <p className="text-subtle mt-1 text-[15px]">
          WhatsApp reminders are{" "}
          <span className="text-fg font-medium">{user.whatsappOptIn ? "on" : "off"}</span>. Change
          it in Edit details.
        </p>
      </section>

      <p className="text-subtle mt-6 text-center text-sm">Member since {user.memberSince}</p>

      <form action={signOutAction} className="mt-4">
        <button
          type="submit"
          className="text-danger hover:bg-danger-soft flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[15px] font-semibold"
        >
          <LogOut size={16} aria-hidden />
          Sign out
        </button>
      </form>
    </>
  );
}
