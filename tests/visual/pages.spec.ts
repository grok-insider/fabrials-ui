// What a whole page owes its reader, whatever is on it: it is still while nothing is at work and nearly free while something is, it ends
// where its content does, and it is no wider than a phone in the engine that measures a turning light otherwise.
import { expect, firefox, test, type APIRequestContext, type Page } from "@playwright/test";

/** Benches full of what works: lights, meters and the pill; marks, spinners, carets and bars; bones; a dot that says live. */
const AT_WORK = ["tests-live--pieces", "tests-agents--pieces", "tests-loading--gallery", "tests-monitoring--gallery"];

/** The pages that agents and products copy. One that is added is judged as well. */
const patterns = async (request: APIRequestContext) => {
  const { entries } = (await (await request.get("/index.json")).json()) as { entries: Record<string, { id: string; type: string }> };
  return Object.values(entries).filter(({ id, type }) => type === "story" && /^(?:patterns|overview)-/.test(id)).map(({ id }) => id);
};

const open = async (page: Page, story: string) => {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root > *").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** The style passes and the layouts of a second in which nobody touches the page. */
async function passes(page: Page) {
  const client = await page.context().newCDPSession(page);
  await client.send("Performance.enable");
  const read = async () => Object.fromEntries((await client.send("Performance.getMetrics")).metrics.map(({ name, value }) => [name, value]));
  const before = await read();
  await page.waitForTimeout(1_000);
  const after = await read();
  await client.detach();
  return { style: after.RecalcStyleCount! - before.RecalcStyleCount!, layout: after.LayoutCount! - before.LayoutCount! };
}

const repeats = (page: Page) => page.evaluate(() => document.getAnimations().some((motion) => motion.effect?.getComputedTiming().iterations === Infinity));

/** Where the last thing that is seen ends. The observer knows what an ancestor clips, such as the table behind a chart. */
const seenTo = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const observer = new IntersectionObserver((all) => resolve(scrollY + Math.max(...all.map(({ intersectionRect: { width, height, bottom } }) => (width > 1 && height > 1 ? bottom : 0)))), { root: document, rootMargin: "99999px" });
        for (const node of document.querySelectorAll("#storybook-root *"))
          if ((!node.childElementCount || node.matches("svg")) && node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) observer.observe(node);
      }),
  );

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" }, viewport: { width: 1440, height: 900 } });

  test("a page to copy ends where its content does, and once it is drawn it is still", async ({ page, request }) => {
    test.setTimeout(180_000);
    for (const story of await patterns(request)) {
      await open(page, story);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      if (height > 900) expect.soft(height - (await seenTo(page)), `${story}: the room under what is seen`).toBeLessThanOrEqual(96);
      const settled = { message: story, timeout: 5_000 };
      if (await repeats(page)) await expect.soft.poll(async () => (await passes(page)).style, settled).toBeLessThan(10);
      else await expect.soft.poll(() => passes(page), settled).toEqual({ style: 0, layout: 0 });
    }
  });

  test("a page full of what works wakes only for the end of a turn: under 15 style passes a second, however many work", async ({ page }) => {
    for (const story of AT_WORK) {
      await open(page, story);
      expect(await repeats(page), story).toBe(true);
      await expect.soft.poll(async () => (await passes(page)).style, story).toBeLessThan(15);
    }
  });
});

test("in Firefox no page is wider than a phone, wherever a light is in its turn", async ({ baseURL, request }) => {
  test.setTimeout(180_000);
  const browser = await firefox.launch();
  const page = await browser.newPage({ baseURL, reducedMotion: "no-preference", viewport: { width: 390, height: 844 } });
  for (const story of [...(await patterns(request)), ...AT_WORK]) {
    await open(page, story);
    const past = await page.evaluate(() => {
      const turning = document.getAnimations().filter((motion) => motion.effect?.getComputedTiming().iterations === Infinity);
      return [0.125, 0.25, 0.375].map((part) => {
        for (const motion of turning) motion.currentTime = part * Number(motion.effect!.getComputedTiming().duration);
        return document.documentElement.scrollWidth - innerWidth;
      });
    });
    expect.soft(Math.max(...past), `${story}: wider than the window by`).toBeLessThanOrEqual(0);
  }
  await browser.close();
});
