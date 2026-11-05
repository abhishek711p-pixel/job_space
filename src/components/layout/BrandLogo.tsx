"use client";

import { useState } from "react";
import Image from "next/image";

/** Original PW logo, exported from the Figma file. Never redraw it. */
export const PW_LOGO_SRC = "/brand/pw-logo.svg";

type Props = {
  size?: number;
  /** On dark backgrounds (footer) the round logo gets a light ring so its edge stays visible. */
  onDark?: boolean;
};

/**
 * PW logo. Falls back to a plain "PW" badge if the file is missing or fails to load,
 * so the header never shows a broken image.
 */
export default function BrandLogo({ size = 36, onDark = false }: Props) {
  const [failed, setFailed] = useState(false);
  const ring = onDark ? "ring-2 ring-white/90" : "";

  if (failed) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size, fontSize: Math.round(size * 0.3) }}
        className={`grid shrink-0 place-items-center rounded-full font-bold ${
          onDark ? "bg-ink-fg text-ink" : "bg-fg text-canvas"
        }`}
      >
        PW
      </span>
    );
  }

  return (
    <Image
      src={PW_LOGO_SRC}
      alt=""
      aria-hidden
      width={size}
      height={size}
      priority
      unoptimized
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full ${ring}`}
    />
  );
}
