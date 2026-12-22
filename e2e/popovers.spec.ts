import { expect, test, type Page } from "@playwright/test";

/**
 * Every dropdown and menu must open fully visible: not cut off by a parent,
 * not under another element, not off the screen. This is the check that would
 * have caught the clipped location menu on the home page.
 */

const OPEN_POPOVER = ":is([role=listbox],[role=menu],[role=dialog]):visible";

const PAGES = ["/", "/jobs", "/saved", "/passport", "/passport/sample"];

async function hiddenCorners(page: Page): Promise<number> {
  return page.locator(OPEN_POPOVER).first().evaluate((pop) => {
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
      await expect(page.locator(OPEN_POPOVER).first()).toBeVisible();

      const hidden = await hiddenCorners(page);
      expect(hidden, `"${name}" menu on ${path} is cut off or covered`).toBe(0);

      await page.keyboard.press("Escape");
      await expect(page.locator(OPEN_POPOVER)).toHaveCount(0);
    }
  });
}

test("page never scrolls sideways", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0);
  }
});

test("test-slot location menu stays within the viewport", async ({ page }) => {
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  test.skip(!email || !password, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD for a test admin.");

  await page.goto("/admin/login?next=%2Fadmin%2Frounds%2Fslots");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Test slots and registrations" })).toBeVisible();

  await page.getByRole("button", { name: /Test location/ }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  expect(await hiddenCorners(page)).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
});
