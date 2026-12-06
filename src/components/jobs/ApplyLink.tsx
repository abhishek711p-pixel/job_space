"use client";

import type { ComponentProps } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/ui/Link";
import { withApplyOrigin } from "@/lib/auth/next-path";

/**
 * Apply button link that carries the page it was tapped on, so a signed-out learner
 * signs in and comes back to this same page, not into the apply steps.
 */
export default function ApplyLink({
  href,
  onClick,
  ...rest
}: ComponentProps<typeof Link> & { href: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        onClick?.(e);
        // Leave new-tab and modified clicks to the browser.
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey
        ) {
          return;
        }
        e.preventDefault();
        router.push(withApplyOrigin(href, window.location.pathname + window.location.search));
      }}
      {...rest}
    />
  );
}
