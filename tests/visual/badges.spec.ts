// Tags and states in a real browser: the count shape, icon sizes, the live mark, the line their words share with the text beside
// them, and a tag that is a button or a link. Engine-agnostic: assertions read state and geometry, never pixels.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/iframe.html?id=tests-feedback--tags&viewMode=story&globals=theme:light");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

const breath = (page: Page, selector: string) => page.locator(selector).first().evaluate((dot) => getComputedStyle(dot).animationName);

test("a count sits centred in a tag at least as wide as it is tall, and an icon is 12 px, 14 px in lg", async ({ page }) => {
  await open(page);
  for (const size of ["sm", "default", "lg"]) {
    const selector = size === "default" ? '.fui-badge[data-count]:not([data-size]):not([data-variant="solid"]):not([data-variant="outline"])' : `.fui-badge[data-count][data-size="${size}"]`;
    const box = (await page.locator(selector).first().boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(box.height - 0.5);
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
