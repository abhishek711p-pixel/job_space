"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useDataSaver } from "@/lib/data-saver";

/**
 * next/link that stops loading pages ahead of time while Data saver is on.
 * Next.js prefetches every link on screen; on slow or paid mobile data that is
 * data the learner may never use. Use this everywhere instead of next/link.
 */
export default function Link({ prefetch, ...rest }: ComponentProps<typeof NextLink>) {
  const saver = useDataSaver();
  return <NextLink prefetch={saver ? false : prefetch} {...rest} />;
}
