/**
 * Shared look of rows in the My space rail. Every row has the same padding open or
 * closed, so its icon stays put while the rail widens.
 */
export const RAIL_ROW =
  "relative flex h-11 w-full items-center gap-3 overflow-hidden rounded-xl border px-4 text-[15px] transition-colors";
export const RAIL_ON =
  "border-line bg-surface text-fg font-medium shadow-[0_1px_2px_rgb(0_0_0/0.05)]";
export const RAIL_OFF = "border-transparent text-subtle hover:bg-surface hover:text-fg";

/**
 * Words in the rail fade in one after another as it opens (--d is each one's delay)
 * and fade out quickly when it closes, before the rail narrows past them.
 */
export const RAIL_FADE =
  "whitespace-nowrap opacity-0 -translate-x-1.5 transition-[opacity,translate] duration-150 rail-open:opacity-100 rail-open:translate-x-0 rail-open:duration-300 rail-open:delay-(--d) motion-reduce:transition-none";
export const RAIL_LABEL = `flex min-w-0 flex-1 items-center gap-3 ${RAIL_FADE}`;

/** Inline style for a fade delay. */
export const fadeDelay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;
