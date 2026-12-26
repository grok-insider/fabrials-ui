import { expect, test, type Page } from "@playwright/test";
import { references } from "./references";

const STACK = "Requests per day by provider";

async function open(page: Page, { width = 1440, story = "tests-charts--forms" } = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await expect(page.locator(".fui-chart-zero").first()).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
}

const plot = (page: Page, caption: string) => page.getByRole("application", { name: caption, exact: true });

/** Real presses of Tab: that a plot is a stop, and shows its ring, is part of what is asked. */
async function tabTo(page: Page, caption: string) {
  for (let press = 0; press < 60; press += 1) {
    await page.keyboard.press("Tab");
    if (await plot(page, caption).evaluate((node) => node === document.activeElement)) return;
  }
  throw new Error(`Tab never reached "${caption}"`);
}

/** Where the tip and the crosshair are, from the edges of the frame, and how far the words of the tip go past its plate. */
const places = (page: Page, caption: string) =>
  plot(page, caption).evaluate((frame) => {
    const from = (selector: string) => {
      const box = frame.querySelector(selector)!.getBoundingClientRect();
      const edge = frame.getBoundingClientRect();
      return { left: box.left - edge.left, right: edge.right - box.right, top: box.top - edge.top, width: box.width };
    };
    const plate = frame.querySelector(".fui-chart-tip")!;
    return { tip: from(".fui-chart-tip"), cross: from(".fui-chart-cursor"), spilt: plate.scrollWidth - plate.clientWidth };
  });

references("charts", "tests-charts--forms", { ready: ".fui-chart-plot text" });

test("the arrows read a plot point by point, and Escape lets it go", async ({ page }) => {
  await open(page);
  const frame = plot(page, STACK);
  const title = frame.locator(".fui-chart-tip-title");
  await tabTo(page, STACK);
  await expect(frame).toHaveCSS("outline-style", "solid");
  await expect(title).toHaveText("Monday 14 September");
  for (const [key, name] of [
    ["ArrowRight", "Tuesday 15 September"],
    ["ArrowLeft", "Monday 14 September"],
    ["ArrowLeft", "Monday 14 September"],
    ["End", "Sunday 27 September"],
    ["ArrowRight", "Sunday 27 September"],
    ["Home", "Monday 14 September"],
    // The browser's own: back a page, or to the next word.
    ["Control+ArrowRight", "Monday 14 September"],
  ] as const) {
    await page.keyboard.press(key);
    await expect(title, key).toHaveText(name);
  }
  // What the arrows come to is said, all of it each time.
  await expect(frame.locator('[aria-live="polite"][aria-atomic="true"]')).toContainText("Harbour420Lantern260Quartz90Total770");
  await page.keyboard.press("Escape");
  await expect(title).toHaveCount(0);
  await expect(frame).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(title).toHaveText("Sunday 27 September");
  await page.keyboard.press("Tab");
  await expect(title).toHaveCount(0);
});

test("the tip says what is there: a 0 is a value, a gap is not, and only parts of a whole are added up", async ({ page }) => {
  await open(page);
  const read = async (caption: string, presses: number) => {
    await plot(page, caption).focus();
    await page.keyboard.press("Home");
    for (let press = 0; press < presses; press += 1) await page.keyboard.press("ArrowRight");
    return (await plot(page, caption).locator(".fui-chart-tip").innerText()).split(/\s*\n\s*/);
  };
  expect(await read(STACK, 3)).toEqual(["Thursday 17 September", "Harbour", "560", "Lantern", "310", "Quartz", "0", "Total", "870"]);
  expect(await read(STACK, 6)).toEqual(["Sunday 20 September", "Harbour", "120", "Lantern", "60", "Total", "180"]);
  expect(await read("Requests per day by provider, as lines", 6)).toEqual(["Sunday 20 September", "Harbour", "120", "Lantern", "60"]);
  expect(await read("Requests per day", 10)).toEqual(["Thursday 24 September", "No value"]);
  expect(await read("Cost of a token", 1)).toEqual(["May", "Cost", "0.00023"]);
});

for (const width of [1440, 390])
  test(`at ${width} px the tip stands beside the crosshair, never leaves the plot by a side, and holds its words`, async ({ page }) => {
    await open(page, { width });
    for (const caption of [STACK, "Weekly cost of two plans, yours and everyone's", "الطلبات والأخطاء حسب اليوم", "Kosten je Tag nach Umgebung"]) {
      await plot(page, caption).focus();
      await page.keyboard.press("Home");
      const points = caption === STACK ? 14 : 6;
      for (let point = 0; point < points; point += 1) {
        const { tip, cross, spilt } = await places(page, caption);
        expect(Math.min(tip.left, tip.right), `${caption}, ${point}: inside`).toBeGreaterThanOrEqual(-0.5);
        expect(tip.top).toBe(0);
        expect(spilt, `${caption}, ${point}: held`).toBe(0);
        // To the right of it in the first half of the frame and to the left in the second, wherever it has the room.
        const beside = cross.left < cross.right ? tip.left - cross.left : tip.right - cross.right;
        if (Math.max(cross.left, cross.right) > tip.width + 24) expect(beside, `${caption}, ${point}: beside`).toBeGreaterThan(8);
        await page.keyboard.press("ArrowRight");
      }
    }
  });

test("the pointer reads the nearest point and lets go when it leaves; a finger leaves the tip to be read", async ({ browser, page }) => {
  await open(page);
  const frame = plot(page, "Requests used of the plan by month, in thousands");
  await frame.scrollIntoViewIfNeeded();
  const box = (await frame.boundingBox())!;
  await page.mouse.move(box.x + box.width - 4, box.y + 20);
  await expect(frame.locator(".fui-chart-tip-title")).toHaveText("Sep");
  // Over the numbers of the axis the nearest is the first.
  await page.mouse.move(box.x + 4, box.y + 20);
  await expect(frame.locator(".fui-chart-tip-title")).toHaveText("Apr");
  await page.mouse.move(box.x - 40, box.y + 20);
  await expect(frame.locator(".fui-chart-tip")).toHaveCount(0);
  // A click is no ring.
  await page.mouse.click(box.x + 80, box.y + 40);
  await expect(frame).toBeFocused();
  await expect(frame).toHaveCSS("outline-style", "none");

  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await open(phone, { width: 390 });
  const touched = plot(phone, STACK);
  await touched.scrollIntoViewIfNeeded();
  const area = (await touched.boundingBox())!;
  await phone.touchscreen.tap(area.x + area.width - 6, area.y + 90);
  await expect(touched.locator(".fui-chart-tip-title")).toHaveText("Sunday 27 September");
  await phone.touchscreen.tap(area.x + 40, area.y - 90);
  await expect(touched.locator(".fui-chart-tip")).toHaveCount(0);
  await context.close();
});

test("the plot is as wide as its frame, its numbers and names inside it, and a year is a few strokes", async ({ page }) => {
  await open(page);
  for (const width of [1440, 390, 800]) {
    await page.setViewportSize({ width, height: 900 });
    const wrong = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".fui-chart-frame:has(.fui-chart-zero)")].flatMap((frame) => {
          const edge = frame.getBoundingClientRect();
          const zero = frame.querySelector<SVGPathElement>(".fui-chart-zero")!;
          const end = zero.getPointAtLength(zero.getTotalLength()).matrixTransform(zero.getScreenCTM()!);
          const out = [...frame.querySelectorAll("text")].filter((text) => {
            const matrix = text.getScreenCTM()!;
            const first = text.getStartPositionOfChar(0).matrixTransform(matrix).x;
            const last = text.getEndPositionOfChar(text.getNumberOfChars() - 1).matrixTransform(matrix).x;
            return Math.min(first, last) < edge.left - 0.5 || Math.max(first, last) > edge.right + 0.5;
          });
          return Math.abs(end.x - edge.right) > 1 || out.length ? [`${frame.getAttribute("aria-label")}: ${out.map((text) => text.textContent)}`] : [];
        }),
      );
    await expect.poll(wrong, { message: `${width} px` }).toEqual([]);
  }
  const year = plot(page, "A year of requests, as lines");
  expect(await year.locator("svg *").count()).toBeLessThan(40);
  await year.focus();
  await page.keyboard.press("End");
  await expect(year.locator(".fui-chart-tip-title")).toHaveText("30 Sept");
});

test("with the reader's text at twice its size, on a phone, the words keep off the plot and the chart stays in its card", async ({ page }) => {
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%")));
  await open(page, { width: 390 });
  const wrong = await page.evaluate(() =>
    [...document.querySelectorAll(".fui-chart:has(.fui-chart-zero)")].flatMap((chart) => {
      const card = chart.parentElement!.getBoundingClientRect();
      const edge = chart.querySelector(".fui-chart-frame")!.getBoundingClientRect();
      const grid = chart.querySelector(".fui-chart-grid")!.getBoundingClientRect();
      const words = [...chart.querySelectorAll("text")].filter((text) => {
        const box = text.getBoundingClientRect();
        const under = text.getAttribute("text-anchor") === "middle";
        return under ? box.top < grid.bottom || box.bottom > edge.bottom + 1 : box.left < edge.left - 1 || box.right > grid.left;
      });
      const wide = [...chart.querySelectorAll(".fui-chart-frame, .fui-chart-legend-item")].filter((part) => part.getBoundingClientRect().right > card.right || part.scrollWidth > part.clientWidth);
      return [...words, ...wide].map((part) => `${chart.querySelector(".fui-chart-frame")!.getAttribute("aria-label")}: ${part.textContent}`);
    }),
  );
  expect(wrong).toEqual([]);
});

test("two rows of one name are two points, each with its whole name", async ({ page }) => {
  await open(page, { story: "tests-catalogue--charts" });
  const frame = plot(page, "Synthetic requests and errors over two weeks");
  await frame.focus();
  await page.keyboard.press("Home");
  await expect(frame.locator(".fui-chart-tip-title")).toHaveText("Mon 1 Jun");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(frame.locator(".fui-chart-tip-title")).toHaveText("Mon 8 Jun");
});
