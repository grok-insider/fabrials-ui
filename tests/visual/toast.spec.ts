// The notices of `toast` in a real browser: where they stand, how long they stay, what changes in place, the keys, a finger that pushes
// one away, and a dialog under them. Assertions read state and geometry, never pixels.
import { expect, test, type Locator, type Page } from "@playwright/test";

const open = async (page: Page, id: string, width = 1440) => {
  await page.setViewportSize({ width, height: 700 });
  await page.goto(`/iframe.html?id=tests-toast--${id}&viewMode=story&globals=theme:light`);
  await expect(page.locator(".catalogue-toast-stage")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const notice = (page: Page, words: string) => page.locator(".fui-toast:not([data-ending-style])", { hasText: words });
const box = (locator: Locator) =>
  locator.evaluate((node) => {
    const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
    return { left, right, top, bottom, width, height, middle: (top + bottom) / 2 };
  });

test("each plate is as wide as its words, 8 px from the next, the newest nearest the edge, and its glyph, title and keys share one line", async ({ page }) => {
  for (const [width, gutter] of [[1440, 24], [390, 16]] as const) {
    await open(page, "notices", width);
    const [error, undo, done] = await Promise.all(["Could not save", "Proxy key revoked", "Reset used"].map((words) => box(notice(page, words))));
    expect(error.bottom).toBe(700 - gutter);
    expect([error.top - undo.bottom, undo.top - done.bottom]).toEqual([8, 8]);
    expect(done.width).toBeLessThan(undo.width);
    expect(undo.width).toBeLessThan(error.width);
    expect([undo.height, done.height], "a key does not make a plate taller").toEqual([44, 44]);
    for (const plate of [error, undo, done]) {
      if (width === 1440) expect(plate.right).toBe(1440 - gutter);
      else expect(Math.abs(plate.left + plate.right - width)).toBeLessThanOrEqual(1);
    }
    for (const [words, plate] of [["Could not save", error], ["Proxy key revoked", undo], ["Reset used", done]] as const) {
      for (const part of [".fui-toast-glyph > svg", ".fui-toast-title > span", ".fui-toast-content button"]) {
        for (const piece of await notice(page, words).locator(part).all()) expect((await box(piece)).middle - plate.top, `${words} ${part}`).toBeCloseTo(22, 0);
      }
    }
  }
});

test("keys that do not fit beside the title go under it, where the words start, and never take its room", async ({ page }) => {
  for (const [width, text] of [[1440, 100], [390, 100], [390, 200]] as const) {
    await open(page, "behaviour", width);
    await page.addStyleTag({ content: `:root { font-size: ${text}% }` });
    await press(page, "Archive");
    const said = notice(page, "Conversation archived");
    const [plate, title, words, keys] = await Promise.all([said, said.locator(".fui-toast-title"), said.locator(".fui-toast-title > span"), said.locator(".fui-toast-keys")].map(box));
    if (width === 1440) expect(keys.middle).toBe(title.middle);
    else {
      expect(keys.left, `${text}%`).toBe(title.left);
      expect(keys.top).toBeGreaterThanOrEqual(title.bottom);
    }
    expect(words.height, "the title is on one line, or on two when the text is twice as large").toBeLessThanOrEqual((text / 100) ** 2 * 20);
    expect(keys.right).toBeLessThanOrEqual(plate.right);
  }
});

test("in forced colors the key that closes a notice shows its edge, and the second line keeps clear of it", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "notices");
  const said = notice(page, "Could not save");
  const [key, words] = await Promise.all([box(said.locator(".fui-toast-close")), box(said.locator(".fui-toast-description"))]);
  expect(words.right).toBeGreaterThan(key.left);
  expect(words.top).toBeGreaterThanOrEqual(key.bottom);
});

test("in a right-to-left page they stand at the other side, with the key at the end of the line", async ({ page }) => {
  await open(page, "notices-rtl");
  const plate = await box(notice(page, "Reset used"));
  expect(plate.left).toBe(24);
  expect((await box(notice(page, "Reset used").getByRole("button"))).left - plate.left).toBeLessThan(8);
});

test("a notice goes after 6 s, not while the pointer or the focus is on it nor while the page is put away; an error stays until it is closed", async ({ page }) => {
  await page.clock.install();
  await open(page, "behaviour");
  await press(page, "Fail");
  await press(page, "Save");
  await page.clock.runFor(5000);
  await expect(notice(page, "Account saved")).toBeVisible();
  await notice(page, "Account saved").hover();
  await page.clock.runFor(20_000);
  await expect(notice(page, "Account saved")).toBeVisible();
  await page.mouse.move(400, 300);
  await page.clock.runFor(500);
  await expect(notice(page, "Account saved")).toBeVisible();

  const putAway = (state: "hidden" | "visible") =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  await putAway("hidden");
  await press(page, "Delete");
  await press(page, "Copy");
  await page.clock.runFor(20_000);
  await expect(notice(page, "Account saved")).toBeVisible();
  await expect(notice(page, "Copied 1 times")).toBeVisible();
  await putAway("visible");
  await page.clock.runFor(5900);
  await expect(notice(page, "Copied 1 times")).toBeVisible();
  await page.clock.runFor(1000);
  await expect(notice(page, "Account saved")).toHaveCount(0);
  await expect(notice(page, "Copied 1 times")).toHaveCount(0);

  await expect(notice(page, "Message deleted"), "one with something to do stays").toBeVisible();
  await expect(notice(page, "Could not save the key")).toBeVisible();
  await notice(page, "Could not save the key").getByRole("button", { name: "Close" }).click();
  await page.clock.runFor(500);
  await expect(notice(page, "Could not save the key")).toHaveCount(0);
});

test("the same id changes the notice in place and only the words that changed fade in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "behaviour");
  await press(page, "Copy");
  const copied = notice(page, "Copied");
  await expect(copied).toHaveText(/Copied 1 times/);
  await expect(copied.locator(".fui-toast-swapped"), "it arrives whole").toHaveCount(0);
  await copied.evaluate((node) => ((node as HTMLElement).dataset.same = "yes"));
  await press(page, "Copy");
  await expect(copied).toHaveText(/Copied 2 times/);
  await expect(copied).toHaveCount(1);
  await expect(copied).toHaveAttribute("data-same", "yes");
  await expect(copied.locator(".fui-toast-swapped")).toHaveText(["Copied 2 times"]);
});

test("work says that it runs and then how it ended, in the same notice; a failure stays and can be closed", async ({ page }) => {
  await open(page, "behaviour");
  await press(page, "Revoke");
  await expect(notice(page, "Revoking key").locator(".fui-spinner")).toBeVisible();
  await expect(notice(page, "Revoking key").getByRole("button")).toHaveCount(0);
  await press(page, "It worked");
  await expect(notice(page, "Key relay-02 revoked")).toHaveAttribute("data-type", "success");
  await expect(page.locator(".fui-toast")).toHaveCount(1);
  await press(page, "Revoke");
  await press(page, "It failed");
  await expect(notice(page, "Could not revoke the key").getByRole("button", { name: "Close" })).toBeVisible();
  await expect(notice(page, "Revoking key")).toHaveCount(0);
});

test("an error said again takes the place of the first", async ({ page }) => {
  await open(page, "behaviour");
  await press(page, "Fail");
  await press(page, "Save");
  await press(page, "Fail");
  await expect(page.locator(".fui-toast")).toHaveCount(2);
  const [again, saved] = await Promise.all([box(notice(page, "Could not save the key")), box(notice(page, "Account saved"))]);
  expect(again.bottom, "it is the newest").toBeGreaterThan(saved.bottom);
});

test("F6 goes to the newest notice and back; Tab reaches its keys; Escape closes it and gives the focus to the next, then back to the page", async ({ page }) => {
  await open(page, "behaviour");
  await press(page, "Fail");
  await press(page, "Delete");
  await page.getByRole("button", { name: "Copy", exact: true }).focus();
  await page.keyboard.press("F6");
  await expect(notice(page, "Message deleted")).toBeFocused();
  await expect(notice(page, "Message deleted")).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("F6");
  await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeFocused();

  await page.keyboard.press("F6");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(notice(page, "Message deleted")).toHaveCount(0);
  await expect(notice(page, "Message restored")).toBeVisible();
  await page.keyboard.press("F6");
  await page.keyboard.press("F6");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.locator(".fui-toast")).toHaveCount(0);
});

test("over a dialog a notice is in front, said to a screen reader and used, and Escape on it leaves the dialog open", async ({ page }) => {
  await open(page, "behaviour");
  await press(page, "Edit account");
  const dialog = page.getByRole("dialog", { name: "Edit account" });
  await expect(dialog).toBeVisible();
  const save = dialog.getByRole("button", { name: "Save account" });
  await save.click();
  const failed = notice(page, "Could not save the account");
  await expect(failed).toBeVisible();
  // By role: nothing that hides the page behind the dialog hides the notices.
  const list = page.getByRole("region", { name: "Notifications" });
  await expect(list).toHaveAttribute("aria-live", "polite");
  await expect(list.getByRole("dialog", { name: "Could not save the account" })).toHaveAttribute("aria-live", "assertive");
  const inFront = await failed.evaluate((node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return node.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  expect(inFront).toBe(true);

  await save.focus();
  await page.keyboard.press("F6");
  await expect(failed).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(failed).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(save).toBeFocused();

  await save.click();
  await failed.getByRole("button", { name: "Try again" }).click();
  await expect(failed).toHaveCount(0);
  await expect(dialog, "a press on the notice is not a press outside the dialog").toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });
  test.skip(({ browserName }) => browserName !== "chromium", "a finger that drags can only be sent through CDP");

  test("a notice goes with the finger, comes back when it is let go near its place, and leaves past 40 px", async ({ page }) => {
    await open(page, "behaviour", 390);
    await press(page, "Fail");
    const failed = notice(page, "Could not save the key");
    const rest = await box(failed);
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, x?: number) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: rest.top + 44 }] } as never);
    const push = async (distance: number) => {
      const from = rest.left + 60;
      await touch("touchStart", from);
      for (let step = 1; step <= 6; step += 1) await touch("touchMove", from + (distance * step) / 6);
    };
    await push(30);
    expect((await box(failed)).left - rest.left).toBeGreaterThan(15);
    await touch("touchEnd");
    await expect.poll(async () => (await box(failed)).left).toBe(rest.left);
    await push(120);
    await touch("touchEnd");
    await expect(page.locator(".fui-toast")).toHaveCount(0);
  });
});

test("a mouse does not push a notice away: it selects its words", async ({ page }) => {
  await open(page, "behaviour");
  await press(page, "Fail");
  const failed = notice(page, "Could not save the key");
  const words = await box(failed.locator(".fui-toast-description > span"));
  await page.mouse.move(words.left + 1, words.middle);
  await page.mouse.down();
  await page.mouse.move(words.right - 1, words.middle, { steps: 6 });
  await page.mouse.up();
  await expect(failed).toBeVisible();
  expect(await page.evaluate(() => getSelection()?.toString())).toContain("Check the connection");
});
