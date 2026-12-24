import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BackButton from "@/components/ui/BackButton";
import SiteHeader from "@/components/layout/SiteHeader";
import SignInFlow from "@/components/auth/SignInFlow";
import { getSessionUser } from "@/lib/auth/session";
import { afterSignInPath, isApplyPath, safeNextPath } from "@/lib/auth/next-path";
import { enabledProviders } from "@/lib/auth/oauth";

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
  const nextPath = afterSignInPath(sp.next);
  const error = typeof sp.error === "string" ? (OAUTH_ERRORS[sp.error] ?? null) : null;
  const applying = isApplyPath(nextPath);
  const user = await getSessionUser();

  if (user?.name) redirect(nextPath);
  return (
    <div className="md:pt-6">
      <SignInFlow
        key={user?.id ?? "signed-out"}
        nextPath={nextPath}
        applying={applying}
        initialStep={user ? "details" : "phone"}
        verifiedEmail={user?.emailVerifiedAt ? user.email : null}
        providers={enabledProviders()}
        notice={error}
      />
    </div>
  );
}

/** Back to the previous page; with no history, to where sign-in was going to send them. */
async function SignInBack({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  return <BackButton fallbackHref={safeNextPath(sp.next)} />;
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
      <SiteHeader />
      <div className="hidden md:block md:px-6 md:pt-6">
        <Suspense fallback={<BackButton />}>
          <SignInBack searchParams={searchParams} />
        </Suspense>
      </div>
      <main className="mx-auto max-w-md px-4 pb-16 md:px-6 md:pt-4">
        <Suspense fallback={<SignInSkeleton />}>
          <SignInGate searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
