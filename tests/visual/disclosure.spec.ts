// Disclosure, Accordion and Collapsible in a real browser: the row the first two share, and the one way the three open. The pictures
// are in foundation.spec.ts (controls-disclosures).
import { chromium, expect, test, webkit, type Page } from "@playwright/test";

const open = async (page: Page, width = 1440) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto("/iframe.html?id=tests-controls--disclosures&viewMode=story&globals=theme:light");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** The three pieces of the bench: what opens the closed one, and the element that grows. */
const PIECES = [
  ["Disclosure", "summary"],
  ["Accordion", "[data-slot='accordion-trigger']"],
  ["Collapsible", "[data-slot='collapsible-trigger']"],
] as const;

type Frame = { height: number; opacity: number; overflow: string };
/**
 * Opens or closes the first of a kind and returns what its panel did in every frame. The browser plays at a tenth of the speed, so a
 * busy machine still draws the frames in between.
 */
async function frames(page: Page, name: string, press: () => Promise<void>): Promise<{ moving: Frame[]; rest: Frame }> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
  await page.evaluate((name) => {
    const first = document.querySelector(`[data-testid="${name}"]`)!.querySelector("details, .fui-accordion-item, .fui-collapsible")!;
    const read = () => {
      const panel = first.querySelector(".fui-collapsible-panel");
      if (first.tagName !== "DETAILS" && !panel) return { height: 0, opacity: 0, overflow: "none" };
      const style = panel ? getComputedStyle(panel) : getComputedStyle(first, "::details-content");
      const height = panel ? panel.getBoundingClientRect().height : first.getBoundingClientRect().height - first.querySelector("summary")!.getBoundingClientRect().height;
      return { height, opacity: Number(style.opacity), overflow: style.overflowY };
    };
    const seen: unknown[] = [];
    let on = true;
    const tick = () => {
      seen.push(read());
      if (on) requestAnimationFrame(tick);
    };
    tick();
    Object.assign(window, { stopFrames: () => ((on = false), { seen, rest: read() }) });
  }, name);
  await press();
  await page.waitForTimeout(100);
  await page.waitForFunction(() => !document.getAnimations().some((animation) => animation instanceof CSSTransition && animation.playState === "running"), null, { timeout: 8000 });
  await page.waitForTimeout(100);
  const { seen, rest } = await page.evaluate(() => (window as unknown as { stopFrames: () => { seen: Frame[]; rest: Frame } }).stopFrames());
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
  await cdp.detach();
  return { moving: seen, rest };
}
const partial = (seen: Frame[], full: number) => seen.filter(({ height }) => height > 1 && height < full - 1);

for (const [name, trigger] of PIECES) {
  test(`${name}: a pointer opens and closes it in height and opacity, with no jump at either end`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page);
    // The accordion keeps both of its items in one list: the first of each piece is the closed one.
    const first = page.getByTestId(name).locator(trigger).first();
    const opening = await frames(page, name, () => first.click());
    const full = opening.rest.height;
    expect(full).toBeGreaterThan(30);
    expect(opening.rest).toEqual({ height: full, opacity: 1, overflow: "visible" });
    const grows = partial(opening.moving, full);
    expect(grows.length).toBeGreaterThan(3);
    for (const frame of grows) expect(frame.overflow).toBe("hidden");
    // It grows all the way to the height it keeps: the last frame of the movement is next to it, and none is taller.
    const heights = opening.moving.map(({ height }) => height);
    expect(heights).toEqual([...heights].sort((one, other) => one - other));
    expect(full - grows.at(-1)!.height).toBeLessThan(full * 0.1);

    const closing = await frames(page, name, () => first.click());
    const shrinks = partial(closing.moving, full);
    expect(shrinks.length).toBeGreaterThan(3);
    for (const frame of shrinks) expect(frame.overflow).toBe("hidden");
    // Padding, edges and margins of the host go with the rest: nothing is left standing when the panel leaves.
    expect(shrinks.at(-1)!.height).toBeLessThan(full * 0.1);
    expect(closing.rest.height).toBe(0);
  });

  test(`${name}: Enter and Space open and close it at once`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page);
    const first = page.getByTestId(name).locator(trigger).first();
    await first.focus();
    for (const key of ["Enter", "Space"]) {
      const { moving, rest } = await frames(page, name, () => page.keyboard.press(key));
      const full = Math.max(...moving.map(({ height }) => height));
      expect(partial(moving, full), key).toEqual([]);
      expect(rest.height, key).toBe(key === "Enter" ? full : 0);
    }
    // A press of the pointer after a key moves again.
    const again = await frames(page, name, () => first.click());
    expect(partial(again.moving, again.rest.height).length).toBeGreaterThan(3);
  });
}

test("a disclosure and an accordion share their row: 44 px, the words where the column starts and the chevron where it ends", async ({ page }) => {
  await open(page);
  for (const side of ["ltr", "rtl"]) {
    const rows = await page.evaluate((side) => {
      const found: Record<string, number[]> = {};
      for (const name of ["Disclosure", "Accordion"]) {
        const column = [...document.querySelectorAll(`[data-testid="${name}"]`)].find((node) => getComputedStyle(node).direction === side)!;
        const edge = column.getBoundingClientRect();
        for (const row of column.querySelectorAll("summary, [data-slot='accordion-trigger']")) {
          const range = document.createRange();
          range.selectNodeContents(row.querySelector(".fui-disclosure-label") ?? row.firstChild!);
          const words = range.getBoundingClientRect();
          const chevron = row.querySelector("svg")!.getBoundingClientRect();
          const start = side === "ltr" ? words.left - edge.left : edge.right - words.right;
          const end = side === "ltr" ? edge.right - chevron.right : chevron.left - edge.left;
          (found[name] ??= []).push(row.getBoundingClientRect().height, Math.round(start), Math.round(end));
        }
      }
      return found;
    }, side);
    expect(rows, side).toEqual({ Disclosure: [44, 0, 0, 44, 0, 0], Accordion: [44, 0, 0, 44, 0, 0] });
  }
});

test("a closed disclosure keeps its field out of the Tab order and its text in it", async ({ page }) => {
  await open(page);
  const tool = page.locator("details", { hasText: "Remind me about" });
  const title = tool.locator("summary");
  const field = tool.getByLabel("Remind me about");
  await field.fill("Call the bank");
  await title.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.locator("summary", { hasText: "Labels" })).toBeFocused();
  await title.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Call the bank");
});

for (const engine of [chromium, webkit])
  test(`a disclosure opens at once for a field that is not valid, and the field has the focus, ${engine.name()}`, async ({ baseURL }) => {
    const browser = await engine.launch();
    const page = await browser.newPage({ baseURL, reducedMotion: "no-preference" });
    await open(page);
    const form = page.locator("form", { hasText: "Keyword" });
    await form.getByRole("button", { name: "Save" }).click();
    await expect(form.getByLabel("Keyword")).toBeFocused();
    // Without a frame in between: the browser points its message at the field in the same moment.
    expect(await form.locator("details").evaluate((node) => getComputedStyle(node, "::details-content").opacity)).toBe("1");
    await browser.close();
  });

test("a quiet line has a target of 44 px that takes no room", async ({ page }) => {
  await open(page);
  const line = page.locator("summary[data-size='sm']").first();
  await line.scrollIntoViewIfNeeded();
  const { x, y, height } = (await line.boundingBox())!;
  expect(height).toBe(24);
  const details = line.locator("xpath=..");
  await page.mouse.click(x + 20, y - (44 - height) / 2 + 2);
  await expect(details).toHaveAttribute("open", "");
  await page.mouse.click(x + 20, y + height + (44 - height) / 2 - 2);
  await expect(details).not.toHaveAttribute("open", "");
});
