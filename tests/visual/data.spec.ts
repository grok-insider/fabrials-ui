// The pieces that show records and figures, in a real browser: the six references of the bench, then what no unit test sees: the
// lines they share, the numbers that stay whole and the room that hidden things do not take. Assertions read geometry and state.
import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Storybook's own accessibility panel may be running axe in the same frame: wait for it rather than fail.
async function audit(page: Page) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    } catch (error) {
      if (!String(error).includes("Axe is already running") || attempt === 3) throw error;
      await page.waitForTimeout(200);
    }
  }
}

async function open(page: Page, { story = "tests-data--lines", theme = "light", width = 1440 } = {}) {
  await page.setViewportSize({ width, height: 960 });
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Where the text itself starts and ends, not its box, in a direction: `start` is the left edge and grows inwards, left to right. */
const edges = (locator: Locator) =>
  locator.evaluateAll((nodes) =>
    nodes.map((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const lines = [...range.getClientRects()].filter((line) => line.width > 0);
      return { left: Math.min(...lines.map((line) => line.left)), right: Math.max(...lines.map((line) => line.right)), lines: new Set(lines.map((line) => Math.round(line.bottom))).size };
    }),
  );

for (const theme of ["light", "dark"]) {
  for (const width of [390, 768, 1440]) {
    test(`data ${theme} ${width}`, async ({ page }) => {
      await open(page, { theme, width });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const result = await audit(page);
      expect(result.violations).toEqual([]);
      await expect(page).toHaveScreenshot(`data-${theme}-${width}.png`, { fullPage: true });
    });
  }
}

// ---------------------------------------------------------------- tables

for (const [direction, start, end] of [["ltr", "left", "right"], ["rtl", "right", "left"]] as const) {
  test(`a table starts and ends its text on the lines of the plates above it, ${direction}`, async ({ page }) => {
    await open(page);
    const side = page.locator(direction === "rtl" ? '[dir="rtl"]' : "section:not(:has([dir='rtl']))").first();
    const line = (await edges(side.locator(".fui-card-title")))[0]![start];
    for (const part of [".fui-stat:first-child .fui-stat-label", "thead th:first-child", "tbody th", "tfoot th"]) {
      for (const text of await edges(side.locator(part))) expect(Math.abs(text[start] - line), part).toBeLessThan(1.5);
    }
    const plate = (await side.locator(".fui-card").boundingBox())!;
    const last = direction === "rtl" ? plate.x + 20 : plate.x + plate.width - 20;
    for (const text of await edges(side.locator("tr > :last-child"))) expect(Math.abs(text[end] - last)).toBeLessThan(1.5);
  });
}

test("the name of a row reads as the cell beside it, and not as the head of its column", async ({ page }) => {
  await open(page);
  const look = (selector: string) =>
    page.locator(selector).first().evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.font, style.letterSpacing, style.color, style.backgroundColor, style.whiteSpace, style.textAlign, style.paddingBlock, style.borderBottom];
    });
  expect(await look("tbody th")).toEqual(await look("tbody td"));
  expect(await look("tbody th")).not.toEqual(await look("thead th"));
});

test("one hairline between two rows, the head and the foot included, and none under the last", async ({ page }) => {
  await open(page);
  const lines = await page.locator("table").first().evaluate((table) =>
    [...table.querySelectorAll("tr")].map((row) => {
      const cells = [...row.children].map((cell) => getComputedStyle(cell));
      return [...new Set(cells.map((style) => `${style.borderTopWidth} ${style.borderBottomWidth}`))].join();
    }),
  );
  expect(lines).toEqual(["0px 1px", "0px 1px", "0px 1px", "0px 1px", "0px 0px"]);
});

test("a number stays on one line under its head on a phone, and the table scrolls instead", async ({ page }) => {
  await open(page, { width: 390 });
  const table = page.locator("table").first();
  for (const column of [3, 4]) {
    const cells = await edges(table.locator(`tr:not(:has([colspan])) > :nth-child(${column})`));
    expect(cells.map((cell) => cell.lines)).toEqual(cells.map(() => 1));
    for (const cell of cells) expect(Math.abs(cell.right - cells[0]!.right)).toBeLessThan(1);
  }
  await expect(table.locator("xpath=..")).toHaveJSProperty("scrollLeft", 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the plate of a table is a named region with a tab stop while the table overflows, and nothing when it fits", async ({ page }) => {
  await open(page);
  const plate = page.locator(".fui-table-scroll").first();
  await expect(plate).not.toHaveAttribute("role");
  await expect(plate).not.toHaveAttribute("aria-label");
  await expect(plate).not.toHaveAttribute("tabindex");
  await plate.evaluate((node) => (node.style.inlineSize = "12rem"));
  const region = page.getByRole("region", { name: "October table" });
  await expect(region).toHaveAttribute("tabindex", "0");
  await region.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => plate.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  await plate.evaluate((node) => (node.style.inlineSize = ""));
  await expect(region).toHaveCount(0);
  await expect(page.getByRole("table", { name: "October" })).toBeVisible();
});

test("a chosen row has a form of its own in forced colours, where its tint is gone", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const bar = (selector: string) => page.locator(selector).first().evaluate((node) => getComputedStyle(node).borderInlineStartWidth);
  expect(await bar("tr[data-selected] > :first-child")).toBe("3px");
  expect(await bar("tbody tr:not([data-selected]) > :first-child")).toBe("0px");
  const [chosen, plain] = await edges(page.locator("table").first().locator("tbody tr:nth-child(-n+2) > th"));
  expect(Math.abs(chosen!.left - plain!.left)).toBeLessThan(1);
});

// ---------------------------------------------------------------- hidden tables

for (const { name, story, table } of [
  { name: "an activity strip", story: "tests-monitoring--gallery", table: "Posts per day, last 90 days" },
  { name: "a chart", story: "tests-catalogue--charts", table: "Synthetic requests and errors over two weeks" },
]) {
  test(`the table behind ${name} is read and takes no room: the page ends where its content does`, async ({ page }) => {
    await open(page, { story });
    await expect(page.getByRole("table", { name: table })).toHaveCount(1);
    const past = await page.evaluate(() => document.documentElement.scrollHeight - Math.max(innerHeight, document.querySelector("#storybook-root > *")!.getBoundingClientRect().bottom + scrollY));
    expect(past).toBeLessThan(2);
  });
}
