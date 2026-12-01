import SiteHeader from "@/components/layout/SiteHeader";
import BottomNav from "@/components/layout/BottomNav";
import Hero from "@/components/landing/Hero";
import AnnouncementBanner from "@/components/landing/AnnouncementBanner";
import FreshJobs from "@/components/landing/FreshJobs";
import HowItWorksMobile from "@/components/landing/HowItWorksMobile";
import VerifiedCard from "@/components/landing/VerifiedCard";
import BrowseByType from "@/components/landing/BrowseByType";
import LandingBody from "@/components/landing/LandingBody";
import Footer from "@/components/layout/Footer";
import { getLandingData } from "@/lib/services/landing";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export default async function HomePage() {
  const [data, cms] = await Promise.all([getLandingData(), getPublishedCmsConfig()]);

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

  const heroCopy = cms.content.hero;
  const freshMobile = data.freshJobs.slice(0, cms.rules.freshJobsCount);
  const previewJobs = data.freshJobs.slice(0, cms.rules.landingPreviewCount);

  return (
    <>
      <SiteHeader />
      <AnnouncementBanner
        enabled={heroCopy.announcementEnabled}
        text={heroCopy.announcementText}
        href={heroCopy.announcementHref}
      />
      <main className="pb-24 md:pb-0">
        <Hero totalJobs={data.total} cities={data.cities} chips={chips} copy={heroCopy} />
        <FreshJobs jobs={freshMobile} copy={heroCopy} levels={cms.levels} />
        <HowItWorksMobile copy={heroCopy} />
        <VerifiedCard copy={heroCopy} supportEmail={cms.content.footer.supportEmail} />
        <BrowseByType items={browseItems} heading={heroCopy.browseHeading} />
        <div className="hidden md:block">
          <LandingBody jobs={previewJobs} total={data.total} cms={cms} />
        </div>
      </main>
      <div className="mt-16 hidden md:block">
        <Footer />
      </div>
      <BottomNav />
    </>
  );
}
