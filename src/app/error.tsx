"use client";

import * as Sentry from "@sentry/nextjs";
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
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-fg text-2xl font-bold tracking-tight">Something went wrong</h1>
      <p className="text-subtle mt-2 text-[15px]">
        We couldn&apos;t load this page. Try again in a moment.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="bg-fg text-canvas rounded-xl px-5 py-3 text-[15px] font-semibold"
        >
          Try again
        </button>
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
