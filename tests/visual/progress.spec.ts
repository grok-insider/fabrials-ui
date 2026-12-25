// Progress in a real browser: the light moves only while the work goes on and motion is welcome, and runs the other way in right to
// left; the first value grows from nothing and never goes back; a large ring keeps its value at its centre, the label wraps before
// the value moves, and a bar takes no focus. Assertions read state and geometry, never pixels.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, id = "tests-feedback--progress-bars") => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

const computed = (page: Page, name: string, part: string, properties: string[], pseudo?: string) =>
  page
    .getByRole("progressbar", { name, exact: true })
    .locator(part)
    .first()
    .evaluate((node, [props, of]) => {
      const style = getComputedStyle(node, of);
      return props.map((property) => style.getPropertyValue(property));
    }, [properties, pseudo] as const);

test("work of unknown length: a still dashed line under reduced motion, a band of light without it, the other way in right to left", async ({ page }) => {
  await open(page);
  const line = (name: string, properties: string[]) => computed(page, name, ".fui-progress-indicator", properties, "::before");
  const [animation, image] = await line("Counting messages", ["animation-name", "background-image"]);
  expect(animation).toBe("none");
  expect(image).toMatch(/^repeating-linear-gradient/);
  expect(await computed(page, "Ring, unknown", ".fui-progress-ring-light", ["display"])).toEqual(["none"]);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await line("Counting messages", ["animation-name"])).toEqual(["fui-progress-sweep"]);
  expect(await computed(page, "Ring, unknown", ".fui-progress-ring-light", ["display", "animation-name"])).toEqual(["block", "fui-turn"]);
  // One set of keyframes serves both ways: a moment into the crossing the band stands before the track's start, whichever side that is.
  const offset = (name: string) =>
    page.getByRole("progressbar", { name, exact: true }).locator(".fui-progress-indicator").first().evaluate((node) => {
      const [band] = node.getAnimations({ subtree: true });
      band!.pause();
      band!.currentTime = 1;
      return parseFloat(getComputedStyle(node, "::before").translate);
    });
  expect(await offset("Counting messages")).toBeCloseTo(-100, 0);
  expect(await offset("عدّ الرسائل")).toBeCloseTo(100, 0);
  // A tone that says an outcome paints the band in its own colour, and work that failed is over: its line holds still.
  expect(await line("Retrying", ["background-image"])).not.toEqual(await line("Counting messages", ["background-image"]));
  expect(await line("South workspace", ["animation-name"])).toEqual(["none"]);
});

test("the first value grows from the start of the track and never goes back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto("/iframe.html?id=components-progress--total-arrives&viewMode=story&globals=theme:light");
  const bar = page.getByRole("progressbar", { name: "Importing" });
  await expect(bar).toHaveAttribute("data-working", "true");
  const seen = await page.evaluate(async () => {
    const fill = document.querySelector(".fui-progress-indicator")!;
    const widths: number[] = [];
    [...document.querySelectorAll("button")].find((button) => button.textContent === "Count")!.click();
    for (const start = performance.now(); performance.now() - start < 500; ) {
      await new Promise(requestAnimationFrame);
      widths.push(fill.getBoundingClientRect().width);
    }
    return { widths, track: fill.parentElement!.getBoundingClientRect().width };
  });
  await expect(bar).not.toHaveAttribute("data-working");
  expect(seen.widths[0]).toBeLessThan(seen.track * 0.2);
  expect(seen.widths.at(-1)).toBeCloseTo(seen.track * 0.62, 0);
  for (const [index, width] of seen.widths.entries()) if (index) expect(width).toBeGreaterThanOrEqual(seen.widths[index - 1]! - 0.01);
});

test("a value between two steps fills part of a segment, and the segments answer together", async ({ page }) => {
  await open(page);
  const segments = page.getByRole("progressbar", { name: "Half a step", exact: true }).locator(".fui-progress-segment");
  await expect(segments).toHaveCount(5);
  const widths = await segments.evaluateAll((nodes) =>
    nodes.map((node) => Math.round((parseFloat(getComputedStyle(node, "::before").width) / node.getBoundingClientRect().width) * 100)),
  );
  expect(widths).toEqual([100, 100, 50, 0, 0]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const delays = await segments.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node, "::before").transitionDelay));
  expect(new Set(delays)).toEqual(new Set(["0s"]));
});

test("a step forward fills the next segment, from the keyboard", async ({ page }) => {
  await open(page, "components-progress--overview");
  const wizard = page.getByRole("progressbar", { name: "Step 2 of 4" });
  await expect(wizard).toHaveAttribute("aria-valuenow", "2");
  await page.getByRole("button", { name: "Next" }).focus();
  await page.keyboard.press("Enter");
  const next = page.getByRole("progressbar", { name: "Step 3 of 4" });
  await expect(next).toHaveAttribute("aria-valuenow", "3");
  expect(await next.locator(".fui-progress-segment").evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).style.getPropertyValue("--fill")))).toEqual(["1", "1", "1", "0"]);
  await expect(next).toHaveAccessibleDescription("Billing");
});

test("a large ring keeps its value at its centre, and the words beside a ring clear it", async ({ page }) => {
  await open(page);
  const ring = page.getByRole("progressbar", { name: "Large ring", exact: true });
  const circle = (await ring.locator(".fui-progress-ring").boundingBox())!;
  const value = (await ring.locator(".fui-progress-value").boundingBox())!;
  expect(Math.abs(value.x + value.width / 2 - (circle.x + circle.width / 2))).toBeLessThan(1);
  expect(Math.abs(value.y + value.height / 2 - (circle.y + circle.height / 2))).toBeLessThan(1.5);
  expect(circle.width).toBe(48);
  const profile = page.getByRole("progressbar", { name: "Profile", exact: true });
  const disc = (await profile.locator(".fui-progress-ring").boundingBox())!;
  for (const part of [".fui-progress-label", ".fui-progress-hint"]) {
    const box = (await profile.locator(part).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(disc.x + disc.width);
  }
});

test("in a phone pane the label wraps before the value leaves its row", async ({ page }) => {
  await open(page);
  const bar = page.getByRole("progressbar", { name: /^A label long enough/ });
  const label = (await bar.locator(".fui-progress-label").boundingBox())!;
  const value = (await bar.locator(".fui-progress-value").boundingBox())!;
  expect(label.height).toBeGreaterThan(value.height * 1.5);
  expect(Math.abs(label.y - value.y)).toBeLessThan(2);
  expect(value.x).toBeGreaterThan(label.x + label.width - 1);
});

test("a bar takes no focus: Tab passes over every progressbar", async ({ page }) => {
  await open(page);
  const bars = await page.getByRole("progressbar").count();
  expect(bars).toBeGreaterThan(20);
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("role"))).not.toBe("progressbar");
  }
  expect(await page.getByRole("progressbar").evaluateAll((nodes) => nodes.filter((node) => node.matches(":focus-visible, [tabindex]")).length)).toBe(0);
});
