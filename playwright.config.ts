import { defineConfig, devices } from "@playwright/test";

/**
 * Browser checks for things unit tests can't see: layout, menus, clipping.
 *
 *   npx playwright install chromium   (once)
 *   npm run dev                       (in another terminal)
 *   npm run test:e2e
 *
 * BASE_URL points it at staging instead of localhost.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "laptop", use: { viewport: { width: 1280, height: 720 } } },
    // Short laptop screens are where menus run off the bottom.
    { name: "short-laptop", use: { viewport: { width: 1024, height: 640 } } },
  ],
});
