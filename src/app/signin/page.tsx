import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MobileHeader from "@/components/layout/MobileHeader";
import SignInFlow from "@/components/auth/SignInFlow";
import SignInAside from "@/components/auth/SignInAside";
import { getSessionUser } from "@/lib/auth/session";
import { isApplyPath, safeNextPath } from "@/lib/auth/next-path";
import { enabledProviders, PROVIDER_NAMES, readPendingOAuth } from "@/lib/auth/oauth";

const OAUTH_ERRORS: Record<string, string> = {
  oauth_unavailable: "That sign in option isn't available yet. Use your mobile number.",
  oauth_busy: "Too many sign in attempts. Wait a few minutes and try again.",
  oauth_cancelled: "Sign in was cancelled. Try again, or use your mobile number.",
  oauth_failed: "We couldn't finish signing you in. Try again, or use your mobile number.",
  oauth_unverified:
    "That account has no verified email. Use your mobile number, or verify the email first.",
};

export const metadata: Metadata = {
  title: "Sign in | Job Space by PW Skills",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function SignInGate({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const nextPath = safeNextPath(sp.next);
  const error = typeof sp.error === "string" ? (OAUTH_ERRORS[sp.error] ?? null) : null;
  const applying = isApplyPath(nextPath);
  const [user, pending] = await Promise.all([getSessionUser(), readPendingOAuth()]);
  // Signed in already, so a leftover Google or LinkedIn connection is ignored.
  const connected =
    pending && !user
      ? { provider: PROVIDER_NAMES[pending.provider], email: pending.email, name: pending.name }
      : null;

  if (user?.name) redirect(nextPath);
  return (
    <div className="md:grid md:grid-cols-2 md:items-start md:gap-10 lg:gap-14">
      <div className="md:max-w-md md:pt-6">
        <SignInFlow
          nextPath={nextPath}
          applying={applying}
          initialStep={user ? "details" : "phone"}
          providers={enabledProviders()}
          connected={connected}
          notice={error}
        />
      </div>
      <div className="hidden md:block md:pt-6">
        <SignInAside nextPath={nextPath} />
      </div>
    </div>
  );
}

function SignInSkeleton() {
  return (
    <div className="animate-pulse pt-8" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-9 w-2/3 rounded-lg" />
      <div className="bg-line mt-4 h-4 w-full rounded" />
      <div className="bg-line mt-10 h-14 w-full rounded-2xl" />
      <div className="bg-line mt-5 h-14 w-full rounded-2xl" />
    </div>
  );
}

export default function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <MobileHeader />
      <main className="mx-auto max-w-md px-4 pb-16 md:max-w-5xl md:px-6 md:pt-6">
        <Suspense fallback={<SignInSkeleton />}>
          <SignInGate searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
