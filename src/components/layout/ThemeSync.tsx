"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { setThemeAction } from "@/app/profile/actions";

type Pref = "LIGHT" | "DARK";

const toTheme = (p: Pref) => (p === "DARK" ? "dark" : "light");

/**
 * Keeps dark mode the same on every device for signed in learners. On load the
 * account's choice wins over this browser's; after that every change, from the
 * header button or the Me page, is saved to the account.
 */
export default function ThemeSync({ saved }: { saved: Pref | null }) {
  const { theme, setTheme } = useTheme();
  const last = useRef<string | null>(saved ? toTheme(saved) : null);
  const started = useRef(false);

  useEffect(() => {
    if (theme !== "light" && theme !== "dark") return;
    if (!started.current) {
      started.current = true;
      if (last.current && last.current !== theme) setTheme(last.current);
      return;
    }
    if (theme === last.current) return;
    last.current = theme;
    // Quick back and forth taps send only the final choice.
    const timer = setTimeout(() => {
      void setThemeAction(theme === "dark" ? "DARK" : "LIGHT").catch(() => undefined);
    }, 400);
    return () => clearTimeout(timer);
  }, [theme, setTheme]);

  return null;
}
