import Link from "@/components/ui/Link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-accent text-sm font-semibold">404</p>
      <h1 className="text-fg mt-2 text-2xl font-bold tracking-tight">
        This page doesn&apos;t exist
      </h1>
      <p className="text-subtle mt-2 text-[15px]">
        The link may be old, or the job may have closed.
      </p>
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
  );
}
