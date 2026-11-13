import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MobileHeader from "@/components/layout/MobileHeader";
import SignInFlow from "@/components/auth/SignInFlow";
import SignInAside from "@/components/auth/SignInAside";
import { getSessionUser } from "@/lib/auth/session";
import { isApplyPath, safeNextPath } from "@/lib/auth/next-path";

export const metadata: Metadata = {
  title: "Sign in | Job Space by PW Skills",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function SignInGate({ searchParams }: { searchParams: SearchParams }) {
  const nextPath = safeNextPath((await searchParams).next);
  const applying = isApplyPath(nextPath);
  const user = await getSessionUser();

  if (user?.name) redirect(nextPath);
  return (
    <div className="md:grid md:grid-cols-2 md:items-start md:gap-10 lg:gap-14">
      <div className="md:max-w-md md:pt-6">
        <SignInFlow
          nextPath={nextPath}
          applying={applying}
          initialStep={user ? "details" : "phone"}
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
