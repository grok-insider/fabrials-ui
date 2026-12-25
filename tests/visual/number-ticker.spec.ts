// The number ticker: its pictures at rest, and the roll itself. The number in the page is the new one from the first frame, only
// the digits that changed turn, a change starts from wherever the columns are, and nothing moves under reduced motion.
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const STORY = "/iframe.html?id=tests-number-ticker--pieces&viewMode=story";
const ON_VIEW = "/iframe.html?id=tests-number-ticker--on-view&viewMode=story";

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

async function open(page: Page, { story = STORY, theme = "light" } = {}) {
  await page.goto(`${story}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

for (const theme of ["light", "dark"]) {
  for (const width of [390, 768, 1440]) {
    test(`number ticker ${theme} ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 960 });
      await open(page, { theme });
      await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^(?!.*dark).*$/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const result = await audit(page);
      expect(result.violations).toEqual([]);
      await expect(page).toHaveScreenshot(`number-ticker-${theme}-${width}.png`, { fullPage: true });
    });
  }
}

/**
 * What a person reads from left to right: each character by the place it is drawn in, and for a digit that turns the one its
 * column shows. `places` are those of the characters, so that what is drawn can be compared with the text under it.
 */
const drawn = (selector: string) => {
  const ticker = document.querySelector(`${selector} .fui-ticker`)!;
  const row = ticker.querySelector(".fui-ticker-row");
  const range = document.createRange();
  const characters = (over: boolean) => {
    const found: { x: number; character: string }[] = [];
    const walker = document.createTreeWalker(ticker, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      if (Boolean(row?.contains(node)) !== over) continue;
      const column = node.nextElementSibling?.matches(".fui-ticker-column") ? getComputedStyle(node.nextElementSibling).translate : undefined;
      for (let index = 0; index < node.data.length; index += 1) {
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const character = column === undefined ? node.data[index]! : String(Math.round(parseFloat(column.split(" ")[1] ?? "0") / -10));
        found.push({ x: range.getBoundingClientRect().left, character });
      }
    }
    return found.sort((one, other) => one.x - other.x);
  };
  const text = characters(false);
  const over = row && getComputedStyle(row).display !== "none" ? characters(true) : text;
  return { read: over.map(({ character }) => character).join(""), places: over.map(({ x }) => x), text: text.map(({ x }) => x), columns: ticker.querySelectorAll(".fui-ticker-column").length };
};
const seen = async (page: Page, selector: string) => (await page.evaluate(drawn, selector)).read;

/** What a copy of the number takes. */
const selected = (page: Page, selector: string) =>
  page.locator(`${selector} .fui-ticker`).evaluate((node) => {
    getSelection()!.selectAllChildren(node);
    const text = getSelection()!.toString();
    getSelection()!.removeAllRanges();
    return text;
  });

/** Holds the roll at a time of its own: a round trip to the runner can take longer than all of it on a busy machine. */
async function pauseRoll(page: Page, selector: string, button: string, milliseconds: number) {
  const ticker = page.locator(`${selector} .fui-ticker`);
  await ticker.evaluate((node, at) => {
    node.addEventListener("transitionrun", function hold(event) {
      if ((event as TransitionEvent).propertyName !== "translate") return;
      node.removeEventListener("transitionrun", hold);
      for (const animation of node.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = at;
      }
    });
  }, milliseconds);
  await page.locator(selector).getByRole("button", { name: button }).click();
  await expect.poll(() => ticker.evaluate((node) => node.getAnimations({ subtree: true }).some((animation) => animation.playState === "paused"))).toBe(true);
}

const resumeRoll = (page: Page, selector: string) =>
  page.locator(`${selector} .fui-ticker`).evaluate((node) => node.getAnimations({ subtree: true }).forEach((animation) => animation.play()));

test.describe("the roll", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  for (const [direction, live] of [["left to right", "#ticker-live"], ["right to left", "#ticker-live-rtl"]] as const) {
    test(`${direction}: the number is the new one from the first frame, the digits turn over it and leave it alone`, async ({ page }) => {
      await open(page);
      const ticker = page.locator(`${live} .fui-ticker`);
      expect(await seen(page, live)).toBe("48,210");
      const width = (await ticker.boundingBox())!.width;

      await pauseRoll(page, live, "Set 12,840", 50);
      await expect(ticker).toHaveText(/^12,840/);
      const half = await page.evaluate(drawn, live);
      expect(half.read, `the columns are on their way: ${half.read}`).toMatch(/^\d\d,\d\d0$/);
      expect(half.read).not.toBe("48,210");
      expect(half.read).not.toBe("12,840");
      // The last 0 did not change, so it has no column. What turns stands exactly where the text does.
      expect(half.columns).toBe(4);
      for (const [index, x] of half.places.entries()) expect(Math.abs(x - half.text[index]!)).toBeLessThan(0.1);
      expect((await ticker.boundingBox())!.width).toBeCloseTo(width, 1);

      await resumeRoll(page, live);
      await expect(ticker.locator(".fui-ticker-row")).toHaveCount(0);
      expect(await ticker.innerHTML()).toBe("12,840");
      expect(await seen(page, live)).toBe("12,840");
      expect((await ticker.boundingBox())!.width).toBeCloseTo(width, 1);
    });
  }

  test("only the digit that changed turns", async ({ page }) => {
    await open(page);
    await pauseRoll(page, "#ticker-live", "Set 48,910", 100);
    const half = await page.evaluate(drawn, "#ticker-live");
    expect(half.columns).toBe(1);
    expect(half.read).toMatch(/^48,\d10$/);
  });

  test("a change in the middle of a roll starts from where the digits are, and ends on the last value", async ({ page }) => {
    await open(page);
    await pauseRoll(page, "#ticker-live", "Set 12,840", 80);
    const before = await seen(page, "#ticker-live");
    expect(before).not.toBe("48,210");
    expect(before).not.toBe("12,840");
    await pauseRoll(page, "#ticker-live", "Set 48,210", 0);
    expect(await seen(page, "#ticker-live"), "nothing jumped").toBe(before);
    await resumeRoll(page, "#ticker-live");
    await expect(page.locator("#ticker-live .fui-ticker-row")).toHaveCount(0);
    expect(await seen(page, "#ticker-live")).toBe("48,210");
  });

  test("a change to a shorter number leaves the last value", async ({ page }) => {
    await open(page);
    await page.locator("#ticker-live").getByRole("button", { name: "Set 960" }).click();
    await expect(page.locator("#ticker-live .fui-ticker-row")).toHaveCount(0);
    expect(await seen(page, "#ticker-live")).toBe("960");
  });

  test("asked to count up, a number below the fold does it when it is seen, and is found in the page before", async ({ page }) => {
    await open(page, { story: ON_VIEW });
    const ticker = page.locator("#ticker-on-view .fui-ticker");
    expect(await seen(page, "#ticker-on-view")).toBe("00,000");
    await expect(ticker).toHaveText(/^48,210/);
    expect(await selected(page, "#ticker-on-view")).toBe("48,210");
    // On paper, where nothing turns, it is the number.
    await page.emulateMedia({ media: "print" });
    expect(await seen(page, "#ticker-on-view")).toBe("48,210");
    await page.emulateMedia({ media: "screen" });
    await page.evaluate(() => {
      const rolled: string[] = [];
      (window as unknown as { rolled: string[] }).rolled = rolled;
      document.addEventListener("transitionrun", (event) => rolled.push(event.propertyName));
    });
    await ticker.scrollIntoViewIfNeeded();
    await expect(ticker.locator(".fui-ticker-row")).toHaveCount(0);
    expect(await seen(page, "#ticker-on-view")).toBe("48,210");
    expect(await page.evaluate(() => (window as unknown as { rolled: string[] }).rolled.filter((property) => property === "translate"))).toHaveLength(4);
  });

  test("a number that is there at first paint is at rest: it does not count up to itself", async ({ page }) => {
    await page.addInitScript(() => {
      const rows: number[] = [];
      (window as unknown as { rows: number[] }).rows = rows;
      const look = () => {
        rows.push(document.querySelectorAll("#ticker-plain .fui-ticker-row").length);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await open(page);
    expect(await page.locator("#ticker-plain .fui-ticker").innerHTML()).toBe("12480");
    expect(await page.evaluate(() => Math.max(...(window as unknown as { rows: number[] }).rows))).toBe(0);
  });
});

test("under reduced motion the value is there at once, also the one that was asked to count up", async ({ page }) => {
  await open(page);
  await page.locator("#ticker-live").getByRole("button", { name: "Set 12,840" }).click();
  expect(await seen(page, "#ticker-live")).toBe("12,840");
  await expect(page.locator("#ticker-live .fui-ticker-row")).toHaveCount(0);
  await open(page, { story: ON_VIEW });
  expect(await seen(page, "#ticker-on-view")).toBe("48,210");
});

test("at rest it is a text like any other: read, selected and found", async ({ page }) => {
  await open(page);
  const ticker = page.locator("#ticker-affixes .fui-ticker");
  expect(await ticker.ariaSnapshot()).toBe("- text: $7 kg");
  expect(await selected(page, "#ticker-affixes")).toBe("$7 kg");
  const found = await page.evaluate(() => {
    const at = (window as unknown as { find(text: string): boolean }).find("1,284,050");
    return at && Boolean(getSelection()!.anchorNode?.parentElement?.closest("#ticker-large"));
  });
  expect(found).toBe(true);
});

test("on a right-to-left page a number keeps its order, its sign before it and its unit after", async ({ page }) => {
  await open(page);
  expect(await seen(page, "#ticker-rtl-affixes")).toBe("$7 kg");
  expect(await seen(page, "#ticker-rtl-negative")).toBe("-3");
  expect(await seen(page, "#ticker-rtl")).toBe("٤٨٬٢١٠");
});
