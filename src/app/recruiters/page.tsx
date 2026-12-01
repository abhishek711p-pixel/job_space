import type { Metadata } from "next";
import SiteHeader from "@/components/layout/SiteHeader";
import BottomNav from "@/components/layout/BottomNav";
import Footer from "@/components/layout/Footer";
import { RecruiterHero } from "@/components/recruiters/sections";
import LandingBody from "@/components/landing/LandingBody";
import { getLandingData } from "@/lib/services/landing";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export const metadata: Metadata = {
  title: "For recruiters | Job Space",
  description:
    "Hire on proof. Every candidate arrives with a PW Job Passport: a level and verified scores from one proctored round.",
};

export default async function RecruitersPage() {
  const [data, cms] = await Promise.all([getLandingData(), getPublishedCmsConfig()]);

  return (
    <>
      <SiteHeader />
      <main className="pb-16">
        <RecruiterHero totalJobs={data.total} cities={data.cities} copy={cms.content.hero} />
        <LandingBody
          jobs={data.freshJobs.slice(0, cms.rules.landingPreviewCount)}
          total={data.total}
          cms={cms}
        />
      </main>
      <div className="bg-ink mt-8 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mt-16 md:pb-0">
        <Footer />
      </div>
      <BottomNav />
    </>
  );
}
