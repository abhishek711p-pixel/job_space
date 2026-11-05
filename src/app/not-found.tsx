import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-accent">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-fg">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-[15px] text-subtle">
        The link may be old, or the job may have closed.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/jobs"
          className="rounded-xl bg-fg px-5 py-3 text-[15px] font-semibold text-canvas"
        >
          Browse jobs
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-line px-5 py-3 text-[15px] font-semibold text-fg"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
