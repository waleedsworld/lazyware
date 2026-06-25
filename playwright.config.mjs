import { defineConfig, devices } from "@playwright/test";

/**
 * Lazyware is a static single-file app served as-is (no build step).
 * Playwright spins up `python3 -m http.server 8242` so the .glb models and
 * assets are reachable over HTTP the way the app expects.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }]]
    : "list",
  timeout: 30_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL: "http://127.0.0.1:8242",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "python3 -m http.server 8242",
    url: "http://127.0.0.1:8242",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
