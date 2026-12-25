import { defineConfig, devices } from "@playwright/test";

/*
 * The skeleton suite: every docs preview of ui.fabrials.com, toggled into its
 * Loading state, in Chromium, and a sample of them in Firefox and WebKit
 * (tests/loading/slugs.ts). It runs against a production build of this
 * checkout's site. `bun run test:loading:container` builds and serves it on the
 * host and runs the browsers in the pinned Playwright image; run directly
 * (`playwright test -c playwright.loading.config.ts`) it builds and serves the
 * site itself unless LOADING_EXTERNAL is set.
 *
 * LOADING_ENGINES=all asks the three engines for every preview, as the weekly
 * run does. LOADING_WORKERS (default 2) is how many pages it opens at a time.
 */
const oneEngine = process.env.LOADING_ENGINES === "all" ? undefined : /@chromium/;
const port = process.env.LOADING_PORT ?? "3211";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/loading",
  outputDir: "./test-results/loading",
  globalSetup: "./tests/loading/global-setup.ts",
  // Shared CI runners are several times slower; a preview with thousands of
  // elements takes ~30 s per variations test locally.
  timeout: process.env.CI ? 360_000 : 120_000,
  expect: { timeout: process.env.CI ? 30_000 : 10_000 },
  fullyParallel: true,
  workers: Number(process.env.LOADING_WORKERS ?? 2),
  // Shared CI runners are slow and busy; one retry absorbs timing noise there.
  retries: process.env.CI ? 1 : 0,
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
    // The timing test runs last and alone, after the three engines, so it measures an idle machine.
    { name: "chromium", testIgnore: /perf\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 } },
    {
      name: "perf",
      testMatch: /perf\.spec\.ts/,
      dependencies: ["chromium", "firefox", "webkit"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 },
    },
    { name: "firefox", grepInvert: oneEngine, use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 } },
    { name: "webkit", grepInvert: oneEngine, use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 } },
  ],
  webServer: process.env.LOADING_EXTERNAL
    ? undefined
    : {
        command: `bun run build && bun run --cwd apps/site build && bun run --cwd apps/site next start -p ${port}`,
        url: `${baseURL}/components`,
        reuseExistingServer: !process.env.CI,
        timeout: 600_000,
      },
});
