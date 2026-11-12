/**
 * Where a dropdown menu should open: below its trigger when there's room,
 * above it when there isn't, and never taller than the space it has.
 * Pure, unit tested. Used by Dropdown and Combobox.
 */
export type Placement = { side: "down" | "up"; maxHeight: number };

const GAP = 8; // between trigger and menu
const EDGE = 8; // keep clear of the screen edge
const MIN_USEFUL = 160; // below this, a menu is too cramped to use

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

/** Rough menu height for a number of rows, capped like the menus are. */
export function menuHeight(rows: number, rowPx = 44, padding = 12, cap = 288): number {
  return Math.min(cap, rows * rowPx + padding);
}
