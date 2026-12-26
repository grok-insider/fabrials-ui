// The frame that zooms a drawing: what it shows at rest, and what it leaves to the page. The gestures are in gestures.spec.ts.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { painted, tokenColour } from "./pixels";
import { references } from "./references";

const STORY = "tests-zoom-and-pan--pieces";

references("zoom-pan", STORY, { ready: '[data-testid="wide"] [data-slot="zoom-pan-level"]' });

async function open(page: Page) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/iframe.html?id=${STORY}&viewMode=story`);
  await expect(page.getByTestId("wide")).toBeVisible();
}

const level = (zoom: Locator) => zoom.locator('[data-slot="zoom-pan-level"]');

/** How far the drawing goes past the frame on each side; not above zero when all of it is inside. */
const outside = (zoom: Locator) =>
  zoom.evaluate((node) => {
    const frame = node.querySelector('[data-slot="zoom-pan-viewport"]')!.getBoundingClientRect();
    const plan = node.querySelector("svg[role=img]")!.getBoundingClientRect();
    return Math.max(frame.left - plan.left, plan.right - frame.right, frame.top - plan.top, plan.bottom - frame.bottom);
  });

test("a still one shows all of its drawing and draws nothing outside its frame", async ({ page }) => {
  await open(page);
  for (const id of ["still-wide", "still-fluid", "still-short"]) {
    const still = page.getByTestId(id);
    expect(await outside(still), id).toBeLessThanOrEqual(1);
    expect(await still.locator('[data-slot="zoom-pan-viewport"]').evaluate((node) => getComputedStyle(node).overflowX), id).toBe("clip");
    await expect(still.locator("[tabindex]")).toHaveCount(0);
  }
  // A drawing with a width of its own keeps its shape, and the frame is as tall as it became.
  const frame = (await page.getByTestId("still-wide").boundingBox())!;
  expect(Math.abs(frame.height / frame.width - 361 / 960)).toBeLessThan(0.01);
  // Given a height, it fits that too, in the middle.
  const short = page.getByTestId("still-short");
  const [box, plan] = [(await short.boundingBox())!, (await short.locator("svg").boundingBox())!];
  expect(plan.height).toBeLessThanOrEqual(97);
  expect(Math.abs(plan.x + plan.width / 2 - (box.x + box.width / 2))).toBeLessThan(1.5);
});

test("the interactive one opens with all of the drawing in view, and that is its smallest scale", async ({ page }) => {
  await open(page);
  const wide = page.getByTestId("wide");
  expect(await outside(wide)).toBeLessThanOrEqual(1);
  const share = (await wide.locator("svg").first().boundingBox())!.width / 960;
  await expect(level(wide)).toHaveText(`${Math.round(share * 100)}%`);
  await expect(wide.getByRole("button", { name: "Zoom out" })).toHaveAttribute("aria-disabled", "true");
  // A drawing that shrinks with the page is at its own size, and one that was given a scale opens at it.
  await expect(level(page.getByTestId("fluid"))).toHaveText("100%");
  await expect(level(page.getByTestId("opened"))).toHaveText("100%");
  expect(await outside(page.getByTestId("opened"))).toBeGreaterThan(100);
  await page.getByTestId("opened").getByRole("button", { name: "Fit" }).click();
  expect(await outside(page.getByTestId("opened"))).toBeLessThanOrEqual(1);
});

test("the focus of the frame is seen over what it holds, fitted and zoomed", async ({ page }) => {
  await open(page);
  const view = page.getByTestId("wide").getByRole("region");
  await view.focus();
  const ring = await tokenColour(page, "--fui-focus");
  for (const key of ["0", "+"]) {
    await page.keyboard.press(key);
    const { x, y, width, height } = (await view.boundingBox())!;
    const edges = [
      { x: x + 1, y: y + height / 2 },
      { x: x + width - 1, y: y + height / 2 },
      { x: x + width / 2, y: y + 1 },
    ];
    expect(await painted(page, edges), key).toEqual([ring, ring, ring]);
  }
});

test("zoomed, the frame keeps its height and the keys stay where they were; fitted, it follows the window", async ({ page }) => {
  await open(page);
  const wide = page.getByTestId("wide");
  const key = wide.getByRole("button", { name: "Zoom in" });
  const before = (await key.boundingBox())!;
  for (let press = 0; press < 5; press += 1) await key.click();
  await expect(level(wide)).not.toHaveText(/^4\d%$/);
  expect(await key.boundingBox()).toEqual(before);
  await wide.getByRole("button", { name: "Fit" }).click();
  await page.setViewportSize({ width: 390, height: 720 });
  await expect.poll(() => outside(wide)).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(async () => Math.round((await wide.locator("svg").first().boundingBox())!.width)).toBe(Math.round(((await wide.boundingBox())!).width));
});

test("zoomed, the view stays where it was when the frame or the drawing changes size", async ({ page }) => {
  await open(page);
  const wide = page.getByTestId("wide");
  const view = wide.getByRole("region");
  await view.focus();
  for (let press = 0; press < 6; press += 1) await page.keyboard.press("+");
  await page.keyboard.press("PageDown");
  const place = () => view.evaluate((node) => [node.scrollLeft, node.scrollTop]);
  const [before, shown] = [await place(), (await view.boundingBox())!];
  await wide.evaluate((node) => (node.style.inlineSize = "340px"));
  await expect.poll(async () => (await view.boundingBox())!.height).toBeLessThan(shown.height);
  expect(await place()).toEqual(before);
  await wide.locator("svg[role=img]").evaluate((node) => node.setAttribute("height", "500"));
  await expect.poll(async () => (await view.boundingBox())!.height).toBeGreaterThan(shown.height);
  expect(await place()).toEqual(before);
});

test("a drawing that arrives later is fitted too", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Bring the plan" }).click();
  await expect.poll(() => outside(page.getByTestId("late"))).toBeLessThanOrEqual(1);
});

test("at rest the wheel over it is the page's; with more to see it stays in the frame", async ({ page }) => {
  await open(page);
  const wide = page.getByTestId("wide");
  await wide.scrollIntoViewIfNeeded();
  const box = (await wide.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 30);
  const top = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top);
  await page.evaluate((to) => scrollTo(0, to), top);
  for (let press = 0; press < 4; press += 1) await wide.getByRole("button", { name: "Zoom in" }).click();
  await page.mouse.move(box.x + box.width / 2, box.y + 30);
  await page.mouse.wheel(0, 2_000);
  await page.mouse.wheel(0, 2_000);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(top);
});
