"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { setThemeAction } from "@/app/profile/actions";

type Pref = "LIGHT" | "DARK";

const toTheme = (p: Pref) => (p === "DARK" ? "dark" : "light");

export default function ThemeSync({ saved }: { saved: Pref | null }) {
  const { theme, setTheme } = useTheme();
  const last = useRef<string | null>(saved ? toTheme(saved) : null);
  const started = useRef(false);

  useEffect(() => {
    if (theme !== "light" && theme !== "dark") return;
    if (!started.current) {
      started.current = true;
      // Preserve an explicit local choice (e.g. Dark Mode toggled before login);
      // only hydrate from the DB if this browser has no stored preference yet.
      let stored: string | null = null;
      try {
        stored = localStorage.getItem("jobspace-theme");
      } catch {}
      if (stored !== "light" && stored !== "dark" && last.current && last.current !== theme) {
        setTheme(last.current);
        return;
      }
    }
    if (theme === last.current) return;
    last.current = theme;
    const timer = setTimeout(() => {
      void setThemeAction(theme === "dark" ? "DARK" : "LIGHT").catch(() => undefined);
    }, 400);
    return () => clearTimeout(timer);
  }, [theme, setTheme]);

  return null;
}
