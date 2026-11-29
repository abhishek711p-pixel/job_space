"use client";

import { usePathname } from "next/navigation";
import Link from "@/components/ui/Link";
import { signInHref } from "@/lib/auth/next-path";

/** Header Sign in for signed-out visitors; brings them back to this page after. */
export default function SignInButton() {
  const pathname = usePathname();
  // Already on the sign-in page: the button would only point back to itself.
  if (pathname?.startsWith("/signin")) return null;
  const next = pathname || "/";
  return (
    <Link
      href={signInHref(next)}
      className="border-line text-fg hover:bg-surface rounded-xl border px-4 py-2 text-[14px] font-semibold transition-colors"
    >
      Sign in
    </Link>
  );
}
