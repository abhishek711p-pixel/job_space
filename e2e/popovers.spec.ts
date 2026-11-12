import { expect, test, type Page } from "@playwright/test";

/**
 * Every dropdown and menu must open fully visible: not cut off by a parent,
 * not under another element, not off the screen. This is the check that would
 * have caught the clipped location menu on the home page.
 */

const PAGES = ["/", "/jobs", "/saved", "/passport", "/passport/sample", "/recruiters"];

async function hiddenCorners(page: Page): Promise<number> {
  return page.evaluate(() => {
    const pop = document.querySelector<HTMLElement>("[role=listbox],[role=menu]");
    if (!pop) return -1;
    const r = pop.getBoundingClientRect();
    const points: [number, number][] = [
      [r.left + 6, r.top + 6],
      [r.right - 6, r.top + 6],
      [r.left + 6, r.bottom - 6],
      [r.right - 6, r.bottom - 6],
      [(r.left + r.right) / 2, (r.top + r.bottom) / 2],
    ];
    return points.filter(([x, y]) => {
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return true;
      const el = document.elementFromPoint(x, y);
      return !el || !pop.contains(el);
    }).length;
  });
}

for (const path of PAGES) {
  test(`menus open fully visible on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");

    // A handful per page is enough; job cards repeat the same menu.
    const triggers = page.locator("button[aria-haspopup]:visible");
    const count = Math.min(await triggers.count(), 6);

    for (let i = 0; i < count; i++) {
      const trigger = triggers.nth(i);
      const name = (await trigger.getAttribute("aria-label")) ?? `trigger ${i}`;
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
      await expect(page.locator("[role=listbox],[role=menu]").first()).toBeVisible();

      const hidden = await hiddenCorners(page);
      expect(hidden, `"${name}" menu on ${path} is cut off or covered`).toBe(0);

      await page.keyboard.press("Escape");
      if (await page.locator("[role=listbox],[role=menu]").count()) await trigger.click();
    }
  });
}

test("page never scrolls sideways", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0);
  }
});
