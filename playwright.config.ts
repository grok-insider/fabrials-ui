import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/visual",
  timeout: 30_000,
  // The steps between the page, a plate and a hairline are 5 to 30 levels of 255, and Playwright forgives 53 unless it is told. If a
  // computer draws letters a little differently, raise the pixels, not the threshold.
  expect: { timeout: 8_000, toHaveScreenshot: { animations: "disabled", threshold: 0.02, maxDiffPixels: 20 } },
  fullyParallel: false,
  workers: 2,
  // On GitHub a failure runs once more to be recorded, and it still counts.
  retries: process.env.CI ? 1 : 0,
  failOnFlakyTests: !!process.env.CI,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  // Recording every test in case it fails is a third of what the suite costs: pass `--trace on` to look into one.
  use: {
    // scripts/visual.mjs serves the stories there.
    baseURL: `http://127.0.0.1:${process.env.STORYBOOK_PORT ?? "6041"}`,
    browserName: "chromium",
    trace: process.env.CI ? "on-first-retry" : "off",
    contextOptions: { reducedMotion: "reduce" },
  },
});
