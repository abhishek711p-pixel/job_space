import type { Metadata } from "next";
import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";
import Footer from "@/components/layout/Footer";
import { RecruiterHero } from "@/components/recruiters/sections";
import LandingBody from "@/components/recruiters/LandingBody";
import { getLandingData } from "@/lib/services/landing";

export const metadata: Metadata = {
  title: "For recruiters | Job Space",
  description:
    "Hire on proof. Every candidate arrives with a PW JOB Passport: a level and verified scores from one proctored round.",
};

/** Opened from "For recruiters" on the Me tab and "Hire HUNTERs" in the footer. */
export default async function RecruitersPage() {
  const data = await getLandingData();

  return (
    <>
      <MobileHeader />
      <main className="pb-16">
        <RecruiterHero totalJobs={data.total} cities={data.cities} />
        <LandingBody jobs={data.freshJobs.slice(0, 4)} total={data.total} />
      </main>
      {/* Room for the fixed bottom nav on phones so the footer isn't hidden under it. */}
      <div className="bg-ink mt-8 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mt-16 md:pb-0">
        <Footer />
      </div>
      <BottomNav />
    </>
  );
}
