// The carousel in a real browser: which keys move a slide and from where, both axes and both writing directions, the two
// keys' names, place and ends, and the controls in a slide that keep their arrows.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";

const STORY = "tests-carousel--pieces";

async function open(page: Page) {
  await page.goto(`/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Embla names the slides once it has measured them.
  await expect(page.getByRole("region", { name: "Reports" }).getByRole("group", { name: "1 of 5" })).toBeVisible();
}

/** The slide in view: the one whose box covers the centre of the viewport. */
const current = (carousel: Locator) =>
  carousel.evaluate((root) => {
    const viewport = root.querySelector(".fui-carousel-viewport")!.getBoundingClientRect();
    const x = viewport.left + viewport.width / 2;
    const y = viewport.top + viewport.height / 2;
    return [...root.querySelectorAll('[data-slot="carousel-item"]')].findIndex((slide) => {
      const rect = slide.getBoundingClientRect();
      return rect.left <= x && x < rect.right && rect.top <= y && y < rect.bottom;
    });
  });

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error("no box");
  return { ...rect, right: rect.x + rect.width, bottom: rect.y + rect.height, cx: rect.x + rect.width / 2, cy: rect.y + rect.height / 2 };
};

references("carousel", STORY, { ready: '[role="group"][aria-label="1 of 5"]' });

test("the region is a named tab stop with its ring around it; its arrows, Home and End move a slide", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const carousel = page.getByRole("region", { name: "Reports" });
  await expect(carousel).toHaveAttribute("aria-roledescription", "carousel");
  await page.keyboard.press("Tab");
  await expect(carousel).toBeFocused();
  await expect(carousel).toHaveCSS("outline", /^2px solid/);
  await expect(carousel).toHaveCSS("outline-offset", "2px");

  expect(await current(carousel)).toBe(0);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => current(carousel)).toBe(1);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => current(carousel)).toBe(2);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => current(carousel)).toBe(1);
  // Up and Down are the page's in a row; a modifier is the browser's.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Alt+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  expect(await current(carousel)).toBe(1);
  await page.keyboard.press("End");
  await expect.poll(() => current(carousel)).toBe(4);
  await page.keyboard.press("ArrowRight");
  expect(await current(carousel)).toBe(4);
  await page.keyboard.press("Home");
  await expect.poll(() => current(carousel)).toBe(0);
});

test("the two keys have names, are off at the ends without losing focus, and take the arrows too", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const carousel = page.getByRole("region", { name: "Reports" });
  const previous = carousel.getByRole("button", { name: "Previous slide" });
  const next = carousel.getByRole("button", { name: "Next slide" });
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  // Every slide says its place.
  for (const place of [1, 2, 3, 4, 5]) await expect(carousel.getByRole("group", { name: `${place} of 5` })).toHaveCount(1);
  await expect(carousel.getByRole("group", { name: "1 of 5" })).toHaveAttribute("aria-roledescription", "slide");

  await next.click();
  await expect.poll(() => current(carousel)).toBe(1);
  await expect(previous).toBeEnabled();
  await expect(next).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => current(carousel)).toBe(2);
  await page.keyboard.press("End");
  await expect.poll(() => current(carousel)).toBe(4);
  // At the end the key is off but keeps focus, so the next arrow is still heard.
  await expect(next).toBeDisabled();
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await current(carousel)).toBe(4);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => current(carousel)).toBe(3);
  await expect(next).toBeEnabled();

  // The keys stand beside the slides and inside the region, so a frame that clips does not cut them.
  const viewport = await box(carousel.locator(".fui-carousel-viewport"));
  const region = await box(carousel);
  const keys = { previous: await box(previous), next: await box(next) };
  expect(keys.previous.x).toBe(region.x);
  expect(viewport.x - keys.previous.right).toBe(8);
  expect(keys.next.x - viewport.right).toBe(8);
  expect(keys.next.right).toBe(region.right);
  expect(keys.previous.cy).toBe(viewport.cy);
  expect(await previous.locator("svg").evaluate((node) => getComputedStyle(node).transform)).toBe("none");
});

test("arrows typed in a field inside a slide move the caret, not the slide", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const carousel = page.getByRole("region", { name: "Onboarding" });
  const field = carousel.getByRole("textbox", { name: "Name the workspace" });
  const caret = () => field.evaluate((node: HTMLInputElement) => node.selectionStart);
  await field.focus();
  await field.evaluate((node: HTMLInputElement) => node.setSelectionRange(node.value.length, node.value.length));
  expect(await caret()).toBe(7);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  expect(await caret()).toBe(5);
  await page.keyboard.press("ArrowRight");
  expect(await caret()).toBe(6);
  await page.keyboard.press("Home");
  expect(await caret()).toBe(0);
  await page.keyboard.press("End");
  expect(await caret()).toBe(7);
  await page.keyboard.type("s");
  await expect(field).toHaveValue("Harbours");
  await page.waitForTimeout(200);
  expect(await current(carousel)).toBe(0);
  await expect(field).toBeFocused();
  // From the region itself the same key moves the slide.
  await carousel.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => current(carousel)).toBe(1);
});

test("a key that a control in a slide has answered, or the page, is not the carousel's", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const carousel = page.getByRole("region", { name: "Onboarding" });
  await carousel.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => current(carousel)).toBe(1);
  await carousel.getByRole("button", { name: "Every day" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(carousel.getByRole("button", { name: "Every week" })).toBeFocused();
  expect(await current(carousel)).toBe(1);
  await carousel.focus();
  await carousel.evaluate((node) => node.addEventListener("keydown", (event) => event.preventDefault(), { once: true }));
  await page.keyboard.press("ArrowRight");
  expect(await current(carousel)).toBe(1);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => current(carousel)).toBe(2);
});

test("two at a time: the slides are half as wide, a key moves both, and the host's own line has a row under them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const carousel = page.getByRole("region", { name: "Exports" });
  const slides = carousel.getByRole("group");
  const [region, viewport, first, second, line] = await Promise.all([carousel, carousel.locator(".fui-carousel-viewport"), slides.nth(0).locator("div"), slides.nth(1).locator("div"), carousel.locator("p")].map(box));
  expect(first!.x).toBe(viewport!.x);
  expect(second!.right).toBe(viewport!.right);
  expect(second!.x - first!.right).toBe(16);
  expect(line!.y).toBeGreaterThanOrEqual(viewport!.bottom);
  expect([line!.x, line!.right]).toEqual([region!.x, region!.right]);
  await carousel.getByRole("button", { name: "Next slide" }).click();
  await expect.poll(async () => (await box(slides.nth(2).locator("div"))).x).toBe(viewport!.x);
  await expect(carousel.getByRole("button", { name: "Next slide" })).toBeDisabled();
});

test("a column answers Up and Down, and leaves Left and Right alone", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const carousel = page.getByRole("region", { name: "Release notes" });
  await expect(carousel).toHaveAttribute("data-orientation", "vertical");
  await carousel.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(150);
  expect(await current(carousel)).toBe(0);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => current(carousel)).toBe(1);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => current(carousel)).toBe(2);
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => current(carousel)).toBe(1);
  await page.keyboard.press("End");
  await expect.poll(() => current(carousel)).toBe(3);
  await page.keyboard.press("Home");
  await expect.poll(() => current(carousel)).toBe(0);
  // Its keys stand above and below the slides, in the middle, and point up and down.
  const viewport = await box(carousel.locator(".fui-carousel-viewport"));
  const previous = carousel.getByRole("button", { name: "Previous slide" });
  const next = carousel.getByRole("button", { name: "Next slide" });
  expect(viewport.y - (await box(previous)).bottom).toBe(8);
  expect((await box(next)).y - viewport.bottom).toBe(8);
  for (const key of [previous, next]) {
    expect((await box(key)).cx).toBe(viewport.cx);
    await expect(key.locator("svg")).toHaveCSS("rotate", "90deg");
  }
});

test("right to left: the first slide is at the right, Left goes on and Right goes back, the keys change sides and turn", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const carousel = page.getByRole("region", { name: "التقارير" });
  const previous = carousel.getByRole("button", { name: "الشريحة السابقة" });
  const next = carousel.getByRole("button", { name: "الشريحة التالية" });
  await expect(carousel.getByRole("group", { name: "1 من 4" })).toHaveCount(1);
  await expect(previous).toBeDisabled();
  const viewport = await box(carousel.locator(".fui-carousel-viewport"));
  expect((await box(previous)).x).toBeGreaterThanOrEqual(viewport.right);
  expect((await box(next)).right).toBeLessThanOrEqual(viewport.x);
  for (const key of [previous, next]) {
    expect(await key.locator("svg").evaluate((node) => getComputedStyle(node).transform)).toBe("matrix(-1, 0, 0, 1, 0, 0)");
  }
  // The second slide waits to the left of the first.
  const slides = carousel.locator('[data-slot="carousel-item"]');
  expect((await box(slides.nth(1))).x).toBeLessThan((await box(slides.nth(0))).x);

  await carousel.focus();
  expect(await current(carousel)).toBe(0);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(150);
  expect(await current(carousel)).toBe(0);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => current(carousel)).toBe(1);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => current(carousel)).toBe(2);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => current(carousel)).toBe(1);
  await next.click();
  await expect.poll(() => current(carousel)).toBe(2);
  await page.keyboard.press("End");
  await expect.poll(() => current(carousel)).toBe(3);
  await expect(next).toBeDisabled();
  await page.keyboard.press("Home");
  await expect.poll(() => current(carousel)).toBe(0);
});

test("what a key does is there at once; for a pointer the slide travels, unless the reader asked for less motion", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page);
  const carousel = page.getByRole("region", { name: "Reports" });
  const next = carousel.getByRole("button", { name: "Next slide" });
  /** How far the slide of this place is from where slides stand, three frames after `act`. */
  const left = async (place: number, act: () => Promise<void>) => {
    await act();
    return carousel.evaluate(
      (root, index) =>
        new Promise<number>((done) => {
          let frames = 3;
          const tick = () => {
            if (frames-- > 0) return void requestAnimationFrame(tick);
            const slide = root.querySelectorAll('[data-slot="carousel-item"] > div')[index]!;
            done(Math.round(slide.getBoundingClientRect().left - root.querySelector(".fui-carousel-viewport")!.getBoundingClientRect().left));
          };
          tick();
        }),
      place - 1,
    );
  };
  await carousel.focus();
  expect(await left(2, () => page.keyboard.press("ArrowRight"))).toBe(0);
  await next.focus();
  expect(await left(3, () => page.keyboard.press("Enter"))).toBe(0);
  expect(await left(5, () => page.keyboard.press("End"))).toBe(0);
  expect(await left(1, () => page.keyboard.press("Home"))).toBe(0);

  expect(await left(2, () => next.click())).toBeGreaterThan(20);
  await expect.poll(() => left(2, async () => {})).toBe(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await left(3, () => next.click())).toBe(0);
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("the two keys are 44 px and a tap moves a slide", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const carousel = page.getByRole("region", { name: "Reports" });
    for (const name of ["Previous slide", "Next slide"]) {
      const key = await box(carousel.getByRole("button", { name }));
      expect(key.width, name).toBeGreaterThanOrEqual(44);
      expect(key.height, name).toBeGreaterThanOrEqual(44);
    }
    await carousel.getByRole("button", { name: "Next slide" }).tap();
    await expect.poll(() => current(carousel)).toBe(1);
  });
});
