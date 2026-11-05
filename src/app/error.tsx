"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-fg">Something went wrong</h1>
      <p className="mt-2 text-[15px] text-subtle">
        We couldn&apos;t load this page. Try again in a moment.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-fg px-5 py-3 text-[15px] font-semibold text-canvas"
        >
          Try again
        </button>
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
