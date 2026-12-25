// Drawer in a real browser: a finger that pulls it and lets go, a list that scrolls first, the keys, a mouse that leaves it alone, and
// the room it leaves for the home indicator. Assertions read state and geometry, never pixels.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, id: string, width = 390, height = 844) => {
  await page.setViewportSize({ width, height });
  await page.goto(`/iframe.html?id=tests-overlays--${id}&viewMode=story&globals=theme:light`);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};
const box = (page: Page) =>
  page.locator(".fui-drawer").evaluate((node) => {
    const { left, right, top, bottom, height } = node.getBoundingClientRect();
    return { left, right, top, bottom, height };
  });
const veil = (page: Page) => page.locator(".fui-backdrop").evaluate((node) => Number(getComputedStyle(node).opacity));

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test.skip(({ browserName }) => browserName !== "chromium", "a finger that drags can only be sent through CDP");

  /** A finger that goes down at `from` and moves to `to` in eight steps. The answer lets go. */
  async function pull(page: Page, from: number, to: number) {
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, y?: number) => session.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x: 100, y }] } as never);
    await touch("touchStart", from);
    for (let step = 1; step <= 8; step += 1) await touch("touchMove", from + ((to - from) * step) / 8);
    return async () => {
      // Held still first, so the distance decides and not the speed.
      await page.waitForTimeout(150);
      await touch("touchEnd");
      await session.detach();
    };
  }

  test("the drawer goes with the finger and the veil with the drawer; let go near its place it settles, past half its height it leaves", async ({ page }) => {
    await open(page, "drawers");
    const rest = await box(page);
    expect(rest).toMatchObject({ left: 0, right: 390, bottom: 844 });
    let letGo = await pull(page, 560, 660);
    const held = await box(page);
    expect(held.top - rest.top).toBeGreaterThan(60);
    expect(await veil(page)).toBeCloseTo(1 - (held.top - rest.top) / rest.height, 1);
    await letGo();
    await expect.poll(async () => (await box(page)).top).toBe(rest.top);
    await expect.poll(() => veil(page)).toBe(1);

    letGo = await pull(page, 560, 780);
    await letGo();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Filter messages" })).toBeFocused();
  });

  test("pulled up it gives a little, and no page shows under it", async ({ page }) => {
    await open(page, "drawers");
    const rest = await box(page);
    const letGo = await pull(page, 640, 240);
    const held = await box(page);
    expect(held.top).toBeLessThan(rest.top);
    // Its surface goes on for 32 px under it.
    expect(rest.top - held.top).toBeLessThan(32);
    await letGo();
    await expect.poll(async () => (await box(page)).top).toBe(rest.top);
  });

  test("a list inside scrolls first: the drawer moves only when the list is at its top", async ({ page }) => {
    await open(page, "drawer-with-long-body");
    const rest = await box(page);
    const scrolled = () => page.locator(".fui-dialog-body").evaluate((node) => node.scrollTop);
    let letGo = await pull(page, 700, 420);
    await letGo();
    expect(await scrolled()).toBeGreaterThan(50);
    letGo = await pull(page, 300, 700);
    expect((await box(page)).top).toBe(rest.top);
    await letGo();
    await page.locator(".fui-dialog-body").evaluate((node) => (node.scrollTop = 0));
    letGo = await pull(page, 300, 460);
    expect((await box(page)).top).toBeGreaterThan(rest.top + 60);
    expect(await scrolled()).toBe(0);
    await letGo();
    await expect.poll(async () => (await box(page)).top).toBe(rest.top);
  });

  test("the handle is a mark, not a control, and the X, which is one, is 44 px", async ({ page }) => {
    await open(page, "drawers");
    await expect(page.locator(".fui-drawer-handle")).toBeVisible();
    expect(await page.locator(".fui-drawer-handle").evaluate((node) => [node.getAttribute("aria-hidden"), (node as HTMLElement).tabIndex])).toEqual(["true", -1]);
    const key = (await page.getByRole("button", { name: "Close" }).boundingBox())!;
    expect(Math.min(key.width, key.height)).toBeGreaterThanOrEqual(44);
  });

  test("its actions keep clear of the home indicator", async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 47, topMax: 47, bottom: 34, bottomMax: 34, left: 0, leftMax: 0, right: 0, rightMax: 0 } } as never);
    for (const story of ["drawers", "drawer-with-long-body"]) {
      await open(page, story);
      expect(await page.locator(".fui-dialog-footer").evaluate((node) => getComputedStyle(node).paddingBottom), story).toBe("34px");
    }
    // The page is still seen over the longest one, under the notch.
    expect((await box(page)).top).toBe(47 + 48);
  });
});

test("from the keyboard: Enter opens it with the focus on the drawer, Tab stays inside, Escape closes it and gives the focus back", async ({ page }) => {
  await open(page, "drawers", 1440, 900);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const trigger = page.getByRole("button", { name: "Filter messages" });
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Filter messages" });
  await expect(drawer).toBeFocused();
  await expect(drawer).toHaveAccessibleDescription("Only the ones that match stay in the list.");
  const stops: Array<string | null> = [];
  for (let press = 0; press < 7; press += 1) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(() => {
        const at = document.activeElement as HTMLInputElement;
        return at.closest(".fui-drawer") ? (at.ariaLabel ?? (at.closest("label") ?? at.labels?.[0] ?? at).textContent!.trim()) : null;
      }),
    );
  }
  expect(stops).toEqual(["Sender", "Only unread", "With attachments", "Clear", "Show messages", "Close", "Sender"]);
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("with a mouse: no handle, a drag selects the words, and a press on the veil closes it", async ({ page }) => {
  await open(page, "drawers", 1440, 900);
  await expect(page.locator(".fui-drawer-handle")).toBeHidden();
  const rest = await box(page);
  // 40rem in the middle of the edge.
  expect(rest).toMatchObject({ left: 400, right: 1040, bottom: 900 });
  const words = (await page.getByText("Only the ones that match").boundingBox())!;
  await page.mouse.move(words.x + 2, words.y + 4);
  await page.mouse.down();
  await page.mouse.move(words.x + 160, words.y + 60, { steps: 6 });
  expect((await box(page)).top).toBe(rest.top);
  expect(await page.evaluate(() => String(getSelection()))).toContain("Only the ones that match");
  await page.mouse.up();
  await page.mouse.click(200, 200);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a drawer whose content is longer than the window keeps its title and its actions, and only the list scrolls", async ({ page }) => {
  await open(page, "drawer-with-long-body", 1440, 700);
  expect((await box(page)).top).toBe(48);
  const edges = () => page.locator(".fui-drawer").evaluate((node) => [".fui-dialog-header", ".fui-dialog-footer"].map((part) => node.querySelector(part)!.getBoundingClientRect().top));
  const before = await edges();
  await page.locator(".fui-dialog-body").evaluate((node) => (node.scrollTop = node.scrollHeight));
  expect(await edges()).toEqual(before);
  await expect(page.getByRole("radio", { name: "Archive" })).toBeInViewport();
});

for (const theme of ["light", "dark"]) {
  for (const width of [390, 1440]) {
    test(`visual: a list in a drawer ${theme} ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/iframe.html?id=tests-overlays--drawer-with-long-body&viewMode=story&globals=theme:${theme}`);
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`drawer-list-${theme}-${width}.png`);
    });
  }
}
