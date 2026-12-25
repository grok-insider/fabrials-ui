// The spreadsheet in a real browser: one tab stop, the arrows, the corners, merged cells, copying, tabs and files.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { painted } from "./pixels";

const open = async (page: Page, story = "sheets") => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`/iframe.html?id=tests-documents--${story}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** The sheet that holds a grid, its bar and its tabs. */
const sheetOf = (page: Page, grid: Locator) => page.locator(".fui-spreadsheet").filter({ has: grid });
const box = async (node: Locator) => {
  const { x, y, width, height } = (await node.boundingBox())!;
  return { left: x, right: x + width, top: y, bottom: y + height };
};

test("the grid: arrows move the active cell, the bar follows, Ctrl+End reaches the last cell of a merged block", async ({ page }) => {
  await open(page);
  const grid = page.getByRole("grid", { name: "Usage export, Usage" });
  const address = page.locator(".fui-spreadsheet-address").first();
  await grid.focus();
  await expect(address).toHaveText("A1");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(address).toHaveText("B3");
  await expect(page.locator(".fui-spreadsheet-contents").first()).toHaveText("8,819");
  const active = await grid.getAttribute("aria-activedescendant");
  await expect(page.locator(`[id="${active}"]`)).toHaveText("8,819");
  await page.keyboard.press("ControlOrMeta+End");
  await expect(address).toHaveText("D243");
  await expect(page.locator(".fui-spreadsheet-contents").first()).toHaveText("Totals come from the source file.");
  await expect(grid).toHaveAttribute("aria-activedescendant", /r242c3$/);
  const merged = page.locator(`[id="${await grid.getAttribute("aria-activedescendant")}"]`);
  await expect(merged).toBeVisible();
  await expect(merged).toHaveAttribute("aria-colspan", "3");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(address).toHaveText("B243");
  await expect(page.locator(".fui-spreadsheet-formula").first()).toHaveText("=SUM(B2:B241)");
  await page.keyboard.press("ControlOrMeta+Home");
  await expect(address).toHaveText("A1");
  expect(await grid.evaluate((element) => element.scrollTop)).toBe(0);
  // An arrow with a modifier is the browser's.
  for (const modifier of ["Alt", "Control", "Meta"]) await page.keyboard.press(`${modifier}+ArrowRight`);
  await expect(address).toHaveText("A1");
  const rows = await grid.locator("[role=row]").count();
  expect(rows).toBeLessThan(60);
});

test("a click chooses a cell; Ctrl+C copies its text", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const grid = page.getByRole("grid", { name: "Usage export, Usage" });
  await grid.getByRole("gridcell", { name: "€264.57" }).click();
  await expect(page.locator(".fui-spreadsheet-address").first()).toHaveText("C3");
  await page.keyboard.press("ControlOrMeta+c");
  await expect(page.getByText("C3 copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("€264.57");
  await expect(page.getByText("C3 copied")).toHaveCount(0);
});

test("the address ends over the row numbers, what the cell holds, the cells and the tabs start on one line, and a number is on the line of its row", async ({ page }) => {
  await open(page);
  const words = (selector: string) =>
    page.locator(".fui-spreadsheet").first().locator(selector).first().evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const { left, right, top, bottom } = range.getBoundingClientRect();
      return { left, right, middle: (top + bottom) / 2 };
    });
  const [address, contents, number, cell, tab] = await Promise.all([".fui-spreadsheet-address", ".fui-spreadsheet-contents", ".fui-spreadsheet-rowheader", '.fui-spreadsheet-cell[data-kind="text"]', ".fui-tab"].map(words));
  expect(address!.right).toBeCloseTo(number!.right, 0);
  for (const other of [contents, tab]) expect(other!.left).toBeCloseTo(cell!.left, 0);
  expect(number!.middle).toBeCloseTo(cell!.middle, 1);
});

test("Firefox draws the lines between the rows wherever the page stands", async ({ playwright, baseURL }) => {
  const firefox = await playwright.firefox.launch();
  const page = await firefox.newPage({ baseURL });
  await open(page);
  const grid = page.getByRole("grid", { name: "Usage export, Usage" });
  await sheetOf(page, grid).evaluate((node) => (node.style.marginBlockStart = "0.35px"));
  // Down the space before the numbers of a column, over four rows.
  const { left, top } = await box(grid.getByRole("gridcell", { name: "8,819" }));
  const points = Array.from({ length: 4 * 28 }, (_, down) => ({ x: left + 2, y: Math.ceil(top) + down }));
  const lines: number[] = [];
  for (const part of [0.5, 0.6, 0.7, 0.8, 0.9]) {
    await page.evaluate((y) => scrollTo(0, y), part);
    const colours = await painted(page, points);
    lines.push(colours.filter((colour) => colour !== colours[14]).length);
  }
  await firefox.close();
  expect(lines).toEqual([4, 4, 4, 4, 4]);
});

test("merged cells: drawn on both sides of a frozen edge, still there when their first row has gone, and one to click", async ({ page }) => {
  await open(page);
  const grid = page.getByRole("grid", { name: "Plan, Rounds" });
  const address = sheetOf(page, grid).locator(".fui-spreadsheet-address");
  // The title crosses the frozen column: its second half is a drawing that no reader is told about.
  await expect(grid.getByText("Rounds of the week")).toHaveCount(2);
  await expect(grid.getByRole("gridcell", { name: "Rounds of the week, by house and by day" })).toHaveCount(1);
  const harbour = grid.getByRole("gridcell", { name: "Harbour" });
  await expect(harbour).toHaveAttribute("aria-rowspan", "6");
  // Five rows further down the row it starts in is not drawn, and its last one is on show: there the pointer finds it.
  await grid.evaluate((node) => (node.scrollTop = 5 * 28));
  await expect(grid.locator('[role=row][aria-rowindex="4"]')).toHaveCount(0);
  const last = await box(harbour);
  await page.mouse.click(last.left + 20, last.bottom - 10);
  await expect(address).toHaveText("A3");
  await expect(harbour).toHaveAttribute("aria-selected", "true");
  expect(await grid.evaluate((node) => node.scrollTop)).toBe(5 * 28);
  // Out of a block, the arrows go on from its edge; a hidden column is passed over.
  await page.keyboard.press("ArrowDown");
  await expect(address).toHaveText("A9");
  await page.keyboard.press("ArrowRight");
  await expect(address).toHaveText("B9");
  await page.keyboard.press("ArrowRight");
  await expect(address).toHaveText("D9");
  await page.keyboard.press("ArrowLeft");
  await expect(address).toHaveText("B9");
});

test("right to left, the sheet starts at the right and the left arrow goes on a column", async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 390, height: 1000 });
  const grid = page.getByRole("grid", { name: /^تصدير/ });
  const address = sheetOf(page, grid).locator(".fui-spreadsheet-address");
  await grid.focus();
  const [frame, number] = [await box(grid), await box(grid.getByRole("rowheader").first())];
  expect(Math.abs(frame.right - number.right)).toBeLessThanOrEqual(20);
  for (const column of ["B", "C", "D", "E", "F"]) {
    await page.keyboard.press("ArrowLeft");
    await expect(address).toHaveText(`${column}1`);
    const cell = await box(grid.locator("[aria-selected=true]"));
    expect(cell.left).toBeGreaterThanOrEqual(frame.left);
    expect(cell.right).toBeLessThanOrEqual(frame.right);
  }
  await page.keyboard.press("ArrowRight");
  await expect(address).toHaveText("E1");
});

test("a frozen column stays while a third of the window is left, and gives way in a narrower one", async ({ page }) => {
  await open(page);
  const grid = page.getByRole("grid", { name: "Usage export, Usage" });
  const name = grid.getByRole("gridcell", { name: "Harbour lab 1", exact: true });
  for (const [width, stays] of [[390, true], [280, false]] as const) {
    await page.setViewportSize({ width, height: 1000 });
    await grid.evaluate((node) => (node.scrollLeft = 0));
    const before = await box(name);
    await grid.evaluate((node) => (node.scrollLeft = 100));
    await expect.poll(async () => (await box(name)).left).toBe(before.left - (stays ? 0 : 100));
  }
});

test("Tab brings the active cell back into view", async ({ page }) => {
  await open(page);
  const grid = page.getByRole("grid", { name: "Usage export, Usage" });
  await grid.focus();
  await page.keyboard.press("PageDown");
  await page.keyboard.press("Tab");
  await grid.evaluate((node) => (node.scrollTop = 4000));
  await expect(grid).not.toHaveAttribute("aria-activedescendant");
  await page.keyboard.press("Shift+Tab");
  await expect(grid).toBeFocused();
  await expect(grid.locator("[aria-selected=true]")).toBeInViewport();
});

test("130,000 rows: the sheet is drawn, and Ctrl+End is at its last row", async ({ page }) => {
  await open(page, "long");
  const grid = page.getByRole("grid", { name: "Event log, Log" });
  await expect(grid).toHaveAttribute("aria-rowcount", "130002");
  await grid.focus();
  await page.keyboard.press("ControlOrMeta+End");
  await expect(page.locator(".fui-spreadsheet-address")).toHaveText("C130001");
  await expect(grid.getByRole("gridcell", { name: "130000", exact: true })).toBeInViewport();
  expect(await grid.getByRole("row").count()).toBeLessThan(30);
});

test("sheet tabs: a click or the arrows change the sheet; an empty sheet says so", async ({ page }) => {
  await open(page);
  const tabs = page.getByRole("tablist", { name: "Sheets" });
  await tabs.getByRole("tab", { name: "Notes" }).click();
  await expect(page.getByRole("grid", { name: "Usage export, Notes" })).toBeVisible();
  await expect(tabs.getByRole("tab", { name: "Notes" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Empty" })).toBeFocused();
  await expect(page.getByText("This sheet is empty.")).toBeVisible();
});

test("the tab of the sheet on show is in view from the start, however many there are before it", async ({ page }) => {
  await open(page);
  const plan = sheetOf(page, page.getByRole("grid", { name: "Plan, Rounds" }));
  const strip = plan.locator(".fui-tabs-strip");
  expect(await strip.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(100);
  await expect.poll(async () => (await box(strip)).right - (await box(plan.getByRole("tab", { name: "Rounds" }))).right).toBeGreaterThanOrEqual(0);
});

test("the sheet grows with the reader's text, so that no number or word is cut", async ({ page }) => {
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%")));
  await open(page);
  const cut = await page.locator(".fui-spreadsheet :is([role=rowheader], [role=columnheader], [role=gridcell])").evaluateAll((parts) =>
    parts.filter((part) => part.scrollWidth > part.clientWidth || part.scrollHeight > part.clientHeight).map((part) => part.textContent),
  );
  expect(cut).toEqual([]);
  const grid = page.getByRole("grid", { name: "Usage export, Usage" });
  await grid.focus();
  await page.keyboard.press("ControlOrMeta+End");
  await expect(grid.locator("[aria-selected=true]")).toBeInViewport({ ratio: 1 });
});

test("files: an .xlsx opens in the browser; an old .xls is refused with the reason", async ({ page }) => {
  await open(page);
  const input = page.getByLabel("Choose a spreadsheet");
  await input.setInputFiles("tests/fixtures/workbook.xlsx");
  const grid = page.getByRole("grid", { name: "workbook.xlsx, Usage" });
  await expect(grid).toBeVisible();
  await expect(grid.getByRole("gridcell", { name: "41,250" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Notes" }).last()).toBeVisible();
  await input.setInputFiles({ name: "old.xls", mimeType: "application/vnd.ms-excel", buffer: Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]) });
  await expect(page.getByRole("alert")).toContainText("old .xls");
});
