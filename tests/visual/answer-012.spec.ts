// The pieces of an answer in a real browser: its callouts and its sources, a sent message edited in place, and a stamp in the
// reader's own zone. The clock is fixed so the stamps read the same on every run, and the pictures are the six references of the
// bench.
import { expect, test, type Page } from "@playwright/test";
import { references } from "./references";

const BENCH = "/iframe.html?id=tests-answer-0-12--pieces&viewMode=story";
const HYDRATION = "/iframe.html?id=tests-answer-0-12--stamp-hydration&viewMode=story";
// The bench draws its stamps from this instant: 03:31 UTC is 04:31 in Madrid, and three days back is another day.
const NOW = "2026-11-10T03:31:00Z";

async function open(page: Page, theme = "light", story = BENCH) {
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(`${story}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const block = (page: Page, title: string) => page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).last();

/** The environment's system colours, read from a probe that is not itself forced. */
async function palette(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.forcedColorAdjust = "none";
    document.body.append(probe);
    const out: Record<string, string> = {};
    for (const name of ["Canvas", "CanvasText", "Highlight", "GrayText"]) {
      probe.style.backgroundColor = name;
      out[name] = getComputedStyle(probe).backgroundColor;
    }
    probe.remove();
    return out;
  });
}

references("answer-012", "tests-answer-0-12--pieces", { now: NOW });

// --- callouts ---------------------------------------------------------------------------------------------------------

test("each callout is a note named by its title, and a kind of its own", async ({ page }) => {
  await open(page);
  const kinds = block(page, "Each kind of note").locator(".fui-callout");
  await expect(kinds).toHaveCount(9);
  const names = ["Note", "Tip", "Important", "Warning", "Caution", "Example", "Definition", "Summary", "Check yourself"];
  for (const [index, name] of names.entries()) {
    const callout = kinds.nth(index);
    await expect(callout).toHaveAttribute("role", "note");
    await expect(callout).toHaveAccessibleName(name);
    await expect(callout.locator(".fui-callout-title")).toHaveText(name);
  }
  await expect(kinds.nth(3)).toHaveAttribute("data-kind", "warning");
  await expect(kinds.nth(4)).toHaveAttribute("data-kind", "caution");
  // One plate and one ink for the words: only the mark tells a warning from a note by its colour, and there is no edge.
  const look = (index: number) =>
    kinds.nth(index).evaluate((node) => {
      const { backgroundColor, borderInlineStartWidth, boxShadow } = getComputedStyle(node);
      const ink = (part: string) => getComputedStyle(node.querySelector(part)!).color;
      return { plate: { backgroundColor, borderInlineStartWidth, boxShadow, title: ink(".fui-callout-title"), words: ink("p:not([class])") }, mark: ink(".fui-callout-icon svg") };
    });
  const [note, warning, caution, example] = [await look(0), await look(3), await look(4), await look(5)];
  expect(warning.plate).toEqual(note.plate);
  expect(caution.plate).toEqual(note.plate);
  expect(note.plate).toMatchObject({ borderInlineStartWidth: "0px", boxShadow: "none" });
  expect(note.plate.title).toBe(note.plate.words);
  expect(new Set([note.mark, warning.mark, caution.mark]).size).toBe(3);
  expect(example.mark).toBe(note.mark);
});

test("a title of your own names it, and the words inside keep the answer's own type", async ({ page }) => {
  await open(page);
  const own = block(page, "Titles, and what goes inside");
  const titled = own.locator(".fui-callout").first();
  await expect(titled).toHaveAccessibleName("Start from the units");
  const list = own.locator(".fui-callout").nth(1);
  await expect(list.getByRole("list")).toBeVisible();
  await expect(list.locator("code")).toHaveText("spanreed doctor");
  await expect(list.locator("pre")).toBeVisible();
  // The list keeps its markers and its indent inside the plate.
  const indent = await list.locator("ol").evaluate((node) => Number.parseFloat(getComputedStyle(node).paddingInlineStart));
  expect(indent).toBeGreaterThan(16);
});

test("an Arabic callout mirrors: its mark sits on the right, beside a title of its own or the untranslated word of its kind", async ({ page }) => {
  await open(page);
  for (const [kind, name] of [
    ["tip", "ابدأ من الوحدات"],
    ["warning", "Warning"],
  ] as const) {
    const callout = block(page, "Right to left").locator(`.fui-callout[data-kind="${kind}"]`);
    await expect(callout).toHaveAccessibleName(name);
    const placement = await callout.evaluate((node) => {
      const icon = node.querySelector(".fui-callout-icon")!.getBoundingClientRect();
      const words = node.querySelector(".fui-callout-title > :last-child")!.getBoundingClientRect();
      return { air: icon.left - words.right, edge: node.getBoundingClientRect().right - icon.right };
    });
    expect(placement, kind).toEqual({ air: 8, edge: 16 });
  }
});

test("forced colors give a callout an edge, and its mark the ink of the words", async ({ page }) => {
  await open(page);
  const system = await palette(page);
  await page.emulateMedia({ forcedColors: "active" });
  const warning = block(page, "Each kind of note").locator('.fui-callout[data-kind="warning"]');
  const look = await warning.evaluate((node) => {
    const style = getComputedStyle(node);
    const icon = getComputedStyle(node.querySelector(".fui-callout-icon svg")!);
    return { edge: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`, icon: icon.color };
  });
  expect(look).toEqual({ edge: `solid 1px ${system.CanvasText}`, icon: system.CanvasText });
});

// --- the editor -------------------------------------------------------------------------------------------------------

/** Opens the live editor of the bench from the action row, as a reader does. */
async function openEditor(page: Page) {
  const live = page.getByTestId("edit-live");
  await live.getByRole("button", { name: "Edit" }).click();
  const field = live.getByLabel("Edit message");
  await expect(field).toBeFocused();
  return { live, field };
}

test("in a list of sources a long title gives way before an address, and a short one leaves it whole", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/iframe.html?id=tests-ai-chat--citations-and-sources&viewMode=story");
  await expect(page.locator(".fui-source-card").first()).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
  const cut = (part: string) => page.locator(part).evaluateAll((all) => all.map((node) => node.scrollWidth > node.clientWidth));
  expect(await cut(".fui-source-meta")).toEqual([false, false, false, false, false]);
  expect(await cut(".fui-source-title")).toEqual([false, false, false, true, false]);
});

test("the caret of an answer follows its last word while a dialog hides the page from a screen reader", async ({ page }) => {
  await page.goto("/iframe.html?id=tests-ai-chat--messages&viewMode=story");
  const answer = page.locator(".fui-chat-message[data-streaming]").filter({ hasText: "in that order" });
  await expect(answer).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#storybook-root").evaluate((root) => root.setAttribute("aria-hidden", "true"));
  await answer.locator("p").evaluate((node) => node.append(" again"));
  const gap = () =>
    answer.evaluate((node) => {
      const words = document.createRange();
      words.selectNodeContents(node.querySelector("p")!);
      return node.querySelector(".fui-stream-caret")!.getBoundingClientRect().left - words.getBoundingClientRect().right;
    });
  await expect.poll(gap).toBeCloseTo(2, 0);
});

test("the editor takes focus with the caret at the end of the message", async ({ page }) => {
  await open(page);
  const { field } = await openEditor(page);
  const caret = await field.evaluate((node: HTMLTextAreaElement) => ({ start: node.selectionStart, end: node.selectionEnd, length: node.value.length }));
  expect(caret).toEqual({ start: caret.length, end: caret.length, length: caret.length });
  expect(caret.length).toBeGreaterThan(0);
});

test("Enter adds a line and sends nothing; Ctrl with Enter sends once, and a second press while it waits is ignored", async ({ page }) => {
  await open(page);
  const { live, field } = await openEditor(page);
  const calls = page.getByTestId("editing-calls");
  await expect(calls).toHaveText("0");
  await field.press("End");
  await page.keyboard.type(" And to billing.");
  await field.press("Enter");
  await expect(field).toHaveValue(/And to billing\.\n$/);
  await expect(calls).toHaveText("0");
  await field.press("Control+Enter");
  // The key is busy and the field holds still while the host sends.
  await expect(live.locator("form")).toHaveAttribute("aria-busy", "true");
  await expect(field).toHaveAttribute("readonly", "");
  await field.press("Control+Enter");
  await expect(live.locator("form")).toHaveCount(0);
  await expect(calls).toHaveText("1");
  await expect(page.getByTestId("edit-live").locator(".fui-chat-message")).toHaveCount(2);
  // The thread came back to the key that opened the editor.
  await expect(page.getByTestId("edit-live").getByRole("button", { name: "Edit" })).toBeFocused();
});

test("a key pressed while an input method is composing never sends", async ({ page }) => {
  await open(page);
  const { live, field } = await openEditor(page);
  await field.press("End");
  await page.keyboard.type(" 16:00");
  await field.evaluate((node) => {
    for (const key of ["Enter", "Enter"]) {
      const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ctrlKey: key === "Enter", key });
      Object.defineProperty(event, "isComposing", { value: true });
      node.dispatchEvent(event);
    }
  });
  await page.waitForTimeout(900);
  await expect(live.locator("form")).toHaveCount(1);
  await expect(page.getByTestId("editing-calls")).toHaveText("0");
});

test("Escape cancels, and the key that opened the editor takes the focus back", async ({ page }) => {
  await open(page);
  const { live, field } = await openEditor(page);
  await field.press("End");
  await page.keyboard.type(" Never mind.");
  await field.press("Escape");
  await expect(live.locator("form")).toHaveCount(0);
  const edit = page.getByTestId("edit-live").getByRole("button", { name: "Edit" });
  await expect(edit).toBeFocused();
  // Nothing was sent and the message is the one that was there.
  await expect(page.getByTestId("editing-calls")).toHaveText("0");
  await expect(page.getByTestId("edit-live").locator(".fui-chat-message")).toHaveCount(1);
});

test("an unchanged or empty draft cannot be sent, and the hint says why in words", async ({ page }) => {
  await open(page);
  const editor = page.getByTestId("edit-hint");
  const field = editor.getByLabel("Edit message");
  const send = editor.getByRole("button", { name: "Save and send" });
  const hint = editor.locator(".fui-editable-message-hint");
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await expect(send).not.toHaveAttribute("disabled", /.*/);
  await expect(hint).toHaveText("Sending this replaces what came after it. Change the message to send it.");
  await expect(field).toHaveAttribute("aria-describedby", (await hint.getAttribute("id"))!);
  await field.fill("   ");
  await expect(hint).toHaveText("Sending this replaces what came after it. Type a message to send.");
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await field.fill("Send the invoice to Ana before noon.");
  await expect(hint).toHaveText("Sending this replaces what came after it.");
  await expect(send).toBeEnabled();
  // The key keeps the focus when it cannot be pressed any more.
  await send.focus();
  await field.evaluate((node: HTMLTextAreaElement) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, "");
    node.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await expect(send).toBeFocused();
  // Pressed anyway, it sends nothing and leaves the editor where it is.
  const live = page.getByTestId("edit-live");
  await live.getByRole("button", { name: "Edit" }).click();
  await live.getByRole("button", { name: "Save and send" }).dispatchEvent("click");
  await page.waitForTimeout(400);
  await expect(page.getByTestId("editing-calls")).toHaveText("0");
  await expect(live.locator("form")).toHaveCount(1);
});

test("a refused send says why, keeps the draft, and the field stays usable", async ({ page }) => {
  await open(page);
  const editor = page.getByTestId("edit-idle");
  const field = editor.getByLabel("Edit message");
  await field.fill("Send the invoice to Ana before noon, and copy billing.");
  await editor.getByRole("button", { name: "Save and send" }).click();
  const alert = editor.getByRole("alert");
  await expect(alert).toHaveText("The thread is read only until the sync ends.");
  await expect(field).toHaveValue("Send the invoice to Ana before noon, and copy billing.");
  // The draft is still there to fix, and the editor did not close.
  await expect(editor.locator("form")).toHaveCount(1);
  await field.press("End");
  await page.keyboard.type(" Lettable later.");
  await expect(field).toHaveValue(/Lettable later\.$/);
});

test("a host's own failure is shown the same way, and pending locks the field", async ({ page }) => {
  await open(page);
  const failed = page.getByTestId("edit-error");
  await expect(failed.getByRole("alert")).toHaveText("The message was not saved: the thread is read only until the sync ends.");
  const pending = page.getByTestId("edit-pending");
  await expect(pending.locator("form")).toHaveAttribute("aria-busy", "true");
  await expect(pending.getByLabel("Edit message")).toHaveAttribute("readonly", "");
  await expect(pending.getByRole("button", { name: "Save and send" })).toHaveAttribute("aria-busy", "true");
  await expect(pending.locator(".fui-editable-message-hint")).toHaveText("Sending your message.");
});

test("the editor stands where the bubble stood: at the reader's edge, with its first line at the same height", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const read = (selector: string) =>
    page.locator(selector).first().evaluate((node) => {
      const words = node.querySelector("textarea") ?? node;
      const box = node.getBoundingClientRect();
      const inset = (side: "Top" | "Left") => Number.parseFloat(getComputedStyle(node)[`border${side}Width`]) + Number.parseFloat(getComputedStyle(words)[`padding${side}`]);
      return { right: box.right, width: box.width, top: inset("Top"), left: inset("Left"), line: Math.round(Number.parseFloat(getComputedStyle(words).lineHeight)) };
    });
  const bubble = await read('.fui-chat-message[data-role="user"] > .fui-chat-message-body');
  const editor = await read(".fui-editable-message");
  expect(editor).toEqual({ ...bubble, width: 576 });
  // What is under the words starts where they do.
  const words = (await page.locator(".fui-editable-message").first().boundingBox())!.x + editor.left;
  const hint = page.locator(".fui-editable-message-hint").first();
  expect(await hint.evaluate((node) => node.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(node).paddingLeft))).toBeCloseTo(words, 1);
  const failure = page.getByTestId("edit-error").getByRole("alert").locator("svg");
  expect((await failure.boundingBox())!.x).toBeCloseTo(words, 1);
});

test("on a phone the two keys of the editor go under the hint together", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const editor = page.getByTestId("edit-hint");
  const box = async (name: string) => (await editor.getByRole("button", { name }).boundingBox())!;
  const [cancel, send] = [await box("Cancel"), await box("Save and send")];
  const hint = (await editor.locator(".fui-editable-message-hint").boundingBox())!;
  expect(cancel.y).toBe(send.y);
  expect(cancel.height).toBe(44);
  expect(cancel.y).toBeGreaterThanOrEqual(hint.y + hint.height);
  expect(send.x).toBeCloseTo(cancel.x + cancel.width + 4, 1);
});

test("on a phone with the text at 200 %, the keys of the editor stay in it and the mark of a failure grows with its words", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.evaluate(() => void (document.documentElement.style.fontSize = "200%"));
  const editor = page.getByTestId("edit-error").locator("form");
  const { x, width } = (await editor.boundingBox())!;
  for (const name of ["Cancel", "Save and send"]) {
    const key = (await editor.getByRole("button", { name }).boundingBox())!;
    expect(key.x, name).toBeGreaterThanOrEqual(x);
    expect(key.x + key.width, name).toBeLessThanOrEqual(x + width);
  }
  expect((await editor.getByRole("alert").locator("svg").boundingBox())!.width).toBe(32);
});

test("on a phone with the text at 200 %, the keys of an answer take a second line before they leave the page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/iframe.html?id=tests-ai-chat--messages&viewMode=story");
  const row = page.locator('.fui-chat-message[data-role="assistant"] > .fui-message-actions').first();
  await expect(row).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => void (document.documentElement.style.fontSize = "200%"));
  const end = await row.evaluate((node) => {
    for (let more = 0; more < 3; more++) node.prepend(node.firstElementChild!.cloneNode(true));
    return Math.max(...[...node.children].map((key) => key.getBoundingClientRect().right));
  });
  expect(end).toBeLessThanOrEqual(390);
});

// --- the stamp --------------------------------------------------------------------------------------------------------

test("a stamp in a zone the host fixed says today, another day, and the whole date", async ({ page }) => {
  await open(page);
  const stamps = block(page, "When it was sent").locator("time");
  await expect(stamps).toHaveCount(4);
  await expect(stamps.nth(0)).toHaveText("03:51");
  await expect(stamps.nth(1)).toHaveText("7 Nov, 04:31");
  await expect(stamps.nth(2)).toHaveText("10 Nov 2026, 03:51");
  await expect(stamps.nth(3)).toHaveText("03:51");
  // The whole date and time is the tooltip, never an extra line.
  await expect(stamps.nth(0)).toHaveAttribute("title", /03:51/);
  // A zone the host fixed is the same on the server and in the browser: it is never hidden.
  await expect(stamps.nth(0)).not.toHaveAttribute("aria-hidden", /.*/);
  expect(await stamps.nth(0).evaluate((node) => getComputedStyle(node).visibility)).toBe("visible");
});

test.describe("a reader in Tokyo", () => {
  test.use({ timezoneId: "Asia/Tokyo", locale: "ja-JP" });

  test("the stand-in is hidden and of the same size, and hydration shows Tokyo time without a mismatch or a shift", async ({ page }) => {
    const complaints: string[] = [];
    page.on("console", (message) => {
      if (/hydrat|did not match|didn't match/i.test(message.text())) complaints.push(message.text());
    });
    await open(page, "light", HYDRATION);
    const report = page.getByTestId("stamp-hydration");
    await expect(report).not.toHaveText("measuring");
    type Box = { text: string; width: number; height: number; hidden: boolean; title: string | null; ariaHidden: boolean };
    const { before, after, afterTop, errors } = JSON.parse((await report.textContent())!) as {
      before: Box;
      after: Box;
      afterTop: [number, number];
      errors: string[];
    };
    // The server sent the instant in UTC, hidden, with no tooltip to read the server's zone from.
    expect(before).toMatchObject({ text: "02:00", hidden: true, ariaHidden: true, title: null });
    // The reader sees their own zone, in their own format: 02:00 UTC is 11:00 in Tokyo.
    expect(after).toMatchObject({ text: "11:00", hidden: false, ariaHidden: false });
    expect(after.title).toMatch(/11:00/);
    expect(Math.abs(after.width - before.width)).toBeLessThan(0.5);
    expect(Math.abs(after.height - before.height)).toBeLessThan(0.5);
    expect(Math.abs(afterTop[1] - afterTop[0])).toBeLessThan(0.5);
    expect(errors).toEqual([]);
    expect(complaints).toEqual([]);
    // And on the live page.
    const live = page.getByTestId("stamp-row").locator("time");
    await expect(live).toHaveText("11:00");
    await expect(live).toBeVisible();
    await expect(live).toHaveAttribute("datetime", "2026-11-10T02:00:00.000Z");
  });
});
