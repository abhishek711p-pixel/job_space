import Link from "@/components/ui/Link";
import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";
import Hero from "@/components/landing/Hero";
import FreshJobs from "@/components/landing/FreshJobs";
import HowItWorksMobile from "@/components/landing/HowItWorksMobile";
import VerifiedCard from "@/components/landing/VerifiedCard";
import BrowseByType from "@/components/landing/BrowseByType";
import LandingBody from "@/components/recruiters/LandingBody";
import Footer from "@/components/layout/Footer";
import { getLandingData } from "@/lib/services/landing";

export default async function HomePage() {
  const data = await getLandingData();

  const quickFilters = [
    {
      label: "Internships",
      href: "/jobs?type=INTERNSHIP",
      icon: "book",
      count: data.counts.internships,
    },
    {
      label: "Freshers",
      href: "/jobs?experience=fresher",
      icon: "user",
      count: data.counts.freshers,
    },
    { label: "Remote", href: "/jobs?workMode=REMOTE", icon: "house", count: data.counts.remote },
    ...data.categories.map((c) => ({
      label: c.name,
      href: `/jobs?category=${c.slug}`,
      icon: c.icon,
      count: c.count,
    })),
  ];

  const chips = quickFilters
    .filter((c) => c.count > 0)
    .map(({ label, href, icon }) => ({ label, href, icon }));

  const browseItems = [
    ...data.categories.map((c) => ({
      label: c.name,
      href: `/jobs?category=${c.slug}`,
      icon: c.icon,
      count: c.count,
    })),
    {
      label: "Internships",
      href: "/jobs?type=INTERNSHIP",
      icon: "book",
      count: data.counts.internships,
    },
    { label: "Remote", href: "/jobs?workMode=REMOTE", icon: "house", count: data.counts.remote },
  ].filter((i) => i.count > 0);

  return (
    <>
      <MobileHeader />
      <main className="pb-28 md:pb-0">
        <Hero totalJobs={data.total} cities={data.cities} chips={chips} />
        <FreshJobs jobs={data.freshJobs} />
        <HowItWorksMobile />
        <VerifiedCard />
        <BrowseByType items={browseItems} />
        <p className="text-subtle mt-10 px-4 text-center text-[15px] md:hidden">
          Hiring?{" "}
          <Link href="/recruiters" className="text-fg font-medium underline underline-offset-4">
            {data.total === 0 ? "Post the first job" : "Post a job on Job Space"}
          </Link>
        </p>
        {/* Laptops get the full landing page from the desktop design. Phones keep the app home above. */}
        <div className="hidden md:block">
          <LandingBody jobs={data.freshJobs.slice(0, 5)} total={data.total} />
        </div>
      </main>
      <div className="mt-24 hidden md:block">
        <Footer />
      </div>
      <BottomNav />
    </>
  );
}
