import { defineConfig, devices } from "@playwright/test";

/*
 * The skeleton suite: every docs preview of ui.fabrials.com, toggled into its
 * Loading state, in Chromium, and a sample of them in Firefox and WebKit
 * (tests/loading/slugs.ts). `bun run test:loading:container` builds and serves
 * this checkout's site on LOADING_PORT and runs the browsers in the pinned
 * Playwright image.
 *
 * LOADING_ENGINES=all asks the three engines for every preview, as the weekly
 * run does. LOADING_WORKERS (default 1 locally, 2 in CI) is how many pages it opens at a time.
 */
const oneEngine = process.env.LOADING_ENGINES === "all" ? undefined : /@chromium/;
const port = process.env.LOADING_PORT ?? "3211";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/loading",
  // scripts/loading.mjs has built the site, and nothing serves it yet.
  webServer: process.env.SITE_BUILT ? { command: `node node_modules/next/dist/bin/next start -p ${port}`, cwd: "apps/site", url: `${baseURL}/api/health` } : undefined,
  outputDir: "./test-results/loading",
  globalSetup: "./tests/loading/global-setup.ts",
  // One test does everything for a preview, and shared CI runners are several times slower.
  timeout: process.env.CI ? 360_000 : 120_000,
  expect: { timeout: process.env.CI ? 30_000 : 10_000 },
  fullyParallel: true,
  workers: Number(process.env.LOADING_WORKERS ?? (process.env.CI ? 2 : 1)),
  // Shared CI runners are slow and busy; one retry absorbs timing noise there.
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report/loading" }]],
  use: {
    baseURL,
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    // Recording every test in case it fails is a third of its cost: pass `--trace on` to look into one.
    trace: process.env.CI ? "on-first-retry" : "off",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 } },
    { name: "firefox", grepInvert: oneEngine, use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 } },
    { name: "webkit", grepInvert: oneEngine, use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 } },
  ],
});
