export type Placement = { side: "down" | "up"; maxHeight: number };

const GAP = 8;
const EDGE = 8;
const MIN_USEFUL = 160;

export function placeMenu(
  trigger: { top: number; bottom: number },
  viewportHeight: number,
  wanted: number,
): Placement {
  const below = Math.max(0, viewportHeight - trigger.bottom - GAP - EDGE);
  const above = Math.max(0, trigger.top - GAP - EDGE);
  const fitsBelow = below >= Math.min(wanted, MIN_USEFUL);
  if (fitsBelow || below >= above) {
    return { side: "down", maxHeight: Math.max(MIN_USEFUL / 2, Math.min(wanted, below)) };
  }
  return { side: "up", maxHeight: Math.max(MIN_USEFUL / 2, Math.min(wanted, above)) };
}

export function menuHeight(rows: number, rowPx = 44, padding = 12, cap = 288): number {
  return Math.min(cap, rows * rowPx + padding);
}
