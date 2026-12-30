import Link from "@/components/ui/Link";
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

export const metadata = {
  title: "Jobs and Internships for Freshers | Job Space by PW Skills",
  description: "Explore fresher jobs, remote roles and internships on Job Space by PW Skills. Filter by city and experience, then check each role’s qualification requirements.",
  alternates: { canonical: "/" },
};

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
        <section className="mx-auto max-w-3xl px-4 py-10" aria-labelledby="qualification-faq">
          <h2 className="text-xl font-semibold" id="qualification-faq">How does the qualification round work?</h2>
          <p className="text-subtle mt-3">Choose a job and start your application to book its round. The listing shows the required level and whether you can take the test online or at a PW centre.</p>
          <h3 className="mt-5 font-semibold">Which jobs can I apply for with my Passport?</h3>
          <p className="text-subtle mt-2">Check your Passport level against the level shown on each job. You can use a valid Passport for eligible roles while you have applications left. <Link href="/jobs" className="underline">Browse jobs and internships</Link></p>
          <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
            <Link href="/guides/fresher-jobs" className="underline">Applying for your first job</Link>
            <Link href="/guides/qualification-round" className="underline">Qualification and Passport guide</Link>
          </div>
        </section>
      </main>
      <div className="mt-16 hidden md:block">
        <Footer />
      </div>
      <BottomNav />
    </>
  );
}
