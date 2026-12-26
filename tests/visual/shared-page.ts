import { expect, test, type Page } from "@playwright/test";

/**
 * One page for the tests of a file that only read, because loading a story costs more than what most of them ask. A test that types,
 * points, or changes what is on the page takes the `page` of its own. A failure ends the worker, and this page with it.
 */
export function sharedPage() {
  let page: Page;
  test.beforeAll(async ({ browser }) => void (page = await browser.newPage()));
  test.afterAll(() => page.close());
  return () => page;
}

/** Opens a story at a width. A page that is on it already only takes the width. */
export async function visit(page: Page, story: string, { theme = "light", width = 1440, height = 960 } = {}) {
  await page.setViewportSize({ width, height });
  const address = `/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`;
  if (page.url().endsWith(address)) return;
  await page.goto(address);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
