// Tags, states and keys in a real browser: the count shape, icon sizes, the live mark, the line their words share with the text beside
// them, a tag that is a button or a link, and the contrast of small words on a tint. Engine-agnostic: assertions read state, geometry
// and computed colours, never pixels.
import { expect, test, type Locator, type Page } from "@playwright/test";

const open = async (page: Page, { story = "tests-feedback--tags", theme = "light" } = {}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** The lowest contrast of these words with all that is painted under them. */
const contrast = (words: Locator) =>
  words.evaluateAll((nodes) => {
    const context = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
    const paint = (colour: string) => {
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = [...context.getImageData(0, 0, 1, 1).data].map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
    };
    return Math.min(
      ...nodes.map((node) => {
        const grounds: string[] = [];
        for (let at: Element | null = node; at; at = at.parentElement) grounds.unshift(getComputedStyle(at).backgroundColor);
        const under = grounds.map(paint).at(-1)!;
        const ink = paint(getComputedStyle(node).color);
        return (Math.max(ink, under) + 0.05) / (Math.min(ink, under) + 0.05);
      }),
    );
  });

const breath = (page: Page, selector: string) => page.locator(selector).first().evaluate((dot) => getComputedStyle(dot).animationName);

test("a count sits centred in a tag at least as wide as it is tall, and an icon is 12 px, 14 px in lg", async ({ page }) => {
  await open(page);
  const counts = await page.locator(".fui-badge[data-count]").evaluateAll((nodes) =>
    nodes.map((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const [box, text] = [node.getBoundingClientRect(), range.getBoundingClientRect()];
      return { size: node.getAttribute("data-size"), spare: box.width - box.height, off: Math.abs(text.left + text.right - box.left - box.right) / 2 };
    }),
  );
  expect(new Set(counts.map(({ size }) => size)).size).toBe(3);
  for (const { spare, off } of counts) {
    expect(spare).toBeGreaterThanOrEqual(-0.5);
    expect(off).toBeLessThan(0.5);
  }
  const icon = (selector: string) => page.locator(selector).first().boundingBox();
  expect((await icon('.fui-badge:not([data-size]) > svg'))!.width).toBeCloseTo(12, 0);
  expect((await icon('.fui-badge[data-size="lg"] > svg'))!.width).toBeCloseTo(14, 0);
  expect((await page.locator('.fui-badge[data-size="lg"]').first().boundingBox())!.height).toBeCloseTo(24, 0);
});

test("a live mark breathes only without reduced motion, and never in a skeleton", async ({ page }) => {
  await open(page);
  // The suite runs under reduced motion.
  expect(await breath(page, ".fui-status-dot[data-pulse]")).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await breath(page, ".fui-status-dot[data-pulse]")).toBe("fui-live");
  expect(await breath(page, "[data-fui-loading] .fui-status-dot[data-pulse]")).toBe("none");
});

test("a state shares the line of the text around it, and its mark centres on the first line of its words", async ({ page }) => {
  await open(page);
  // The foot of the text itself, not of its box: two texts of one size with the same foot stand on the same baseline.
  const feet = await page.evaluate(() => {
    const foot = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects()[0]!.bottom;
    };
    const words = (node: Element) => [...node.childNodes].filter((child) => child.nodeType === Node.TEXT_NODE).at(-1)!;
    const sentence = [...document.querySelectorAll("p")].find((node) => node.textContent!.startsWith("In a sentence"))!;
    // A tag with a mark, one with an icon and one with neither, in a row that aligns on the baseline.
    const row = document.createElement("div");
    row.style.cssText = "display: flex; align-items: baseline";
    for (const kind of [".fui-badge:not(:has(> *))", '.fui-badge[data-variant="outline"]:has(> .fui-status-dot)', ".fui-badge:not([data-size]):has(> svg)"]) row.append(document.querySelector(kind)!.cloneNode(true));
    document.body.append(row);
    return { text: foot(sentence.firstChild!), state: foot(sentence.querySelector(".fui-status-label")!.firstChild!), tags: [...row.children].map((tag) => foot(words(tag))) };
  });
  expect(Math.abs(feet.state - feet.text)).toBeLessThan(0.5);
  expect(Math.max(...feet.tags) - Math.min(...feet.tags)).toBeLessThan(0.5);
  const long = await page.locator(".fui-status", { hasText: "A state with a long name" }).evaluate((status) => {
    const mark = status.querySelector(".fui-status-dot")!.getBoundingClientRect();
    const label = status.querySelector(".fui-status-label")!;
    const line = parseFloat(getComputedStyle(label).lineHeight);
    const box = label.getBoundingClientRect();
    return { lines: Math.round(box.height / line), offset: mark.top + mark.height / 2 - (box.top + line / 2) };
  });
  expect(long.lines).toBeGreaterThan(1);
  expect(Math.abs(long.offset)).toBeLessThan(0.75);
});

test("a tag that is a button takes the keyboard, says whether it is pressed, and deepens under the pointer", async ({ page }) => {
  await open(page);
  const labels = page.getByRole("group", { name: "Labels" });
  const receipts = labels.getByRole("button", { name: "Receipts" });
  const travel = labels.getByRole("button", { name: "Travel" });
  await expect(receipts).toHaveAttribute("aria-pressed", "true");
  await expect(travel).toHaveAttribute("aria-pressed", "false");
  const rest = await travel.evaluate((node) => getComputedStyle(node).backgroundColor);
  await travel.focus();
  await expect(travel).toBeFocused();
  expect(await travel.evaluate((node) => getComputedStyle(node).outlineStyle)).toBe("solid");
  await page.keyboard.press("Space");
  await expect(travel).toHaveAttribute("aria-pressed", "true");
  await expect(receipts).toHaveAttribute("aria-pressed", "false");
  // Pressed: the deeper tint and an edge in its colour.
  const pressed = await travel.evaluate((node) => ({ background: getComputedStyle(node).backgroundColor, edge: getComputedStyle(node).boxShadow }));
  expect(pressed.background).not.toBe(rest);
  expect(pressed.edge).not.toBe("none");
  await page.mouse.move(0, 0);
  const family = labels.getByRole("button", { name: "Family" });
  const before = await family.evaluate((node) => getComputedStyle(node).backgroundColor);
  await family.hover();
  await expect.poll(() => family.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(before);
  expect(await family.evaluate((node) => getComputedStyle(node).cursor)).toBe("pointer");
  await expect(labels.getByRole("link", { name: "Current view" })).toHaveAttribute("aria-current", "page");
});

for (const theme of ["light", "dark"]) {
  test(`the words of a tag keep 4.5:1 on its tint, pressed, under the pointer and in a chosen row, ${theme}`, async ({ page }) => {
    await open(page, { theme });
    const pressed = page.getByRole("group", { name: "Pressed" }).getByRole("button");
    const chosen = page.locator("tr[data-selected] .fui-badge");
    for (const tags of [pressed, chosen]) {
      await expect(tags).toHaveCount(5);
      expect(await contrast(tags)).toBeGreaterThanOrEqual(4.5);
    }
    const link = page.getByRole("link", { name: "Open in Usage" });
    await link.hover();
    await link.evaluate((node) => Promise.all(node.getAnimations().map((move) => move.finished)));
    expect(await contrast(link)).toBeGreaterThanOrEqual(4.5);
  });

  test(`a key can be read on every button, at rest and under the pointer, and on the row a palette is on, ${theme}`, async ({ page }) => {
    await open(page, { story: "tests-feedback--keys", theme });
    const buttons = page.getByRole("button", { name: "Search" });
    await expect(buttons).toHaveCount(6);
    for (const button of await buttons.all()) {
      const variant = await button.getAttribute("data-variant");
      expect(await contrast(button.locator(".fui-kbd")), `${variant}`).toBeGreaterThanOrEqual(4.5);
      await button.hover();
      await button.evaluate((node) => Promise.all(node.getAnimations().map((move) => move.finished)));
      expect(await contrast(button.locator(".fui-kbd")), `${variant}, under the pointer`).toBeGreaterThanOrEqual(4.5);
    }
    const row = page.locator('.fui-command-item[aria-selected="true"]');
    await expect(row).toHaveCount(1);
    expect(await contrast(row.locator(".fui-kbd, .fui-kbd-separator"))).toBeGreaterThanOrEqual(4.5);
  });
}
