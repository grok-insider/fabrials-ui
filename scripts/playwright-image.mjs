// The pinned Playwright container that the visual suite (visual.mjs) and the skeleton suite (loading.mjs) run in.
// Its browsers belong to one release of Playwright, so it moves together with @playwright/test and playwright-core;
// tests/unit/toolchain.test.ts compares them, and the command in the design system skill, with this line.
export const playwrightImage =
  "mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199";
