"use client";

import { signOutAction } from "@/app/signin/actions";
import { clearSaved } from "@/lib/saved-jobs";

export default function SignOutButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={signOutAction} onSubmit={clearSaved}>
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
