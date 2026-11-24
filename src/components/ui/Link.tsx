"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useDataSaver } from "@/lib/data-saver";

export default function Link({ prefetch, ...rest }: ComponentProps<typeof NextLink>) {
  const saver = useDataSaver();
  return <NextLink prefetch={saver ? false : prefetch} {...rest} />;
}
