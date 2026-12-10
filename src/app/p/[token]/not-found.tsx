import Link from "@/components/ui/Link";
import SiteHeader from "@/components/layout/SiteHeader";

export default function PassportLinkNotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <h1 className="text-fg text-2xl font-bold tracking-tight">
          This passport link isn&apos;t valid
        </h1>
        <p className="text-subtle mt-2 text-[15px]">
          It may be cut short or copied wrong. Ask the person to share their passport again.
        </p>
        <Link
          href="/jobs"
          className="bg-fg text-canvas mt-6 rounded-xl px-5 py-3 text-[15px] font-semibold"
        >
          Browse jobs
        </Link>
      </main>
    </>
  );
}
