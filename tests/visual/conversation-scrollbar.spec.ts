import { expect, test } from "@playwright/test";

// The suite's browser hides every scrollbar, so nothing in it can see a rail drawn over one. This file runs with scrollbars
// that take room, as a desktop browser on Windows or Linux has them.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const BENCH = "/iframe.html?id=tests-conversation--pieces&viewMode=story";

test("the log's scrollbar stands in the gutter: the words end where the composer does, and the rail between them and the bar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BENCH}&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible({ timeout: 20_000 });

  for (const [index, name, rail] of [[0, "with a rail", true], [2, "measured", false], [3, "no rail", false], [6, "right to left", true], [7, "centred", true]] as const) {
    const board = page.locator(".fui-conversation").nth(index);
    await expect(board.locator(".fui-conversation-rail")).toHaveCount(rail ? 1 : 0);
    // Distances from the start edge of the conversation, whichever side that is.
    const { bar, log, words, composer, key, strip } = await board.evaluate((root) => {
      const frame = root.getBoundingClientRect();
      const rtl = getComputedStyle(root).direction === "rtl";
      const span = (box: { left: number; right: number }) =>
        rtl ? { start: frame.right - box.right, end: frame.right - box.left } : { start: box.left - frame.left, end: box.right - frame.left };
      const of = (selector: string) => {
        const node = root.querySelector(selector);
        return node ? span(node.getBoundingClientRect()) : null;
      };
      const content = root.querySelector<HTMLElement>(".fui-conversation-content")!;
      const column = root.querySelector<HTMLElement>(".fui-conversation-column")!;
      const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(column);
      const { start, end } = of(".fui-conversation-column")!;
      return {
        bar: content.offsetWidth - content.clientWidth,
        log: frame.width,
        words: { start: start + Number.parseFloat(paddingInlineStart), end: end - Number.parseFloat(paddingInlineEnd) },
        composer: of(".fui-composer")!,
        key: of(".fui-conversation-jump")!,
        strip: of(".fui-conversation-rail"),
      };
    });
    expect(bar, "this browser's scrollbar takes room").toBeGreaterThan(0);
    expect(words.start, name).toBeCloseTo(composer.start, 0);
    expect(words.end, name).toBeCloseTo(composer.end, 0);
    // The composer is in the middle of the conversation, and the key back to the end over the middle of the composer.
    expect(composer.start, name).toBeCloseTo(log - composer.end, 0);
    expect(key.start - composer.start, name).toBeCloseTo(composer.end - key.end, 0);
    if (!strip) continue;
    expect(strip.start - words.end, name).toBeGreaterThanOrEqual(7.5);
    expect(log - bar - strip.end, name).toBeGreaterThanOrEqual(3.5);
  }
});
