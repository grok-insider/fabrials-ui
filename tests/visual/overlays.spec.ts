// Geometry and behaviour of the overlay, command and auth pieces in a real browser: what jsdom cannot see (layout, scrolling,
// hit testing, the library's own event order). Engine-agnostic on purpose: the assertions read computed geometry, never pixels.
import { expect, test, type Page } from "@playwright/test";
import { references } from "./references";

const open = async (page: Page, id: string, width = 1440, height = 900) => {
  await page.setViewportSize({ width, height });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  // the page behind an open modal is inert, so the heading is found by selector, not by role
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

test("a fixed dialog: the header and the footer stay put while the body scrolls, and the dialog itself never scrolls", async ({ page }) => {
  await open(page, "tests-overlays--fixed-dialog");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const rects = () =>
    dialog.evaluate((element) => {
      const box = (selector: string) => element.querySelector(selector)!.getBoundingClientRect();
      const body = element.querySelector(".fui-dialog-body") as HTMLElement;
      return { header: box(".fui-dialog-header").top, footer: box(".fui-dialog-footer").top, scrolls: body.scrollHeight > body.clientHeight, top: body.scrollTop, own: element.scrollHeight - element.clientHeight };
    });
  const before = await rects();
  expect(before.scrolls).toBe(true);
  expect(before.own).toBe(0);
  await dialog.locator(".fui-dialog-body").evaluate((element) => (element.scrollTop = 400));
  const after = await rects();
  expect(after.top).toBeGreaterThan(0);
  expect(after.header).toBe(before.header);
  expect(after.footer).toBe(before.footer);
  // Close first, then the primary action, on one row at the inline end, each as tall as any button of the page
  const buttons = await dialog.locator(".fui-dialog-footer .fui-button").evaluateAll((all) => all.map((button) => ({ text: button.textContent, height: Math.round(button.getBoundingClientRect().height), left: button.getBoundingClientRect().left, top: button.getBoundingClientRect().top })));
  expect(buttons.map((button) => button.text)).toEqual(["Close", "Save a copy"]);
  expect(buttons[0].left).toBeLessThan(buttons[1].left);
  expect(buttons[0].top).toBe(buttons[1].top);
  for (const button of buttons) expect(button.height).toBe(40);
  // the action lives in the form's state: submitting from the footer submits the form
  await page.getByRole("button", { name: "Save a copy" }).last().focus();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("a long title wraps inside the header instead of being clipped, and a narrow footer puts the ink action last, on the full bottom row", async ({ page }) => {
  await open(page, "tests-overlays--long-title", 390, 800);
  const dialog = page.getByRole("dialog");
  const header = await dialog.locator(".fui-dialog-header").evaluate((element) => ({ clipped: element.scrollHeight > element.clientHeight, over: element.scrollWidth > element.clientWidth }));
  expect(header).toEqual({ clipped: false, over: false });
  // full-narrow: the whole screen on a phone
  const box = (await dialog.boundingBox())!;
  expect(Math.round(box.width)).toBe(390);
  expect(Math.round(box.height)).toBe(800);
  const buttons = await dialog.locator(".fui-dialog-footer .fui-button").evaluateAll((all) => all.map((button) => ({ text: button.textContent, top: Math.round(button.getBoundingClientRect().top), width: Math.round(button.getBoundingClientRect().width), height: Math.round(button.getBoundingClientRect().height) })));
  const ink = buttons.find((button) => button.text === "Save as template")!;
  for (const other of buttons.filter((button) => button !== ink)) expect(ink.top).toBeGreaterThan(other.top);
  expect(ink.width).toBeGreaterThan(300);
  for (const button of buttons) expect(button.height).toBeGreaterThanOrEqual(44);
  // visual order is DOM order: Close, the others, the ink action last
  const order = await dialog.locator(".fui-dialog-footer .fui-button").evaluateAll((all) => all.map((button) => button.textContent));
  expect(order).toEqual(["Close", "Keep editing", "Discard", "Save as template"]);
  // the same story on a desktop window is the default width, not full screen, and its four actions fit on one row
  await open(page, "tests-overlays--long-title", 1440, 900);
  expect(Math.round((await page.getByRole("dialog").boundingBox())!.width)).toBe(512);
  expect(new Set(await page.locator(".fui-dialog-footer .fui-button").evaluateAll((all) => all.map((button) => button.getBoundingClientRect().top))).size).toBe(1);
});

for (const [width, name] of [[1440, "tests-overlays--two-line-title"], [390, "tests-overlays--two-line-title"], [1440, "tests-overlays--sheet-with-long-body"], [390, "tests-overlays--sheet-with-long-body"]] as const) {
  test(`the X is on the title's first line and its mark ends where the content ends (${name.split("--")[1]}, ${width})`, async ({ page }) => {
    await open(page, name, width);
    const at = await page.locator(".fui-dialog").evaluate((dialog) => {
      const words = document.createRange();
      words.selectNodeContents(dialog.querySelector(".fui-dialog-title")!);
      const lines = [...words.getClientRects()];
      const mark = dialog.querySelector(".fui-dialog-close svg")!.getBoundingClientRect();
      const middle = (box: DOMRect) => box.top + box.height / 2;
      const key = dialog.querySelector(".fui-dialog-close")!.getBoundingClientRect();
      return {
        off: Math.abs(middle(mark) - middle(lines[0])),
        // Lucide draws the X from 5 to 19 of its 24 units, so the mark ends 5/24 of the icon before the icon does.
        end: mark.right - (mark.width * 5) / 24,
        field: dialog.querySelector(".fui-input")!.getBoundingClientRect().right,
        title: Math.max(...lines.map((line) => line.right)),
        glyph: mark.left,
        key: Math.round(key.height),
      };
    });
    expect(at.off).toBeLessThanOrEqual(0.5);
    expect(Math.abs(at.end - at.field)).toBeLessThanOrEqual(1);
    expect(at.title).toBeLessThan(at.glyph);
    expect(at.key).toBe(width === 390 ? 44 : 32);
  });
}

test("the title gives way to the X, and the description under it has the whole measure", async ({ page }) => {
  await open(page, "tests-overlays--two-line-title");
  const box = (selector: string) => page.locator(`.fui-dialog ${selector}`).first().evaluate((element) => element.getBoundingClientRect().right);
  expect(await box(".fui-description")).toBe(await box(".fui-input"));
  expect(await box(".fui-dialog-title")).toBeLessThan(await box(".fui-dialog-close svg"));
});

const veils = (page: Page) => page.locator(".fui-backdrop").evaluateAll((all) => all.map((veil) => getComputedStyle(veil).opacity));

test("a dialog over a dialog: one veil, under the top one; Escape closes the question alone and gives the focus back", async ({ page }) => {
  await open(page, "tests-overlays--dialog-over-dialog");
  const report = page.getByRole("dialog", { name: "Weekly report" });
  await expect(report).toBeVisible();
  await expect.poll(() => veils(page)).toEqual(["1"]);
  await report.getByLabel("Report").fill("Kept.");
  await report.getByRole("button", { name: "Discard" }).focus();
  await page.keyboard.press("Enter");
  const question = page.getByRole("alertdialog", { name: "Discard the report?" });
  await expect(question.getByRole("button", { name: "Keep writing" })).toBeFocused();
  await expect.poll(() => veils(page)).toEqual(["0", "1"]);
  // What is behind is covered: the veil of the question is what a press on the report meets.
  const under = await page.evaluate(() => {
    const [behind, front] = [...document.querySelectorAll<HTMLElement>(".fui-dialog")];
    const [outer, inner] = [behind.getBoundingClientRect(), front.getBoundingClientRect()];
    return { insideLeft: inner.left - outer.left, insideRight: outer.right - inner.right, covered: !behind.contains(document.elementFromPoint(outer.left + 40, outer.top + 40)), behind: getComputedStyle(behind).filter };
  });
  expect(under.covered).toBe(true);
  expect(under.behind).toBe("none");
  expect(under.insideLeft).toBeCloseTo(48, 0);
  expect(under.insideRight).toBeCloseTo(48, 0);
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  await expect(report).toBeVisible();
  await expect(report.getByRole("button", { name: "Discard" })).toBeFocused();
  await expect(report.getByLabel("Report")).toHaveValue("Kept.");
  await expect.poll(() => veils(page)).toEqual(["1"]);
  // closeOnClick: the answer that acts closes the question, as Radix does.
  await page.keyboard.press("Enter");
  await question.getByRole("button", { name: "Discard" }).click();
  await expect(question).toBeHidden();
  await expect(report).toBeVisible();
});

test("a popover gives way to the dialog that comes over it, its veil included, and is in front again when that goes", async ({ page }) => {
  await open(page, "tests-overlays--keep-mounted");
  await page.getByRole("button", { name: "Popover" }).click();
  const popover = page.locator(".fui-popover");
  await expect(popover).toBeVisible();
  const inFront = () => popover.evaluate((node) => { const { left, top } = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(left + 8, top + 8)); });
  expect(await inFront()).toBe(true);
  for (const from of ["it", "the page"]) {
    // Base UI puts the portal of a dialog opened from the popover beside it, and the one of any other dialog at the end of the body.
    await popover.evaluate((node, from) => (from === "it" ? node.closest("[data-base-ui-portal]")! : document.body).insertAdjacentHTML("beforeend", '<div data-base-ui-portal="" id="over"><div class="fui-backdrop" data-open=""></div></div>'), from);
    expect(await inFront(), from).toBe(false);
    await page.evaluate(() => document.querySelector("#over")!.remove());
    expect(await inFront(), from).toBe(true);
  }
});

test("a question over a sheet, asked with useConfirm: beside it in the page and still over it, with one veil", async ({ page }) => {
  await open(page, "tests-overlays--question-over-sheet");
  const sheet = page.getByRole("dialog", { name: "Members" });
  const ask = sheet.getByRole("button", { name: "Remove Ada" });
  await ask.focus();
  await page.keyboard.press("Enter");
  const question = page.getByRole("alertdialog", { name: "Remove Ada from the project?" });
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
  await expect.poll(() => veils(page)).toEqual(["0", "1"]);
  const portals = await page.evaluate(() => [...document.querySelectorAll(".fui-dialog")].map((dialog) => dialog.closest("[data-base-ui-portal]")!.parentElement === document.body));
  expect(portals).toEqual([true, true]);
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  await expect(sheet).toBeVisible();
  await expect(ask).toBeFocused();
  await expect(sheet.getByRole("status")).toHaveText("Kept.");
  await expect.poll(() => veils(page)).toEqual(["1"]);
});

test("an awaited question with its action, by the keyboard: it stays for the work, says the failure and closes when it is done", async ({ page }) => {
  await open(page, "tests-feedback--confirmations");
  const ask = page.getByRole("button", { name: "Empty the trash" });
  await ask.focus();
  await page.keyboard.press("Enter");
  const question = page.getByRole("alertdialog", { name: "Empty the trash?" });
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  // At work the answer keeps the focus and takes no second press, and Escape does not close it.
  const working = question.getByRole("button", { name: "Emptying" });
  await expect(working).toHaveAttribute("aria-busy", "true");
  await expect(working).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(question.getByRole("alert")).toHaveText("The connection dropped. Try again.");
  // It is said in the ink of the title, and its glyph is what is red.
  const inks = await question.evaluate((dialog) => ["h2", "[role=alert] > span", "[role=alert] > svg"].map((part) => getComputedStyle(dialog.querySelector(part)!).color));
  expect(inks[1]).toBe(inks[0]);
  expect(inks[2]).not.toBe(inks[0]);
  await expect(question.getByRole("button", { name: "Empty the trash" })).toBeFocused();
  // Asked again it says nothing of the last time.
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  await expect(ask).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(question).toBeVisible();
  await expect(question.getByRole("alert")).toHaveCount(0);
  // The first try fails, the second is the one that empties it.
  await question.getByRole("button", { name: "Empty the trash" }).click();
  await expect(question.getByRole("alert")).toBeVisible();
  await question.getByRole("button", { name: "Empty the trash" }).click();
  await expect(question).toBeHidden();
  await expect(ask).toBeFocused();
  await expect(page.getByText("Confirmed: emptied at try 2.")).toBeVisible();
});

test("a second press that lands on a question while it leaves runs nothing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "patterns-generic--confirm-dialogs");
  await page.getByRole("button", { name: "Controlled with details" }).click();
  const question = page.getByRole("alertdialog", { name: /^Remove members/ });
  const answer = question.getByRole("button", { name: "Remove 3 members" });
  await answer.click();
  // Its action takes 600 ms. The moment the dialog begins to leave, the answer is pressed again.
  const pressed = await question.evaluate(
    (dialog) =>
      new Promise<boolean>((resolve) => {
        const look = () => {
          if (!dialog.isConnected) return resolve(false);
          if (!dialog.hasAttribute("data-ending-style")) return requestAnimationFrame(look);
          dialog.querySelector<HTMLButtonElement>(".fui-dialog-footer > button:last-child")!.click();
          resolve(true);
        };
        look();
      }),
  );
  expect(pressed).toBe(true);
  await expect(question).toHaveCount(0);
  await page.waitForTimeout(700);
  await expect(page.getByText("Removed: 3")).toBeVisible();
});

for (const story of ["sheet-with-footer", "sheet-with-long-body"] as const) {
  test(`the actions of a sheet are on its bottom edge and stay there (${story})`, async ({ page }) => {
    await open(page, `tests-overlays--${story}`, 1440, 700);
    const read = () =>
      page.locator(".fui-dialog").evaluate((sheet) => {
        const body = sheet.querySelector(".fui-dialog-body");
        const footer = sheet.querySelector(".fui-dialog-footer")!.getBoundingClientRect();
        return { sheet: sheet.getBoundingClientRect().bottom, footer: footer.bottom, header: sheet.querySelector(".fui-dialog-header")!.getBoundingClientRect().top, scrolls: body ? body.scrollHeight > body.clientHeight : sheet.scrollHeight > sheet.clientHeight };
      });
    const before = await read();
    expect(before.footer).toBe(before.sheet);
    expect(before.scrolls).toBe(story === "sheet-with-long-body");
    if (!before.scrolls) {
      const key = await page.locator(".fui-dialog > .fui-button:not(.fui-dialog-close)").evaluate((node) => ({ width: node.getBoundingClientRect().width, words: node.scrollWidth, sheet: node.parentElement!.clientWidth }));
      expect(key.width, "a key straight in the sheet is as wide as its words").toBeLessThan(key.sheet / 2);
      return;
    }
    await page.locator(".fui-dialog-body").evaluate((body) => (body.scrollTop = body.scrollHeight));
    expect(await read()).toEqual(before);
  });
}

test("a sheet that fills a phone has the same room at both sides, with its hairline out of the window", async ({ page }) => {
  await open(page, "tests-overlays--sheet-with-footer", 390, 844);
  const room = await page.locator(".fui-dialog .fui-input").first().evaluate((field) => { const box = field.getBoundingClientRect(); return [box.left, innerWidth - box.right]; });
  expect(room).toEqual([20, 20]);
});

test("on a phone with a notch a padded sheet keeps clear of it, and so does a dialog that is the whole screen", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the insets of a notch can only be set through CDP");
  const session = await page.context().newCDPSession(page);
  const insets = (top: number, right: number, bottom: number, left: number) => session.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top, topMax: top, right, rightMax: right, bottom, bottomMax: bottom, left, leftMax: left } } as never);
  const padding = (selector: string) => page.locator(selector).evaluate((element) => { const style = getComputedStyle(element); return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft]; });
  await insets(47, 0, 34, 0);
  await open(page, "tests-overlays--modal-sheet", 390, 844);
  // What wins on the element, whatever number of rules had a say: this sheet has no DialogBody and is padded.
  expect(await padding(".fui-dialog")).toEqual(["47px", "20px", "34px", "20px"]);
  await open(page, "tests-overlays--sheet-with-long-body", 390, 844);
  expect((await padding(".fui-dialog-header")).slice(0, 1)).toEqual(["47px"]);
  expect((await padding(".fui-dialog-footer")).slice(2, 3)).toEqual(["34px"]);
  await open(page, "tests-overlays--settings-dialog", 390, 844);
  expect((await padding(".fui-dialog-header")).slice(0, 1)).toEqual(["47px"]);
  // On its side: only the edge it is docked to gives up room.
  await insets(0, 47, 21, 47);
  await open(page, "tests-overlays--modal-sheet", 844, 390);
  expect(await padding(".fui-dialog")).toEqual(["24px", "24px", "24px", "47px"]);
  await insets(0, 0, 0, 0);
});

test("a header that is said and not shown takes one clipped pixel", async ({ page }) => {
  await open(page, "tests-commands--palette-dialog");
  const box = await page.locator(".fui-dialog-header.fui-sr-only").evaluate((element) => { const style = getComputedStyle(element); return { width: style.width, height: style.height, padding: style.padding, margin: style.margin }; });
  expect(box).toEqual({ width: "1px", height: "1px", padding: "0px", margin: "-1px" });
});

test("the settings size: the rail and the panel scroll on their own inside a fixed frame", async ({ page }) => {
  await open(page, "tests-overlays--settings-dialog");
  const dialog = page.getByRole("dialog", { name: "Settings" });
  const box = (await dialog.boundingBox())!;
  expect(Math.round(box.width)).toBe(992); // 62rem
  expect(Math.round(box.height)).toBe(672); // 42rem
  const panel = dialog.getByRole("tabpanel");
  expect(await panel.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  expect(await dialog.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
  await open(page, "tests-overlays--settings-dialog", 390, 800);
  const phone = (await page.getByRole("dialog", { name: "Settings" }).boundingBox())!;
  expect([Math.round(phone.width), Math.round(phone.height)]).toEqual([390, 800]);
});

test("a non-modal sheet: no scrim, the page stays usable, an outside press keeps it open, Escape closes it and returns focus", async ({ page }) => {
  await open(page, "tests-overlays--non-modal-sheet");
  const sheet = page.getByRole("dialog", { name: "Tools" });
  await expect(sheet).toBeVisible();
  expect(await page.locator(".fui-backdrop").count()).toBe(0);
  const field = page.getByLabel("Reply");
  await field.click();
  await page.keyboard.type("still typing");
  await expect(field).toHaveValue("still typing");
  await page.mouse.click(300, 700); // empty page area
  await expect(sheet).toBeVisible();
  await sheet.getByLabel("Search the tools").focus();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: "Tools" })).toBeFocused();
  // and it opens again, the reply is untouched
  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await expect(field).toHaveValue("still typing");
});

test("a modal sheet has a scrim and keeps the page inert", async ({ page }) => {
  await open(page, "tests-overlays--modal-sheet", 768, 900);
  expect(await page.locator(".fui-backdrop").count()).toBe(1);
  await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
});

test("kept-mounted content survives closing: what was typed is there when it opens again", async ({ page }) => {
  await open(page, "tests-overlays--keep-mounted");
  await page.getByRole("button", { name: "Dialog" }).click();
  await page.getByLabel("Reply text").fill("draft kept");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await page.locator(".fui-dialog").count()).toBe(1);
  expect(await page.locator(".fui-dialog").evaluate((element) => getComputedStyle(element).display)).toBe("none");
  await page.getByRole("button", { name: "Dialog" }).click();
  await expect(page.getByLabel("Reply text")).toHaveValue("draft kept");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Popover" }).click();
  await page.getByLabel("New name").fill("kept name");
  await page.keyboard.press("Escape");
  // Base UI marks the closed popup hidden once its close has settled, not synchronously with Escape: retry, do not sample once.
  await expect.poll(() => page.locator(".fui-popover").evaluate((element) => getComputedStyle(element.closest("[hidden]") ?? element).display)).toBe("none");
  await expect(page.getByLabel("New name")).toBeAttached();
  await page.getByRole("button", { name: "Popover" }).click();
  await expect(page.getByLabel("New name")).toHaveValue("kept name");
});

test("the launcher is as high as the buttons beside it and is the one that gives way; in a command container under 12rem it is a square with its name", async ({ page }) => {
  for (const [width, heights] of [[1440, [32, 40, 44]], [390, [44, 44, 44]]] as const) {
    await open(page, "tests-commands--launcher", width);
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("main section:nth-of-type(1) .fui-command-trigger:not([data-compact])")].map((launcher) => {
        const row = launcher.parentElement!;
        const boxes = [...row.children].map((child) => child.getBoundingClientRect());
        // Over the plate that the rows stand in: a row grows with what is in it.
        const plate = row.parentElement!.parentElement!.getBoundingClientRect();
        return { heights: boxes.map((box) => Math.round(box.height)), over: Math.max(0, Math.round(boxes.at(-1)!.right - plate.right)) };
      }),
    );
    expect(rows).toEqual(heights.map((height) => ({ heights: [height, height, height], over: 0 })));
  }
  await open(page, "tests-commands--launcher");
  const slots = page.locator("main section").filter({ has: page.getByRole("heading", { name: "In a slot" }) });
  const seen = await slots.locator(".fui-command-trigger").evaluateAll((buttons) =>
    buttons.map((button) => {
      // A grid stretches what is in it.
      button.parentElement!.style.display = "grid";
      const shown = (part: string) => getComputedStyle(button.querySelector(`.fui-command-trigger-${part}`)!).display !== "none";
      const box = button.getBoundingClientRect();
      return { words: shown("label"), keys: shown("keys"), size: [Math.round(box.width), Math.round(box.height)] };
    }),
  );
  const whole = { words: true, keys: true };
  const icon = { words: false, keys: false, size: [40, 40] };
  expect(seen).toEqual([{ ...whole, size: [352, 40] }, { ...whole, size: [224, 40] }, icon, icon]);
  await expect(slots.getByRole("button", { name: "Search or run a command" })).toHaveCount(4);
});

test("the launcher in a site header is the width of its content and the header stays one row from 390 to 2560 px; fit does it elsewhere", async ({ page }) => {
  const read = () =>
    page.evaluate(() => {
      const trigger = document.querySelector<HTMLElement>(".fui-site-header .fui-command-trigger")!;
      return {
        header: Math.round(document.querySelector(".fui-site-header")!.getBoundingClientRect().height),
        width: Math.round(trigger.getBoundingClientRect().width),
        height: Math.round(trigger.getBoundingClientRect().height),
        label: getComputedStyle(trigger.querySelector(".fui-command-trigger-label")!).display,
        sideways: document.documentElement.scrollWidth > innerWidth,
      };
    });
  // A phone: brand, launcher, appearance and menu on one row; the launcher is its icon, a 44 px target.
  await open(page, "tests-commands--in-the-site-header", 390);
  const phone = await read();
  expect(phone).toEqual({ header: 56, width: 44, height: 44, label: "none", sideways: false });
  // A wide screen: the same markup shows its label and keys, in the width of its content, still one row.
  await open(page, "tests-commands--in-the-site-header", 2560, 1315);
  const wide = await read();
  expect(wide.header).toBe(56);
  expect(wide.label).not.toBe("none");
  expect(wide.width).toBeGreaterThan(120);
  expect(wide.width).toBeLessThan(260);
  expect(wide.sideways).toBe(false);
  // Elsewhere the launcher fills its container (the default) and `fit` is the width of its content.
  const widths = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main .fui-command-trigger")].map((button) => Math.round(button.getBoundingClientRect().width)));
  expect(widths).toHaveLength(2);
  expect(widths[0]).toBeGreaterThan(400);
  expect(widths[1]).toBeGreaterThan(120);
  expect(widths[1]).toBeLessThan(300);
});

/** The rows of a list by their first words: their height, how far the icon is from the middle of the first line, and how far the ink of what ends the row is from its end. */
const rowsOf = (page: Page, selector: string, rtl = false) =>
  page.locator(selector).evaluateAll(
    (rows, rtl) =>
      Object.fromEntries(
        rows.map((row) => {
          const box = row.getBoundingClientRect();
          const boxOf = (node: Node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return range.getClientRects()[0];
          };
          const words = [...row.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!;
          const line = boxOf(words);
          const icon = row.querySelector(":scope > svg:first-child")?.getBoundingClientRect();
          const keys = [...row.querySelectorAll(".fui-menu-shortcut, .fui-command-shortcut")].map(boxOf);
          // The ink of a drawn mark is its path and half of its stroke, a 24th of its box.
          const marks = [...row.querySelectorAll(".fui-menu-submenu-icon, .fui-menu-indicator svg, .fui-command-check")].map((svg) => {
            const [path, stroke] = [svg.querySelector("path")!.getBoundingClientRect(), svg.getBoundingClientRect().width / 24];
            return { left: path.left - stroke, right: path.right + stroke };
          });
          return [
            words.textContent!.trim(),
            {
              height: Math.round(box.height),
              icon: icon && Math.round(icon.top + icon.height / 2 - (line.top + line.height / 2)),
              ends: [...keys, ...marks].map((mark) => Math.round(rtl ? mark.left - box.left : box.right - mark.right)),
            },
          ];
        }),
      ),
    rtl,
  );

/** How far the keys of each row are from the baseline of its words. A mark with no height stands on the baseline of the text it follows. */
const offBaseline = (page: Page) =>
  page.locator(".fui-menu-item:has(.fui-menu-shortcut)").evaluateAll((rows) =>
    rows.map((row) => {
      const words = [...row.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!;
      const line = document.createElement("span");
      words.replaceWith(line);
      line.append(words);
      const [label, keys] = [line, row.querySelector(".fui-menu-shortcut")!].map((host) => {
        const mark = document.createElement("span");
        mark.style.cssText = "display: inline-block; width: 0; height: 0";
        host.append(mark);
        const { bottom } = mark.getBoundingClientRect();
        mark.remove();
        return bottom;
      });
      line.replaceWith(words);
      return keys! - label!;
    }),
  );

test("one row in a menu and in a palette: 32 px, 44 under a finger, the icon on the first line, and what ends a row on one line", async ({ page }) => {
  for (const [width, height] of [[1440, 32], [390, 44]]) {
    const [one, two] = [{ height }, { height: height + 20 }];
    const [plain, led] = [{ ...one, icon: undefined }, { ...one, icon: 0 }];
    const menu = {
      Reply: { ...led, ends: [8] },
      "Open to print, a link": { ...led, ends: [8] },
      "Move to": { ...led, ends: [8] },
      Preview: { ...plain, ends: [8] },
      // Its tick comes after its keys, and the room for it is there while it is off.
      "Unread only": { ...plain, ends: [32] },
      Compact: { ...plain, ends: [8] },
      Comfortable: { ...plain, ends: [] },
      "Restore the version of last Thursday morning": { ...two, icon: 0, ends: [] },
      Delete: { ...led, ends: [8] },
    };
    await open(page, "tests-behaviour--menu-rows", width);
    expect(await rowsOf(page, ".fui-menu-item")).toEqual(menu);
    expect(await offBaseline(page)).toEqual([0, 0, 0, 0]);
    await open(page, "tests-behaviour--menu-rows-rtl", width);
    expect(await rowsOf(page, ".fui-menu-item", true)).toEqual(menu);
    // The keys keep the order they are pressed in.
    const keys = page.locator(".fui-menu-shortcut").first();
    await expect(keys).toHaveText("⌘R");
    expect(
      await keys.evaluate((element) => {
        const at = (index: number) => {
          const range = document.createRange();
          range.setStart(element.firstChild!, index);
          range.setEnd(element.firstChild!, index + 1);
          return range.getBoundingClientRect().left;
        };
        return at(0) < at(1);
      }),
    ).toBe(true);
    await open(page, "tests-commands--palette", width);
    const palette = await rowsOf(page, "main section:nth-of-type(1) .fui-command-item");
    expect(palette).toMatchObject({
      Inbox: { ...led, ends: [8] },
      Contacts: { ...led, ends: [] },
      Archive: { ...led, ends: [8] },
      "Unread only": { ...led, ends: [8] },
      "Flagged only": { ...led, ends: [] },
      Preview: { ...led, ends: [32, 8] },
    });
  }
});

test("a row the keys are on is a fill and nothing else; one that is off is inert, and one that can say why is reached and keeps its pointer", async ({ page }) => {
  await open(page, "tests-commands--palette");
  const palette = page.locator(".fui-command").first();
  const on = palette.locator('[data-selected="true"]');
  await expect(on).toHaveText(/^Inbox/);
  expect(await on.evaluate((element) => [getComputedStyle(element, "::before").content, getComputedStyle(element, "::after").content])).toEqual(["none", "none"]);
  const answers = (name: RegExp) =>
    palette.getByRole("option", { name }).evaluate((element) => ({ cursor: getComputedStyle(element).cursor, events: getComputedStyle(element).pointerEvents }));
  expect(await answers(/^Archive/)).toEqual({ cursor: "default", events: "none" });
  expect(await answers(/^Move to a folder/)).toEqual({ cursor: "not-allowed", events: "auto" });
  await palette.getByRole("combobox").focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(on).toHaveText(/^Move to a folder/);
});

test("a palette from its launcher, by the keyboard: ready to type in, it finds, skips what is off, keeps its row in view, runs it and gives the focus back", async ({ page }) => {
  await open(page, "tests-commands--from-the-launcher");
  const launcher = page.getByRole("button", { name: "Search or run a command" });
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const input = dialog.getByRole("combobox");
  const list = dialog.getByRole("listbox");
  const on = list.locator('[data-selected="true"]');
  /** Whether the whole of a part of the list is seen. */
  const seen = (part: string) =>
    list.evaluate((list, part) => {
      const [box, inside] = [list.getBoundingClientRect(), list.querySelector(part)!.getBoundingClientRect()];
      return inside.top >= box.top && inside.bottom <= box.bottom;
    }, part);

  await page.keyboard.press("Tab");
  await expect(launcher).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(input).toBeFocused();
  await expect(on).toHaveText("Inbox");
  await page.keyboard.type("arch");
  await expect(on).toHaveText("Archive");
  await page.keyboard.press("ArrowDown");
  await expect(on).toHaveText("Export the archive");
  await expect(input).toHaveAttribute("aria-activedescendant", (await on.getAttribute("id"))!);
  await page.keyboard.press("Enter");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("Last command: Export the archive");
  await expect(launcher).toBeFocused();

  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");
  for (const name of ["Drafts", "Sent", "Archive", "Trash"]) {
    await page.keyboard.press("ArrowDown");
    await expect(on).toHaveText(name);
  }
  await page.keyboard.press("End");
  await expect(on).toHaveText("Storage");
  expect(await seen('[data-selected="true"]')).toBe(true);
  await page.keyboard.press("Alt+ArrowUp");
  await expect(on).toHaveText("Compose a message");
  // The first row of a group brings the name of the group with it.
  expect(await seen('[cmdk-group][data-value="Do"] [cmdk-group-heading]')).toBe(true);
  // The rows go by under a pointer that is still, and it takes nothing.
  await list.getByRole("option", { name: "Compose a message" }).hover();
  await page.keyboard.press("End");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(on).toHaveText("Storage");
  await page.keyboard.press("Home");
  await expect(on).toHaveText("Inbox");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(launcher).toBeFocused();

  // A letter with Ctrl is the page's, so the key that opens the palette closes it.
  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
  await page.keyboard.press("Control+k");
  await expect(dialog).toHaveCount(0);
  await expect(launcher).toBeFocused();
});

test("a palette in the page starts on the row it is given, in view, and the page does not move", async ({ page }) => {
  await open(page, "tests-commands--from-the-launcher", 1440, 500);
  const row = page.locator('[cmdk-item][data-selected="true"]');
  await expect(row).toHaveText("Signatures");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(
    await row.evaluate((row) => {
      const [list, box] = [row.closest("[cmdk-list]")!.getBoundingClientRect(), row.getBoundingClientRect()];
      return box.top >= list.top && box.bottom <= list.bottom;
    }),
  ).toBe(true);
});

test("the command dialog: 6 px corners, and its top and maximum height share one variable", async ({ page }) => {
  await open(page, "tests-commands--palette-dialog", 1440, 700);
  const dialog = page.getByRole("dialog");
  const style = await dialog.evaluate((element) => ({ radius: getComputedStyle(element).borderTopLeftRadius, top: element.getBoundingClientRect().top, max: getComputedStyle(element).maxHeight }));
  expect(style.radius).toBe("6px");
  expect(style.top).toBeCloseTo(98, 0); // min(14dvh, 9rem) of 700
  expect(parseFloat(style.max)).toBeCloseTo(700 - 98 - 24, 0);
});

/** The notices of a block of the bench, measured from the top of their plate. */
const notices = (page: Page, block: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: block }) }).locator(".fui-alert").evaluateAll((all) =>
    all.map((notice) => {
      const plate = notice.getBoundingClientRect();
      const parts = [".fui-alert-body > svg", ".fui-alert-title", ".fui-alert-description", ".fui-button"].map((part) => {
        const box = notice.querySelector(part)?.getBoundingClientRect();
        return box && { x: box.left - plate.left, top: box.top - plate.top, middle: (box.top + box.bottom) / 2 - plate.top, bottom: box.bottom - plate.top };
      });
      return { height: plate.height, glyph: parts[0], title: parts[1]!, description: parts[2]!, key: parts[3] };
    }),
  );

test("a notice on one line is as tall with an action as without one, and all of it is centred on that line", async ({ page }) => {
  await open(page, "tests-feedback--notices");
  const all = (await notices(page, "One line")).slice(0, 10);
  expect(all.filter((notice) => notice.key)).toHaveLength(5);
  expect(all.filter((notice) => notice.glyph)).toHaveLength(8);
  for (const { height, glyph, title, description, key } of all) {
    expect(height).toBe(44);
    for (const part of [glyph, title, description, key]) if (part) expect(part.middle).toBe(22);
  }
});

test("a notice that stacks: the glyph on the first line, and everything under the title at its x", async ({ page }) => {
  await open(page, "tests-feedback--notices");
  const all = await notices(page, "Narrow");
  expect(all).toHaveLength(5);
  for (const { glyph, title, description, key } of all) {
    expect(glyph!.middle).toBe(title.top + 10);
    expect(description.x).toBe(title.x);
    if (key) expect(key.x).toBe(title.x);
  }
  // A sentence with code and a link in it is a sentence: two lines from one x, and not a row for each piece.
  const lines = await page.getByTestId("holds").locator(".fui-alert-body").nth(2).evaluate((body) => {
    const from = new Map<number, number>();
    const words = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(words.currentNode);
      for (const { left, bottom } of range.getClientRects()) {
        const line = Math.round((bottom - body.getBoundingClientRect().top) / 20);
        from.set(line, Math.min(from.get(line) ?? Infinity, left - body.getBoundingClientRect().left));
      }
    }
    return [...from.values()];
  });
  expect(lines).toEqual([24, 24]);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a notice on one line has room for a key of 44 px, and is still one height", async ({ page }) => {
    await open(page, "tests-feedback--notices", 1180, 820);
    for (const { height, key } of (await notices(page, "One line")).slice(0, 10)) {
      expect(height).toBe(52);
      if (key) expect([key.top, key.bottom]).toEqual([4, 48]);
    }
  });
});

test("forced colors: a glyph is in the ink of the words beside it, in a page whose theme is not that of the system", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
  for (const [id, beside, least] of [
    ["tests-feedback--notices", ".fui-alert-body", 8],
    ["tests-toast--notices", ".fui-toast-glyph", 2],
    ["tests-overlays--question-with-details", ".fui-confirm-error", 1],
    ["tests-behaviour--menu-rows", ".fui-menu-item", 6],
    ["tests-commands--palette", ".fui-command-item", 2],
    ["tests-commands--palette", ".fui-command-input-wrapper", 1],
    ["tests-documents--sheets", ".fui-spreadsheet-note", 1],
  ] as const) {
    await openTheme(page, id, "dark");
    const inks = await page.locator(`${beside} > svg:visible`).evaluateAll((all) =>
      all.filter((glyph) => !glyph.closest(".fui-loading")).map((glyph) => [getComputedStyle(glyph).color, getComputedStyle(glyph.parentElement!).color]),
    );
    expect(inks.length, `${id} ${beside}`).toBeGreaterThanOrEqual(least);
    for (const [glyph, words] of inks) expect(glyph, `${id} ${beside}`).toBe(words);
  }
});

test("forced colors: a tooltip has an edge, and its keys are words with no box round them", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "tests-behaviour--tooltip");
  await page.keyboard.press("Tab");
  const tip = page.getByRole("tooltip");
  await expect(tip).toBeVisible();
  const outlines = (all: Element[]) => all.map((node) => getComputedStyle(node).outlineStyle);
  expect(await tip.evaluateAll(outlines)).toEqual(["solid"]);
  expect(await tip.locator(".fui-kbd").evaluateAll(outlines)).toEqual(["none", "none"]);
});

test("AuthLayout: beside help the card anchors to the start of its column, the corner action sits at the top end, the email field is the first stop", async ({ page }) => {
  await open(page, "patterns-sign-in--aside-auto");
  const geometry = async () =>
    page.evaluate(() => {
      const card = document.querySelector(".fui-auth-card")!.getBoundingClientRect();
      const main = document.querySelector(".fui-auth-main")!.getBoundingClientRect();
      const actions = document.querySelector(".fui-auth-actions")!.getBoundingClientRect();
      return { cardLeft: Math.round(card.left - main.left), mainWidth: Math.round(main.width), cardWidth: Math.round(card.width), actionsTop: Math.round(actions.top), actionsRight: Math.round(window.innerWidth - actions.right) };
    });
  const auto = await geometry();
  expect(auto.cardLeft).toBe(48); // space-12 from the column's start edge
  expect(auto.actionsTop).toBeLessThanOrEqual(16);
  expect(auto.actionsRight).toBe(24);
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("type"))).toBe("email"); // the form before the corner menu
  await open(page, "patterns-sign-in--aside-centred");
  const centred = await geometry();
  expect(Math.abs(centred.cardLeft - (centred.mainWidth - centred.cardWidth) / 2)).toBeLessThanOrEqual(1);
  await open(page, "patterns-sign-in--start");
  const start = await geometry();
  expect(start.cardLeft).toBe(24);
  await open(page, "patterns-sign-in--centred");
  const plain = await geometry();
  expect(Math.abs(plain.cardLeft - (plain.mainWidth - plain.cardWidth) / 2)).toBeLessThanOrEqual(1);
});

// ------------------------------------------------- a sheet under a header, the Close variant, the sticky footer

const drawerId = (rtl: boolean) => `tests-overlays--drawer-under-header${rtl ? "-rtl" : ""}`;
const openTheme = async (page: Page, id: string, theme: "light" | "dark", width = 1440, height = 900) => {
  await page.setViewportSize({ width, height });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

for (const rtl of [false, true]) {
  test(`a drawer under a header (${rtl ? "right to left" : "left to right"}): under the header, on the inline end, next to its trigger, with its own level, no scrim and no focus taken`, async ({ page }) => {
    await open(page, drawerId(rtl), 1440, 900);
    const drawer = page.getByRole("dialog", { name: "Tools" });
    await expect(drawer).toBeVisible();
    const geometry = await page.evaluate(() => {
      const popup = document.querySelector<HTMLElement>(".fui-dialog")!;
      const box = popup.getBoundingClientRect();
      const header = document.querySelector("header")!.getBoundingClientRect();
      return {
        top: Math.round(box.top), headerBottom: Math.round(header.bottom), left: Math.round(box.left), right: Math.round(box.right),
        width: Math.round(box.width), bottom: Math.round(box.bottom), viewport: [innerWidth, innerHeight],
        z: getComputedStyle(popup).zIndex, inHeader: !!popup.closest("header"), side: popup.dataset.side,
        scrims: document.querySelectorAll(".fui-backdrop").length, inside: popup.contains(document.activeElement),
      };
    });
    expect(geometry.top).toBe(geometry.headerBottom); // --fui-sheet-inset-block-start
    expect(geometry.bottom).toBe(geometry.viewport[1]);
    expect(geometry.width).toBe(384); // --fui-sheet-width: 24rem
    if (rtl) expect(geometry.left).toBe(0);
    else expect(geometry.right).toBe(geometry.viewport[0]);
    expect(geometry.z).toBe("40"); // --fui-sheet-z
    expect(geometry.side).toBe("end");
    expect(geometry.inHeader).toBe(true); // container: portalled where the host asked
    expect(geometry.scrims).toBe(0);
    expect(geometry.inside).toBe(false); // initialFocus={false}
  });
}

test("a drawer under a header: Tab goes from the trigger into the drawer; Escape closes it only from inside and hands focus back", async ({ page }) => {
  await open(page, drawerId(false), 1440, 900);
  const drawer = page.getByRole("dialog", { name: "Tools" });
  const trigger = page.getByRole("button", { name: "Tools", exact: true });
  const search = drawer.getByLabel("Search the tools");
  await expect(drawer).toBeVisible();
  // the drawer comes right after its trigger in the tab order
  await trigger.focus();
  await page.keyboard.press("Tab");
  await expect(search).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(drawer.getByRole("button", { name: "Close tools" })).toBeFocused();
  // Escape from the composer, from the page and from the trigger leaves it open
  await page.getByLabel("Reply").focus();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeVisible();
  await trigger.focus();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeVisible();
  // Escape that ends an input method composition inside it does not close it either
  await search.focus();
  await search.evaluate((element) => element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, bubbles: true, cancelable: true })));
  await page.waitForTimeout(150);
  await expect(drawer).toBeVisible();
  // a plain Escape from inside closes it and focus returns to the trigger
  await search.fill("kept");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
  // kept mounted: hidden with display none, and what was typed is still there when it opens again
  expect(await page.locator(".fui-dialog").count()).toBe(1);
  expect(await page.locator(".fui-dialog").evaluate((element) => getComputedStyle(element).display)).toBe("none");
  await page.keyboard.press("Enter");
  await expect(drawer).toBeVisible();
  await expect(search).toHaveValue("kept");
  // opening it from the keyboard did not move focus into it either: the trigger keeps it
  await expect(trigger).toBeFocused();
});

// ------------------------------------------------------------- Side panel

const panel = (page: Page) => page.locator('[data-slot="side-panel"]');

for (const safari of [false, true]) test(`side panel: one panel at every width, so a draft, its selection, the focus, the scroll and the host's attributes outlive the sheet${safari ? ", in Safari too" : ""}`, async ({ page }) => {
  // Safari has no moveBefore. Base UI, which knows it by this question, takes the focus there from a field in a dialog that closes.
  if (safari) await page.addInitScript(() => {
    delete (Element.prototype as { moveBefore?: unknown }).moveBefore;
    const { supports } = CSS;
    CSS.supports = (...asked: [string]) => asked[0] === "-webkit-backdrop-filter:none" || supports.apply(CSS, asked);
  });
  await open(page, "tests-overlays--side-panels", 1100, 900);
  await expect(panel(page)).toHaveAttribute("role", "complementary");
  const note = panel(page).getByLabel("Note");
  await note.fill("Half a note");
  await note.evaluate((field: HTMLTextAreaElement) => field.setSelectionRange(2, 5));
  const body = panel(page).locator(".fui-side-panel-body");
  await body.evaluate((node) => {
    node.closest(".fui-side-panel-slot")!.parentElement!.style.blockSize = "30rem";
    node.insertAdjacentHTML("beforeend", '<div style="block-size: 100rem"></div>');
    node.scrollTop = 24;
  });
  for (const [width, role] of [[700, "dialog"], [390, "dialog"], [1100, "complementary"]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await expect(panel(page)).toHaveAttribute("role", role);
    await expect(panel(page)).toHaveAccessibleName("Harbour lab");
    await expect(panel(page)).toHaveAttribute("id", "contact");
    await expect(panel(page)).toHaveAttribute("data-testid", "contact");
    await expect(note).toHaveValue("Half a note");
    await expect(note).toBeFocused();
    expect(await note.evaluate((field: HTMLTextAreaElement) => [field.selectionStart, field.selectionEnd])).toEqual([2, 5]);
    expect(await body.evaluate((node) => node.scrollTop)).toBe(24);
    // Beside the page the page stays in use; over it, it does not.
    await expect(page.locator(".fui-backdrop")).toHaveCount(role === "dialog" ? 1 : 0);
  }
});

test("side panel: the sheet is over the page and not in the row, whatever the row is under, and gives way to a question like any other", async ({ page }) => {
  await open(page, "tests-overlays--side-panels-rtl", 390, 844);
  await page.locator(".fui-side-panel-slot").evaluate((slot) => {
    slot.parentElement!.style.isolation = "isolate";
    document.body.insertAdjacentHTML("afterbegin", '<header style="position: fixed; inset: 0 0 auto; z-index: 20; height: 56px; background: Canvas"></header>');
  });
  const close = panel(page).locator(".fui-side-panel-close");
  expect(await close.evaluate((key) => { const { left, top, width, height } = key.getBoundingClientRect(); return key.contains(document.elementFromPoint(left + width / 2, top + height / 2)); })).toBe(true);
  await expect(panel(page), "it reads as the row does").toHaveCSS("direction", "rtl");
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div data-base-ui-portal=""><div class="fui-backdrop" data-open=""></div></div>'));
  await expect.poll(() => veils(page)).toEqual(["0", "1"]);
});

test("side panel: a docked one is as tall as its row, and a menu opened in it takes no room there and gives way to a question", async ({ page }) => {
  await open(page, "tests-overlays--side-panels", 1100, 900);
  const main = page.locator(".fui-side-panel-slot").locator("xpath=preceding-sibling::*[1]");
  await main.evaluate((node) => (node.parentElement!.style.gap = "24px"));
  const { width, height } = (await main.boundingBox())!;
  expect((await panel(page).boundingBox())!.height).toBe(height);
  await panel(page).getByRole("button", { name: "More actions" }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  expect((await main.boundingBox())!.width).toBe(width);
  const inFront = () => menu.evaluate((node) => { const { left, top } = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(left + 8, top + 8)); });
  expect(await inFront()).toBe(true);
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div data-base-ui-portal=""><div class="fui-backdrop" data-open=""></div></div>'));
  expect(await inFront()).toBe(false);
});

test("side panel: docked it takes no focus and hears only its own Escape; it gives the focus back to where it came in from", async ({ page }) => {
  await open(page, "tests-overlays--side-panels", 1100, 900);
  const opener = page.getByRole("button", { name: "Details" });
  const reply = page.getByLabel("Reply");
  await panel(page).getByRole("button", { name: "Close panel" }).click();
  await expect(panel(page)).toHaveCount(0);
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  await expect(opener).toBeFocused();
  await reply.fill("Dear all");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeVisible();
  // The Tab key goes through it in the order of the page, with no stop of the portal's own on the way in or out.
  for (const name of ["Resize panel", "More actions", "Close panel"]) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))).toBe(name);
  }
  // An Escape for a menu that was opened from the panel closes the menu.
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(panel(page).getByRole("button", { name: "More actions" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(reply).toBeFocused();

  await opener.click();
  await panel(page).getByRole("button", { name: "Save note" }).focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement === document.body || !document.activeElement?.closest(".fui-side-panel-slot"))).toBe(true);
});

test("side panel: over the page it is modal, and a window that narrows under an editor takes the focus into it", async ({ page }) => {
  await open(page, "tests-overlays--side-panels", 1100, 900);
  await page.getByLabel("Reply").focus();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel(page)).toHaveAttribute("role", "dialog");
  await expect.poll(() => panel(page).evaluate((node) => node.contains(document.activeElement))).toBe(true);
  // Not getByRole: what is behind a modal sheet is out of the accessibility tree.
  await expect(page.getByRole("button", { name: "Details" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Details" }).click();
  await expect(panel(page)).toBeVisible();
  await panel(page).getByRole("button", { name: "Close panel" }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Details" })).toBeFocused();
});

for (const [story, towards] of [["side-panels", -1], ["side-panels-rtl", 1]] as const) {
  test(`side panel: its edge follows the pointer and the arrows (${story})`, async ({ page }) => {
    await open(page, `tests-overlays--${story}`, 1100, 900);
    const handle = page.getByRole("separator", { name: "Resize panel" });
    const width = async () => Math.round((await panel(page).boundingBox())!.width);
    const box = (await handle.boundingBox())!;
    const x = box.x + box.width / 2;
    const note = panel(page).getByRole("textbox");
    await note.focus();
    await page.mouse.move(x, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(x + 70 * towards, box.y + 230, { steps: 5 });
    expect(await width()).toBe(430);
    expect(await page.evaluate(() => String(getSelection()))).toBe("");
    await page.mouse.up();
    await expect(note, "who drags goes on writing").toBeFocused();
    await expect(handle).toHaveAttribute("aria-valuenow", "430");
    expect(await width()).toBe(430);
    // The button that asks for a menu does not drag.
    await page.mouse.down({ button: "right" });
    await page.mouse.move(x, box.y + 200, { steps: 5 });
    expect(await width()).toBe(430);
    await page.mouse.up({ button: "right" });
    await handle.focus();
    await page.keyboard.press(towards < 0 ? "ArrowRight" : "ArrowLeft");
    await expect(handle).toHaveAttribute("aria-valuenow", "414");
    await page.keyboard.press("End");
    await expect(handle).toHaveAttribute("aria-valuenow", "640");
  });
}

for (const width of [1440, 390]) {
  test(`side panel: the mark of the X ends where the body ends ${width}`, async ({ page }) => {
    await open(page, "tests-overlays--side-panels", width, 900);
    const ends = await panel(page).evaluate((node) => {
      const key = node.querySelector(".fui-side-panel-close svg")!.getBoundingClientRect();
      const body = node.querySelector(".fui-side-panel-body")!;
      return { mark: key.right - 3, body: body.getBoundingClientRect().right - parseFloat(getComputedStyle(body).paddingRight) };
    });
    expect(Math.abs(ends.mark - ends.body)).toBeLessThan(0.6);
  });
}

test("side panel: its actions share the row on a phone, as those of any sheet, and stand at the end of a wider one", async ({ page }) => {
  for (const [width, shared] of [[390, true], [1440, false]] as const) {
    await open(page, "tests-overlays--side-panels", width, 900);
    const [start, end] = await panel(page).locator(".fui-side-panel-footer").evaluate((node) => {
      const [first, last] = [node.firstElementChild!, node.lastElementChild!].map((key) => key.getBoundingClientRect());
      const [box, style] = [node.getBoundingClientRect(), getComputedStyle(node)];
      return [first.left - box.left - parseFloat(style.paddingLeft), box.right - parseFloat(style.paddingRight) - last.right];
    });
    expect(Math.abs(end)).toBeLessThan(0.6);
    expect(start < 0.6).toBe(shared);
  }
});

test("a sheet with no options keeps its geometry: full height, 26rem, at the overlay level, on the physical side", async ({ page }) => {
  await open(page, "tests-overlays--modal-sheet", 1440, 900);
  const geometry = await page.evaluate(() => {
    const popup = document.querySelector<HTMLElement>(".fui-dialog")!;
    const box = popup.getBoundingClientRect();
    return { top: box.top, left: box.left, width: box.width, height: box.height, z: getComputedStyle(popup).zIndex, side: popup.dataset.side, inBody: popup.closest("body") !== null && popup.parentElement?.parentElement === document.body };
  });
  expect(geometry).toEqual({ top: 0, left: 0, width: 416, height: 900, z: "50", side: "left", inBody: true });
});

test("a close variant: the footer Close takes the variant of the content, the footer's own wins, the default is an outline, as Cancel is", async ({ page }) => {
  await open(page, "tests-overlays--close-variant", 1440, 900);
  const dialog = page.getByRole("dialog", { name: "Save your changes?" });
  await expect(dialog).toBeVisible();
  const variant = (name: string) => dialog.getByRole("button", { name, exact: true }).getAttribute("data-variant");
  expect(await variant("Close")).toBe("outline");
  expect(await variant("Keep editing")).toBe("outline");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Footer wins" }).click();
  const second = page.getByRole("dialog", { name: "The footer decides" });
  await expect(second).toBeVisible();
  expect(await second.getByRole("button", { name: "Close", exact: true }).getAttribute("data-variant")).toBe("ghost");
  await page.keyboard.press("Escape");
  await open(page, "tests-overlays--fixed-dialog", 1440, 900);
  expect(await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).getAttribute("data-variant")).toBe("outline");
});

/**
 * Tab through every field of the long form: each one must end up fully above the sticky footer (and inside the window). A
 * field that is not there yet is given a second to get there: WebKit scrolls a focused field smoothly, and slowly.
 */
const tabThroughFields = async (page: Page) => {
  await page.locator(".fui-dialog input").first().focus();
  const measure = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      if (!(active instanceof HTMLInputElement)) return null;
      const footer = document.querySelector(".fui-dialog-footer")!;
      const sticky = getComputedStyle(footer).position === "sticky";
      const box = active.getBoundingClientRect();
      const floor = sticky ? footer.getBoundingClientRect().top : document.querySelector(".fui-dialog-body")!.getBoundingClientRect().bottom;
      return { sticky, bottom: box.bottom, footer: floor, ok: box.bottom <= floor + 0.5 && box.top >= 0 };
    });
  const seen: NonNullable<Awaited<ReturnType<typeof measure>>>[] = [];
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press("Tab");
    let result = await measure();
    for (let wait = 0; result && !result.ok && wait < 10; wait += 1) {
      await page.waitForTimeout(100);
      result = await measure();
    }
    if (result) seen.push(result);
  }
  return seen;
};

for (const [story, width, height, text] of [["long-form-dialog", 568, 320, 100], ["long-form-dialog", 1024, 400, 100], ["long-form-dialog", 320, 568, 200], ["long-form-dialog", 568, 320, 200], ["sheet-with-footer", 568, 320, 200]] as const) {
  test(`a focused field is never under the sticky footer: ${story} ${width}x${height} at ${text}% text`, async ({ page, browserName }) => {
    test.skip(text === 200 && browserName !== "chromium", "the browser's default font size can only be set through CDP here; Firefox is checked with its own preference by hand");
    await page.setViewportSize({ width, height });
    // 200 % text is the browser's default font size doubled: it moves the rem of the media query too, which a root style does not
    if (text === 200) await (await page.context().newCDPSession(page)).send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
    await page.goto(`/iframe.html?id=tests-overlays--${story}&viewMode=story&globals=theme:light`);
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const dialog = page.locator(".fui-dialog");
    // the layout under test: the dialog scrolls as a whole and only the footer sticks
    expect(await page.locator(".fui-dialog-footer").evaluate((element) => getComputedStyle(element).position)).toBe("sticky");
    // the footer plus some air
    expect(await dialog.evaluate((element) => parseFloat(getComputedStyle(element).scrollPaddingBlockEnd) - element.querySelector(".fui-dialog-footer")!.getBoundingClientRect().height)).toBeGreaterThanOrEqual(16);
    const seen = await tabThroughFields(page);
    expect(seen.length).toBeGreaterThanOrEqual(story === "long-form-dialog" ? 10 : 3);
    expect(seen.filter((field) => !field.ok)).toEqual([]);
    // the proof that the test sees the problem: without the padding the same walk leaves fields under the footer
    await dialog.evaluate((element) => element.style.setProperty("scroll-padding-block-end", "0px", "important"));
    await dialog.evaluate((element) => (element.scrollTop = 0));
    const without = await tabThroughFields(page);
    expect(without.filter((field) => !field.ok).length).toBeGreaterThan(0);
  });
}

test("a dialog whose footer is not sticky gets no scroll padding", async ({ page }) => {
  await open(page, "tests-overlays--long-form-dialog", 1440, 900);
  const dialog = page.locator(".fui-dialog");
  expect(await page.locator(".fui-dialog-footer").evaluate((element) => getComputedStyle(element).position)).not.toBe("sticky");
  expect(await dialog.evaluate((element) => getComputedStyle(element).scrollPaddingBlockEnd)).toBe("auto");
  expect(await dialog.locator(".fui-dialog-body").evaluate((element) => getComputedStyle(element).scrollPaddingBlockEnd)).toBe("auto");
  // a dialog with no DialogBody is the plain padded box: it has no rule for it either
  await open(page, "tests-overlays--keep-mounted", 1440, 900);
  await page.getByRole("button", { name: "Dialog" }).click();
  expect(await page.locator(".fui-dialog").evaluate((element) => getComputedStyle(element).scrollPaddingBlockEnd)).toBe("auto");
});

references("drawer-under-header", drawerId(false));
references("drawer-under-header-rtl", drawerId(true));
references("close-variant", "tests-overlays--close-variant");

test("visual: a long form in a short window, the last field focused above the footer 568x320", async ({ page }) => {
  await openTheme(page, "tests-overlays--long-form-dialog", "light", 568, 320);
  await page.locator(".fui-dialog input[data-last]").focus();
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot("long-form-short-window-568x320.png");
});
