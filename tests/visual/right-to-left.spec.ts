// Pieces that a script, a transform or a language of their own place, in a page that reads the other way. That no rule names a side
// of the screen is read from the sheets (tests/unit/stylesheet-rules.test.ts); this is what they come to. Each story is loaded once.
import { expect, test, type Page } from "@playwright/test";
import { box, words } from "./geometry";

/** Opens a story and asks about it both ways: `start` and `end` are the sides of the screen where a line starts and ends. */
async function bothWays(page: Page, story: string, ask: (way: { dir: "ltr" | "rtl"; start: "left" | "right"; end: "left" | "right" }) => Promise<void>) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root > *").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const way of [{ dir: "ltr", start: "left", end: "right" }, { dir: "rtl", start: "right", end: "left" }] as const)
    await test.step(way.dir, async () => {
      await page.evaluate((dir) => void (document.documentElement.dir = dir), way.dir);
      await ask(way);
    });
}

test("the thumb of a switch rests at the start and goes to the end", async ({ page }) => {
  const toggle = page.getByRole("switch");
  const thumb = page.locator(".fui-switch-thumb");
  await bothWays(page, "components-switch--playground", async ({ start, end }) => {
    // Read once it has stopped. 3 px is the edge and the padding of the track; 19 is what a thumb of 14 leaves of it.
    const gaps = async () => {
      await expect.poll(() => thumb.evaluate((node) => node.getAnimations().length)).toBe(0);
      const [track, inside] = [await box(toggle), await box(thumb)];
      return { [start]: Math.abs(Math.round(inside[start] - track[start])), [end]: Math.abs(Math.round(inside[end] - track[end])) };
    };
    await expect(toggle).toBeChecked();
    expect(await gaps()).toEqual({ [start]: 19, [end]: 3 });
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    expect(await gaps()).toEqual({ [start]: 3, [end]: 19 });
    await toggle.click();
  });
});

test("the rail of a timeline runs through its marks", async ({ page }) => {
  await bothWays(page, "tests-monitoring--gallery", async ({ start }) => {
    const item = page.locator(".fui-timeline-item").first();
    const [offset, line] = await item.evaluate((node, start) => [getComputedStyle(node, "::after")[start], getComputedStyle(node, "::after").borderInlineStartWidth], start);
    expect(line).toBe("1px");
    const rail = (await box(item))[start] + (start === "left" ? 1 : -1) * (parseFloat(offset!) + 0.5);
    expect(Math.abs(rail - (await box(item.locator(".fui-timeline-marker"))).cx)).toBeLessThanOrEqual(0.5);
  });
});

test("the arrows of a pagination turn, and a command still reads from left to right with its key at the right", async ({ page }) => {
  await bothWays(page, "tests-components-gallery--gallery", async ({ dir }) => {
    const turned = await page.locator(".fui-pagination-step svg").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).transform));
    expect(new Set(turned)).toEqual(new Set([dir === "ltr" ? "none" : "matrix(-1, 0, 0, 1, 0, 0)"]));
    const snippet = page.locator(".fui-snippet").first();
    const [plate, line, key] = [await box(snippet), await words(snippet.locator(".fui-snippet-line").first()), await box(snippet.locator(".fui-copy-key > button"))];
    expect(line.left - plate.left).toBeLessThan(40);
    expect(plate.right - key.right).toBeLessThan(12);
    expect(key.left).toBeGreaterThan(line.left + 40);
  });
});

test("the words of a suggestion, the link that skips to the page and the bar of a selection start at the start", async ({ page }) => {
  await bothWays(page, "patterns-generic--suggestion-cards", async ({ start, end }) => {
    const card = page.locator(".fui-suggestion-card").first();
    const [plate, title] = [await box(card), await words(card.locator(".fui-suggestion-card-title"))];
    expect(Math.abs(title[start] - plate[start])).toBeLessThan(Math.abs(title[end] - plate[end]) + 60);
  });
  await bothWays(page, "tests-foundation--accounts", async ({ start, end }) => {
    const sides = await page.locator(".fui-skip-link").evaluate((node, [start, end]) => [getComputedStyle(node)[start], getComputedStyle(node)[end]], [start, end] as const);
    expect(sides[0]).toBe("8px");
    expect(sides[1]).not.toBe("8px");
  });
  await bothWays(page, "tests-commands--bulk", async ({ start }) => {
    const bar = page.locator(".fui-bulk-actions:not([data-empty])").first();
    await expect(bar).toBeVisible();
    const padding = await bar.evaluate((node) => [getComputedStyle(node).paddingLeft, getComputedStyle(node).paddingRight]);
    expect(padding).toEqual(start === "left" ? ["16px", "8px"] : ["8px", "16px"]);
  });
});
