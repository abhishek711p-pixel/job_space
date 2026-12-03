"use client";

import { signOutAction } from "@/app/signin/actions";
import { clearAccountState } from "@/lib/account/sign-out";

export default function SignOutButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={signOutAction} onSubmit={clearAccountState}>
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
