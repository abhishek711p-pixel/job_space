"use client";

import { useRouter } from "next/navigation";
import DetailsForm from "@/components/auth/DetailsForm";
import type { AccountDetails } from "@/lib/validators/account";

export default function EditDetails({ initial }: { initial: Partial<AccountDetails> }) {
  const router = useRouter();
  const done = () => {
    router.push("/profile");
    router.refresh();
  };
  return (
    <DetailsForm
      initial={initial}
      submitLabel="Save changes"
      onSaved={done}
      onCancel={() => router.push("/profile")}
    />
  );
}
