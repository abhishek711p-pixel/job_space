import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/ui/Link";
import { ArrowRight } from "lucide-react";
import SiteHeader from "@/components/layout/SiteHeader";
import BottomNav from "@/components/layout/BottomNav";
import PassportPanel from "@/components/passport/PassportPanel";
import { readPassportShareToken } from "@/lib/passport/share-link";
import { getSharedPassport } from "@/lib/services/qualify";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { sortedLevels } from "@/lib/cms/helpers";

type Params = Promise<{ token: string }>;

// A shared passport is for the people it was sent to, not for search engines.
export const metadata: Metadata = {
  title: "PW Job Passport | Job Space",
  robots: { index: false, follow: false },
};

async function SharedPassport({ params }: { params: Params }) {
  const { token } = await params;
  const hunterId = readPassportShareToken(decodeURIComponent(token));
  if (!hunterId) notFound();
  const [shared, cms] = await Promise.all([getSharedPassport(hunterId), getPublishedCmsConfig()]);
  if (!shared) notFound();
  const { passport, valid } = shared;

  return (
    <>
      <p className="text-accent mt-6 text-sm font-bold tracking-[0.16em] uppercase md:mt-2">
        Level {passport.level} · {passport.score}%
      </p>
      <h1 className="text-fg mt-1 text-[28px] leading-tight font-bold tracking-tight">
        {passport.name}&rsquo;s PW Job Passport
      </h1>
      <p className="text-subtle mt-1 text-[15px]">
        {valid
          ? `Issued by PW Skills after a proctored round. Valid to ${passport.validTo}.`
          : `This passport expired on ${passport.validTo}.`}
      </p>
      <div className="mt-5">
        <PassportPanel passport={passport} levels={sortedLevels(cms.levels)} />
      </div>
      <Link
        href="/jobs"
        className="bg-fg text-canvas mt-6 flex h-13 items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold"
      >
        See jobs on Job Space
        <ArrowRight size={18} aria-hidden />
      </Link>
    </>
  );
}

export default function SharedPassportPage({ params }: { params: Params }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 pt-2 pb-28 md:px-6 md:pt-8 md:pb-16">
        <Suspense fallback={null}>
          <SharedPassport params={params} />
        </Suspense>
      </main>
      <BottomNav />
    </>
  );
}
