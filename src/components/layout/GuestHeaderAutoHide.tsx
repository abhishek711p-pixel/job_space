"use client";

import { useEffect, useRef } from "react";

/**
 * For signed-out visitors on desktop: the top bar stays at the top of the screen, slides
 * away while scrolling down and comes back as soon as they scroll up. Rendered inside the
 * header, it works on the header it sits in; phones and signed-in pages are left alone.
 */
export default function GuestHeaderAutoHide() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const header = ref.current?.closest("header");
    if (!header) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    let lastY = window.scrollY;
    let hidden = false;

    const show = (visible: boolean) => {
      if (hidden === !visible) return;
      hidden = !visible;
      header.style.transform = visible ? "" : "translateY(-100%)";
    };

    // Cheap enough to run on every scroll event; it only writes when the state flips.
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      // Small jitters (trackpads) don't flip it; near the top it always shows.
      if (y < header.offsetHeight) show(true);
      else if (delta > 6) show(false);
      else if (delta < -6) show(true);
      if (Math.abs(delta) > 6 || y < header.offsetHeight) lastY = y;
    };
    // Tabbing into the bar brings it back.
    const onFocus = () => show(true);

    const apply = () => {
      if (desktop.matches) {
        header.style.position = "sticky";
        header.style.top = "0";
        header.style.transition = calm.matches ? "" : "transform 220ms ease";
        lastY = window.scrollY;
        window.addEventListener("scroll", onScroll, { passive: true });
        header.addEventListener("focusin", onFocus);
      } else {
        reset();
      }
    };
    const reset = () => {
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", onFocus);
      hidden = false;
      header.style.position = "";
      header.style.top = "";
      header.style.transition = "";
      header.style.transform = "";
    };

    apply();
    desktop.addEventListener("change", apply);
    return () => {
      desktop.removeEventListener("change", apply);
      reset();
    };
  }, []);

  return <span ref={ref} hidden />;
}
