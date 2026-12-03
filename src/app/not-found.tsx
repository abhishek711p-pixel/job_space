import Link from "@/components/ui/Link";
import SiteHeader from "@/components/layout/SiteHeader";
import BackButton from "@/components/ui/BackButton";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <BackButton className="mb-6 h-9" />
        <p className="text-accent text-sm font-semibold">404</p>
        <h1 className="text-fg mt-2 text-2xl font-bold tracking-tight">
          This page isn&apos;t available
        </h1>
        <p className="text-subtle mt-2 text-[15px]">The job may have closed, or the link is old.</p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/jobs"
            className="bg-fg text-canvas rounded-xl px-5 py-3 text-[15px] font-semibold"
          >
            Browse jobs
          </Link>
          <Link
            href="/"
            className="border-line text-fg rounded-xl border px-5 py-3 text-[15px] font-semibold"
          >
            Go home
          </Link>
        </div>
      </main>
    </>
  );
}
