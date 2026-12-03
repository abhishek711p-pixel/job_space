"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { RAIL_LABEL, RAIL_OFF, RAIL_ROW, fadeDelay } from "./rail-styles";

export default function ThemeToggle({ variant = "icon" }: { variant?: "icon" | "rail" }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isDark = mounted && resolvedTheme === "dark";

  if (variant === "rail") {
    return (
      <button
        type="button"
        aria-label="Toggle dark mode"
        title={isDark ? "Light mode" : "Dark mode"}
        onClick={() => setTheme(isDark ? "light" : "dark")}
        className={`${RAIL_ROW} ${RAIL_OFF}`}
      >
        {isDark ? (
          <Sun size={18} className="shrink-0" aria-hidden />
        ) : (
          <Moon size={18} className="shrink-0" aria-hidden />
        )}
        <span className={RAIL_LABEL} style={fadeDelay(330)}>
          {isDark ? "Light mode" : "Dark mode"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-label="Toggle dark mode"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="text-fg hover:bg-accent-soft grid h-10 w-10 place-items-center rounded-full transition-colors"
    >
      {isDark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
