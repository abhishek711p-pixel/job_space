"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{ fontFamily: "system-ui, sans-serif", padding: "48px 16px", textAlign: "center" }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Something went wrong</h1>
        <p style={{ marginTop: 8, color: "#6b7078" }}>
          Please refresh the page or come back in a moment.
        </p>
        <Link
          href="/"
          style={{ display: "inline-block", marginTop: 24, textDecoration: "underline" }}
        >
          Go home
        </Link>
      </body>
    </html>
  );
}
