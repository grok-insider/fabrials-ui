// Tool calls and follow-ups in a real browser: the viewport that zooms and pans a drawing, a tool call's row, one that asks,
// and the follow-up chips. Assertions read state, focus and geometry; the six references are of the bench.
import { expect, test, type Page } from "@playwright/test";
import { references } from "./references";

const STORY = "/iframe.html?id=tests-tool-calls--pieces&viewMode=story";
const NOW = "2026-11-10T09:00:00Z";

async function open(page: Page, theme = "light") {
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(`${STORY}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

references("tool-calls", "tests-tool-calls--pieces", { ready: "#storybook-root h1", now: NOW });

const frame = (page: Page, id: string) => page.getByTestId(id);

async function openBase(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
}

// ------------------------------------------------------------------- zoom and pan

const zoomRegion = (page: Page) => page.getByRole("region", { name: "Room plan, zoomable" });
const level = (page: Page) => page.getByTestId("zoom-interactive").locator(".fui-zoom-pan-level");

async function scrollTop(page: Page) {
  await page.evaluate(() => window.scrollTo(0, 0));
}

test("Ctrl with the wheel zooms around the pointer, which stays under it", async ({ page }) => {
  await openBase(page);
  const region = zoomRegion(page);
  await region.scrollIntoViewIfNeeded();
  await expect(level(page)).toHaveText("100%");
  const marker = page.getByTestId("zoom-marker");
  const box = (await marker.boundingBox())!;
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(point.x, point.y);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect(level(page)).toHaveText("125%");
  const after = (await marker.boundingBox())!;
  expect(Math.abs(after.x + after.width / 2 - point.x)).toBeLessThan(2);
  expect(Math.abs(after.y + after.height / 2 - point.y)).toBeLessThan(2);
});

test("a plain wheel scrolls the page and never zooms in ctrl mode", async ({ page }) => {
  await openBase(page);
  const region = zoomRegion(page);
  await expect(region).toBeVisible();
  await scrollTop(page);
  await expect(level(page)).toHaveText("100%");
  // Over the page's own text a plain turn scrolls the page, and the viewport is where it was. (Over the viewport itself the
  // wheel is contained by the box, which is what keeps a page from scrolling under a drawing that is being panned.)
  const prose = page.locator("#storybook-root p").first();
  const box = (await prose.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 240);
  await page.waitForTimeout(150);
  await expect(level(page)).toHaveText("100%");
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await page.locator(".fui-zoom-pan[data-zoomed]").count()).toBe(0);
});

test("the keys zoom, fit and pan while the region has focus", async ({ page }) => {
  await openBase(page);
  const region = zoomRegion(page);
  await region.focus();
  await expect(region).toBeFocused();
  await page.keyboard.press("+");
  await expect(level(page)).toHaveText("125%");
  await page.keyboard.press("+");
  await expect(level(page)).toHaveText("156%");
  await page.keyboard.press("-");
  await expect(level(page)).toHaveText("125%");
  await page.keyboard.press("0");
  await expect(level(page)).toHaveText("100%");
  expect(await region.evaluate((node) => node.scrollLeft)).toBe(0);
  // Zoomed, an arrow moves the view; the page stays where it is.
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  const before = await region.evaluate((node) => node.scrollLeft);
  await page.keyboard.press("ArrowRight");
  expect(await region.evaluate((node) => node.scrollLeft)).toBeGreaterThan(before);
  await page.keyboard.press("Home");
  await expect(level(page)).toHaveText("100%");
  expect(await region.evaluate((node) => node.scrollLeft)).toBe(0);
});

test("dragging pans once there is more to see, and a click without movement still reaches the drawing's own control", async ({ page }) => {
  await openBase(page);
  const region = zoomRegion(page);
  await page.getByTestId("inside-button").click();
  await expect(page.getByTestId("inside-clicks")).toHaveText("1");
  await region.focus();
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  const box = (await region.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const start = await region.evaluate((node) => node.scrollLeft);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 140, box.y + box.height / 2 - 40, { steps: 6 });
  await page.mouse.up();
  expect(await region.evaluate((node) => node.scrollLeft)).toBeGreaterThan(start);
  // The release of a drag does not count as a click on what was under the pointer.
  await expect(page.getByTestId("inside-clicks")).toHaveText("1");
});

test("a non-interactive box takes no key, no role and no wheel", async ({ page }) => {
  await openBase(page);
  const plain = frame(page, "zoom-static");
  await expect(plain.getByRole("region")).toHaveCount(0);
  expect(await plain.locator("[tabindex]").count()).toBe(0);
  expect(await plain.locator(".fui-zoom-pan-controls").count()).toBe(0);
  await scrollTop(page);
  const box = (await plain.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await page.locator(".fui-zoom-pan[data-zoomed]").count()).toBe(0);
});

// ------------------------------------------------------------------- tool calls

test("a tool call opens by itself when it failed or was not allowed, and its row works from the keyboard", async ({ page }) => {
  await openBase(page);
  const opened = { pending: false, running: false, done: false, error: true, denied: true };
  for (const [state, open] of Object.entries(opened))
    await expect(frame(page, `tool-${state}`).getByRole("button"), state).toHaveAttribute("aria-expanded", String(open));
  const done = frame(page, "tool-done").getByRole("button", { name: "Ran search_docs in 1.2s. Show details", exact: true });
  await done.focus();
  await page.keyboard.press("Enter");
  await expect(frame(page, "tool-done").getByRole("button", { name: "Ran search_docs in 1.2s. Hide details", exact: true })).toBeFocused();
  await expect(frame(page, "tool-done").getByRole("group", { name: "Input" })).toContainText("refund policy");
  await expect(frame(page, "tool-done").getByRole("group", { name: "Output" })).toContainText("returns.md");
  await page.keyboard.press("Enter");
  await expect(done).toHaveAttribute("aria-expanded", "false");
  // Escape is not a key of the row: it belongs to what is around it.
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(frame(page, "tool-done").getByRole("button")).toHaveAttribute("aria-expanded", "true");
});

/** What the page's live regions come to say from now on. */
async function listen(page: Page) {
  await page.evaluate(() => {
    const heard: string[] = [];
    const regions = () => [...document.querySelectorAll("[aria-live]:not([aria-live=off]), [role=status], [role=alert]")];
    const last = new Map(regions().map((region) => [region, region.textContent!.trim()]));
    Object.assign(window, { heard });
    new MutationObserver(() => {
      for (const region of regions()) {
        const text = region.textContent!.trim();
        if (text && last.get(region) !== text) heard.push(text);
        last.set(region, text);
      }
    }).observe(document.body, { characterData: true, childList: true, subtree: true });
  });
  return () => page.evaluate(() => (window as unknown as { heard: string[] }).heard);
}

test("an answer to a call that asks is given by keyboard, and the focus goes on to the row it answered", async ({ page }) => {
  await openBase(page);
  const heard = await listen(page);
  const asks = frame(page, "asks");
  await expect(asks.getByRole("button", { name: "Allow run_command to run? Hide details", exact: true })).toHaveAttribute("aria-expanded", "true");
  await expect(asks.getByRole("group", { name: "Input" })).toHaveText("bun run migrate --table invoices --batch 4018");
  // The row's key first, then the answers in their order, each of them outside it.
  await asks.getByRole("button", { name: /Allow run_command/ }).focus();
  for (const name of ["Allow once", "Always allow", "Don't allow"]) {
    await page.keyboard.press("Tab");
    await expect(asks.getByRole("button", { name, exact: true })).toBeFocused();
  }
  await asks.getByRole("button", { name: "Always allow" }).focus();
  await page.keyboard.press("Enter");
  await expect(asks).toHaveAttribute("data-state", "running");
  await expect(asks.getByRole("button")).toHaveCount(1);
  const row = asks.getByRole("button", { name: "Running run_command. Show details", exact: true });
  await expect(row).toBeFocused();
  expect(await row.evaluate((node) => node.matches(":focus-visible"))).toBe(true);
  // The focus says the row: nothing says it a second time.
  expect(await heard()).toEqual([]);
});

test("answered with the mouse, the row has the focus and shows no ring; with nothing to open it is the row itself", async ({ page }) => {
  await openBase(page);
  const asks = frame(page, "asks");
  await asks.getByRole("button", { name: "Don't allow" }).click();
  const row = asks.getByRole("button", { name: "run_command was not allowed. Hide details", exact: true });
  await expect(row).toBeFocused();
  expect(await row.evaluate((node) => node.matches(":focus-visible"))).toBe(false);
  const bare = frame(page, "asks-bare");
  await bare.getByRole("button", { name: "Allow once" }).click();
  await expect(bare).toBeFocused();
  await expect(bare).toHaveText("Running run_command");
});

test("closed, a call that asks still has its answers", async ({ page }) => {
  await openBase(page);
  const closed = frame(page, "asks-closed");
  await expect(closed.getByRole("group", { name: "Input" })).toHaveCount(0);
  await expect(closed.getByRole("button", { name: "Allow once" })).toBeVisible();
});

test("at the width of a phone a name of 60 characters and a long command are read whole, and no flag is cut in two", async ({ page }) => {
  await openBase(page);
  const long = frame(page, "asks-long");
  const layout = await long.evaluate((node) => {
    const well = node.querySelector(".fui-tool-call-code")!;
    const box = (element: Element) => element.getBoundingClientRect();
    return {
      wider: [node, well, node.querySelector(".fui-activity-label")!].map((element) => element.scrollWidth - element.clientWidth),
      chevron: box(node).right - box(node.querySelector(".fui-activity-chevron")!).right,
      flags: [...node.querySelectorAll(".fui-tool-call-word")].map((word) => [word.textContent, Math.round(box(word).height / Number.parseFloat(getComputedStyle(word).lineHeight))]),
    };
  });
  expect(layout).toEqual({ wider: [0, 0, 0], chevron: 8, flags: [["--host=replica-2.example.com", 1], ["--dbname=billing", 1], ["--command='ALTER", 1]] });
});

test("the JSON of a call has the inks of code", async ({ page }) => {
  for (const theme of ["dark", "light"]) {
    await open(page, theme);
    const inks = await frame(page, "tool-error")
      .locator('.fui-tool-call-code [class^="fui-token-"]')
      .evaluateAll((tokens) => [...new Set(tokens.map((token) => getComputedStyle(token).color))]);
    expect(inks.length, theme).toBeGreaterThan(2);
  }
});

test("right to left, the sign and the answers start at the right and the command still reads from the left", async ({ page }) => {
  await openBase(page);
  const layout = await frame(page, "asks-rtl").evaluate((node) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const right = (element: Element) => box(node).right - box(element).right;
    const [once, always] = node.querySelectorAll(".fui-activity-actions > button");
    const well = node.querySelector(".fui-tool-call-code")!;
    const line = document.createRange();
    line.selectNodeContents(well.querySelector(".fui-code-line")!);
    return {
      sign: right(node.querySelector(".fui-activity-icon")!),
      well: right(well),
      once: right(once!),
      next: box(always!).right < box(once!).left,
      command: Math.round(line.getBoundingClientRect().left - box(well).left),
    };
  });
  expect(layout).toEqual({ sign: 0, well: 24, once: 24, next: true, command: 16 });
});

// ------------------------------------------------------------------- follow-ups

test("the chips are one tab stop, the arrows move between them and Enter chooses once", async ({ page }) => {
  await openBase(page);
  const group = page.getByRole("group", { name: "Follow-ups" }).first();
  const chips = group.getByRole("button");
  const log = page.getByTestId("chip-log").first();
  await expect(log).toHaveText("Chosen: none");
  await chips.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(chips.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(chips.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(chips.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(log).toHaveText("Chosen: visual");
  await page.keyboard.press("Enter");
  await expect(log).toHaveText("Chosen: visual, visual");
  // One tab stop: Tab leaves the group from wherever the arrows left it.
  await page.keyboard.press("Tab");
  expect(await group.evaluate((node) => node.contains(document.activeElement))).toBe(false);
});

test("a disabled group blocks every chip", async ({ page }) => {
  await openBase(page);
  const groups = page.getByRole("group", { name: "Follow-ups" });
  const disabled = groups.nth(1);
  const chip = disabled.getByRole("button").first();
  await expect(chip).toBeDisabled();
  await chip.click({ force: true });
  await expect(page.getByTestId("chip-log").nth(1)).toHaveText("Chosen: none");
});

// --------------------------------------------------------------- forced colors

test("in forced colours each state has its sign, and what a call carries has an edge", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openBase(page);
  const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  for (const id of ["tool-pending", "asks", "tool-running", "tool-done", "tool-error", "tool-denied"]) {
    const sign = await frame(page, id)
      .locator(".fui-activity-icon > *")
      .evaluate((node) => (node.tagName === "svg" ? getComputedStyle(node).color : getComputedStyle(node).backgroundColor));
    expect(sign, id).not.toBe(canvas);
    expect(sign, id).not.toBe("rgba(0, 0, 0, 0)");
  }
  const code = frame(page, "asks").locator(".fui-tool-call-code");
  expect(await code.evaluate((node) => getComputedStyle(node).outlineStyle)).toBe("solid");
  await code.scrollIntoViewIfNeeded();
  // Its answers are buttons with an edge, as every other one.
  for (const answer of await frame(page, "asks").locator(".fui-activity-actions > button").all())
    expect(await answer.evaluate((node) => getComputedStyle(node).borderTopStyle)).toBe("solid");
});

test("with reduced motion neither the chips nor the arrivals animate", async ({ page }) => {
  await openBase(page);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  const names = await page.locator(".fui-suggestion-chip").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).animationName));
  expect(names.length).toBeGreaterThan(0);
  expect(new Set(names)).toEqual(new Set(["none"]));
  // A chip that arrives later is a rise in the rules; under reduced motion it is already there.
  expect(await page.locator(".fui-suggestion-chip.fui-rise").count()).toBe(0);
});
