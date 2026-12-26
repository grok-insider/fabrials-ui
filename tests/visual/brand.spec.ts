import { expect, test, type Page } from "@playwright/test";
import { references } from "./references";

const story = "tests-brand--pieces";

async function open(page: Page, theme: "light" | "dark" = "light") {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`);
  await expect(page.getByTestId("hero").locator("canvas")).toHaveAttribute("data-painted", "");
  await page.evaluate(() => document.fonts.ready);
}

references("brand", story, { ready: '[data-testid="full"] canvas[data-painted]' });

test("the lines of a corner mark cross on the plate's outermost pixel, on the four corners and in both directions", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await open(page);
  for (const id of ["marks-border", "marks-flat", "marks-rtl"]) {
    const marks = page.getByTestId(id);
    const plate = (await marks.boundingBox())!;
    for (const corner of ["top-start", "top-end", "bottom-start", "bottom-end"]) {
      const mark = (await marks.locator(`[data-corner="${corner}"]`).boundingBox())!;
      const atLeft = corner.endsWith("start") !== (id === "marks-rtl");
      const [x, y] = [mark.x + mark.width / 2, mark.y + mark.height / 2];
      expect(x, `${id} ${corner}, across`).toBeCloseTo(atLeft ? plate.x + 0.5 : plate.x + plate.width - 0.5, 2);
      expect(y, `${id} ${corner}, down`).toBeCloseTo(corner.startsWith("top") ? plate.y + 0.5 : plate.y + plate.height - 0.5, 2);
    }
  }
});

test("a storm that rolls in ends in the same dots as one that was there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 960 });
  const dots = (id: string) =>
    page.getByTestId(id).locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      let sum = 0;
      for (let at = 0; at < data.length; at += 4) sum = (Math.imul(sum, 31) + data[at]! + at) | 0;
      return `${canvas.width} by ${canvas.height}: ${sum}`;
    });
  await open(page);
  const still = await dots("still");
  await expect.poll(() => dots("reveal")).toBe(still);
});

test("the guides are drawn from 768 px up, and nothing decorative is announced or takes the focus", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 960 });
  await open(page);
  const guides = page.locator(".fui-grid-guides");
  await expect(guides).toBeVisible();
  await page.setViewportSize({ width: 767, height: 960 });
  await expect(guides).toBeHidden();
  for (const piece of [".fui-grid-guides", ".fui-corner-mark", ".fui-dither-scene", ".fui-dither-band"]) {
    for (const hidden of await page.locator(piece).evaluateAll((all) => all.map((one) => one.getAttribute("aria-hidden")))) expect(hidden, piece).toBe("true");
  }
  // The page an embed holds is the only thing the keyboard stops at.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("IFRAME");
});

test("a lockup is a whole number of pixels high, as high as a small key with its tagline, and only the end of a name is ever cut", async ({ page }) => {
  await open(page);
  const lockups = page.getByTestId("lockups").locator(".fui-lockup");
  const heights = await lockups.evaluateAll((all) => all.map((one) => [one.getAttribute("data-size"), one.getBoundingClientRect().height]));
  const of = (size: string) => [...new Set(heights.filter(([one]) => one === size).map(([, height]) => height))];
  expect(of("sm")).toEqual([16, 30]);
  expect(of("md")).toEqual([18, 32]);
  expect(of("lg")).toEqual([20, 34]);
  for (const part of [".fui-lockup-product", ".fui-lockup-tagline"]) await expect(lockups.locator(part).first()).toHaveCSS("overflow-y", "visible");
});

test("a name with no room is cut on one line, and what it is cut to is inside its box", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 960 });
  await open(page);
  const box = page.getByTestId("lockup-narrow");
  const room = (await box.boundingBox())!;
  for (const part of [".fui-lockup-product", ".fui-lockup-tagline"]) {
    const line = box.locator(part);
    const [cut, lines] = await line.evaluate((node) => [node.scrollWidth > node.clientWidth, node.getClientRects().length]);
    expect(cut, part).toBe(true);
    expect(lines, part).toBe(1);
    const at = (await line.boundingBox())!;
    expect(at.x + at.width, part).toBeLessThanOrEqual(room.x + room.width + 0.1);
  }
});

test("a file's tile says its type, and a small one is its icon", async ({ page }) => {
  await open(page);
  const thumbs = page.getByTestId("thumbs");
  await thumbs.scrollIntoViewIfNeeded();
  await expect(thumbs.locator(".fui-file-thumb-ext")).toHaveText(["JPG", "PDF", "XLSX", "M4A", "GZ", "FILE", "PDF"]);
  for (const tile of await thumbs.locator(".fui-file-thumb-tile").all()) {
    const overflow = await tile.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [...node.children].some((child) => {
        const inner = child.getBoundingClientRect();
        return inner.top < box.top || inner.bottom > box.bottom || inner.left < box.left || inner.right > box.right;
      });
    });
    expect(overflow).toBe(false);
  }
});

test("an embed fills its box to the edge", async ({ page }) => {
  await open(page);
  const box = page.getByTestId("embed");
  const [outer, inner] = [(await box.boundingBox())!, (await box.locator("iframe").boundingBox())!];
  expect(inner).toEqual(outer);
});
