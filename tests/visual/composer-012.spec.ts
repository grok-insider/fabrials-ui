// The composer in a real browser: what Enter does, uploads a fake uploader holds in its hand, the drop overlay, a key that picks a
// value, and a key that reads an answer aloud with a synthetic tone. Nothing leaves the page and nothing is heard.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { audit, references } from "./references";

const PIECES = "/iframe.html?id=tests-composer-0-12--pieces&viewMode=story";
const PAGE = "/iframe.html?id=agents-use-attachments--overview&viewMode=story";
const OPEN = "/iframe.html?id=tests-composer-0-12--open&viewMode=story";
const STATES = "/iframe.html?id=tests-ai-chat--composer&viewMode=story";

// `window.__composerBench` (what the uploader was asked, and what can be done to a held upload) is declared by the story.

async function open(page: Page, theme = "light", url = PIECES) {
  await page.goto(`${url}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root").getByRole("heading").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const block = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).last();
const bench = (page: Page) =>
  page.evaluate(() => {
    const state = window.__composerBench!;
    return { calls: [...state.calls], inFlight: state.inFlight, most: state.most, aborted: [...state.aborted], held: state.held.map((file) => file.name), auto: state.auto };
  });
const png = (name: string) => ({ name, mimeType: "image/png", buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]) });
const text = (name = "notes.txt") => ({ name, mimeType: "text/plain", buffer: Buffer.from("The harbour opens at nine.") });

references("composer-012", "tests-composer-0-12--pieces", {
  // The pictures of the files are data URLs: they are there before the picture is taken.
  prepare: (page) => expect.poll(() => page.evaluate(() => [...document.querySelectorAll("img")].every((image) => image.complete))).toBe(true),
});

for (const [theme, width] of [
  ["light", 1440],
  ["dark", 390],
] as const) {
  test(`composer 0.12 open list ${theme} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await open(page, theme, OPEN);
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    await expect(list.getByRole("option")).toHaveCount(3);
    const result = await audit(page);
    expect(result.violations).toEqual([]);
    await expect(page).toHaveScreenshot(`composer-012-open-${theme}-${width}.png`, { fullPage: true });
  });
}

/** What is typed in the bench's first composer, and what it says it sent. */
const states = (page: Page) => {
  const composer = page.locator(".fui-composer").first();
  return { composer, field: composer.getByRole("textbox"), sent: page.locator(".fb-muted").first() };
};
const styleOf = (target: Locator, properties: string[]) =>
  target.evaluate((node, names) => Object.fromEntries(names.map((name) => [name, getComputedStyle(node).getPropertyValue(name)])), properties);

test("with a mouse Enter sends and Shift+Enter writes a line, and Ctrl or Cmd with Enter sends", async ({ page }) => {
  await open(page, "light", STATES);
  const { composer, field, sent } = states(page);
  await expect(field).toHaveAttribute("enterkeyhint", "send");
  await field.fill("One");
  await field.press("Shift+Enter");
  await expect(field).toHaveValue("One\n");
  await field.press("Enter");
  await expect(sent).toHaveText("Sent: One");
  for (const chord of ["Control+Enter", "Meta+Enter"]) {
    await composer.getByRole("button", { name: "Stop" }).click();
    await field.fill(chord);
    await field.press(chord);
    await expect(sent).toContainText(chord);
  }
});

test("the Enter that ends a composition stays with the input method, also where it comes after it", async ({ page }) => {
  await open(page, "light", STATES);
  const { field } = states(page);
  await field.fill("にほん");
  await field.evaluate((node) => {
    const press = (init: KeyboardEventInit) => node.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init }));
    node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    press({ isComposing: true });
    node.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    press({ keyCode: 229 });
  });
  await expect(field).toHaveValue("にほん");
  await expect(page.locator(".fb-muted")).toHaveCount(0);
});

test("a Backspace that empties the field stops there, and the next one takes the last file", async ({ page }) => {
  await open(page, "light", STATES);
  const { composer, field } = states(page);
  await field.fill("ab");
  // Held down: the browser repeats it.
  for (let press = 0; press < 5; press += 1) await page.keyboard.down("Backspace");
  await page.keyboard.up("Backspace");
  await expect(field).toHaveValue("");
  await expect(composer.locator(".fui-attachment")).toHaveCount(2);
  await field.press("Backspace");
  await expect(composer.locator(".fui-attachment")).toHaveCount(1);
});

test("Send and Stop pressed from the keyboard give the focus back to the field", async ({ page }) => {
  await open(page, "light", STATES);
  const { composer, field, sent } = states(page);
  await field.fill("Hello");
  await field.press("Tab");
  for (let step = 0; step < 6 && !(await composer.getByRole("button", { name: "Send message" }).evaluate((node) => node === document.activeElement)); step += 1) await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(sent).toHaveText("Sent: Hello");
  await expect(field).toBeFocused();
  const stop = composer.getByRole("button", { name: "Stop" });
  await stop.focus();
  await page.keyboard.press("Space");
  await expect(stop).toHaveCount(0);
  await expect(field).toBeFocused();
});

test("with the focus only the edge of the composer answers, and nothing in it moves", async ({ page }) => {
  await open(page, "light", STATES);
  const { composer, field } = states(page);
  await page.mouse.move(0, 0);
  const look = ["background-color", "border-top-color", "box-shadow", "outline-style"];
  const rest = await styleOf(composer, look);
  const box = await composer.boundingBox();
  await field.focus();
  await expect.poll(async () => (await styleOf(composer, look))["border-top-color"]).not.toBe(rest["border-top-color"]);
  expect(await styleOf(composer, ["background-color", "box-shadow", "outline-style"])).toEqual({ "background-color": rest["background-color"], "box-shadow": "none", "outline-style": "none" });
  expect(await composer.boundingBox()).toEqual(box);
  // A key that cannot send is whole: a fill and a muted mark.
  expect(await styleOf(composer.locator(".fui-composer-send"), ["opacity"])).toEqual({ opacity: "1" });
  // The mark of the first key stands under the first letter.
  const start = (selector: string, inset = 0) => composer.locator(selector).first().evaluate((node, add) => node.getBoundingClientRect().left + add, inset);
  expect(await start(".fui-composer-tools svg")).toBeCloseTo(await start(".fui-composer-input", 16), 1);
});

test("a word wider than a phone breaks in the composer, on a key and in its foot", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "light", STATES);
  const wider = await page.locator(".fui-composer").evaluateAll((all) =>
    all.filter((composer) => {
      for (const part of composer.querySelectorAll('.fui-composer-pill[aria-pressed], .fui-composer-footer'))
        part.lastChild!.textContent = "Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz";
      return composer.scrollWidth > (composer as HTMLElement).offsetWidth;
    }).length,
  );
  expect(wider).toBe(0);
});

test("on the composer's own page it takes the width of its place, in the middle", async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "light", "/iframe.html?id=agents-composer--overview&viewMode=story");
    const stage = (await page.locator(".sb-preview-stage").boundingBox())!;
    const composer = (await page.locator(".sb-preview-stage .fui-composer").boundingBox())!;
    expect(composer.width, `${width} px`).toBeGreaterThan(Math.min(560, stage.width - 64));
    expect(composer.x + composer.width / 2, `${width} px`).toBeCloseTo(stage.x + stage.width / 2, 0);
  }
});

test("the page that explains uploads works: a composer restored with files uploads them by itself", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await open(page, "light", PAGE);
  await expect(page.locator('[data-slot="report"]').last()).toHaveText("2 files, all done.", { timeout: 15_000 });
  expect(errors).toEqual([]);
});

test("files chosen through the hidden input go up one after another, three at a time, with their ring counting", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  const input = live.locator('input[type="file"]');
  await expect(input).toHaveCount(1);
  await input.setInputFiles([png("harbour.png"), png("scan.png"), text(), png("plan.png"), png("chart.png")]);
  await expect(live.locator(".fui-attachment")).toHaveCount(5);
  // The fake uploader was asked for three, and no more: the queue waits for a slot.
  await expect.poll(async () => (await bench(page)).calls.length).toBe(3);
  let state = await bench(page);
  expect(state.most).toBe(3);
  expect(state.auto).toBe(false);
  expect(state.held.sort()).toEqual(["harbour.png", "notes.txt", "scan.png"]);
  // A queued file is busy without a number; the first one to report draws a ring and counts.
  const busy = live.locator(".fui-attachment").first();
  await expect(busy).toHaveAttribute("aria-busy", "true");
  await expect(busy.locator(".fui-spinner")).toHaveCount(1);
  await page.evaluate(() => window.__composerBench!.progress("harbour.png", 0.36));
  const ring = live.getByRole("progressbar", { name: "Uploading harbour.png" });
  await expect(ring).toHaveAttribute("aria-valuenow", "36");
  await expect(ring).toHaveText("36%");
  await expect(busy.locator(".fui-spinner")).toHaveCount(0);
  await page.evaluate(() => window.__composerBench!.progress("harbour.png", 0.9));
  await expect(live.getByRole("progressbar", { name: "Uploading harbour.png" })).toHaveAttribute("aria-valuenow", "90");
  // Letting one go starts the fourth: the count stays at three.
  await page.evaluate(() => window.__composerBench!.release("harbour.png"));
  await expect.poll(async () => (await bench(page)).calls.length).toBe(4);
  state = await bench(page);
  expect(state.most).toBe(3);
  await expect(live.locator('.fui-attachment[data-status="ready"]')).toHaveCount(1);
});

test("a file removed while it uploads is given up, and the answer that comes late does not bring it back", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  await live.locator('input[type="file"]').setInputFiles([png("harbour.png"), png("scan.png")]);
  await expect(live.locator(".fui-attachment")).toHaveCount(2);
  await live.getByRole("button", { name: "Remove harbour.png" }).click();
  await expect(live.locator(".fui-attachment")).toHaveCount(1);
  await expect.poll(async () => (await bench(page)).aborted).toEqual(["harbour.png"]);
  // The uploader resolves the file it was given up on: the composer does not take it back.
  await page.evaluate(() => window.__composerBench!.release("harbour.png"));
  await page.waitForTimeout(300);
  await expect(live.locator(".fui-attachment")).toHaveCount(1);
  await expect(live.getByRole("button", { name: "Remove harbour.png" })).toHaveCount(0);
  await expect(live.locator('[data-slot="waited"]')).toHaveText("Nothing has been sent.");
});

test("a failed upload says why, and its retry asks the uploader again", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  await live.locator('input[type="file"]').setInputFiles([png("scan.png")]);
  await expect.poll(async () => (await bench(page)).held).toEqual(["scan.png"]);
  await page.evaluate(() => window.__composerBench!.fail("scan.png", "The token expired."));
  await expect(live.locator('[data-slot="failed"]')).toHaveText("scan.png: The token expired.");
  await expect(live.locator('[data-slot="failed"]')).toHaveAttribute("role", "alert");
  // A tile has no room for a reason: the one that failed is a chip, with its name and why.
  const chip = live.locator('.fui-attachment[data-status="error"]');
  await expect(chip).toHaveCount(1);
  await expect(chip).toHaveAttribute("data-variant", "inline");
  await expect(chip.locator(".fui-attachment-name")).toHaveText("scan.png");
  await expect(chip.getByRole("alert")).toHaveText("The token expired.");
  const retry = live.getByRole("button", { name: "Retry scan.png" });
  await expect(retry).toBeVisible();
  await retry.click();
  await expect.poll(async () => (await bench(page)).calls).toEqual(["scan.png", "scan.png"]);
  await expect(live.locator('.fui-attachment[data-status="error"]')).toHaveCount(0);
  await expect(live.locator('[data-slot="failed"]')).toHaveText("");
});

test("a refused file is reported with its reason, and the ones that fit still go up", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  await live.locator('input[type="file"]').setInputFiles([png("harbour.png"), { name: "report.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7") }]);
  await expect(live.locator('[data-slot="rejected"]')).toHaveText("report.pdf: that kind of file is not accepted.");
  await expect(live.locator(".fui-attachment")).toHaveCount(1);
  await expect.poll(async () => (await bench(page)).calls).toEqual(["harbour.png"]);
});

test("the same file can be picked twice, because the input is emptied after each pick", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  const input = live.locator('input[type="file"]');
  await input.setInputFiles([png("harbour.png")]);
  await expect(live.locator(".fui-attachment")).toHaveCount(1);
  await input.setInputFiles([png("harbour.png")]);
  await expect(live.locator(".fui-attachment")).toHaveCount(2);
  await expect.poll(async () => (await bench(page)).calls).toEqual(["harbour.png", "harbour.png"]);
  await expect(input).toHaveJSProperty("value", "");
});

test("the attach key opens the picker, and Backspace in an empty composer drops the last file", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), live.getByRole("button", { name: "Attach files" }).click()]);
  await chooser.setFiles([png("picked.png"), text("picked.txt")]);
  await expect(live.locator(".fui-attachment")).toHaveCount(2);
  // The files go in the order they were handed over, and the last one is the one Backspace takes.
  await live.getByRole("textbox", { name: "Message" }).focus();
  await page.keyboard.press("Backspace");
  await expect(live.locator(".fui-attachment")).toHaveCount(1);
  await expect(live.getByRole("button", { name: "Remove picked.png" })).toHaveCount(1);
  await expect(live.getByRole("button", { name: "Remove picked.txt" })).toHaveCount(0);
});

test("sending waits for the files there are: one added while it waits goes with the next message", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  const input = live.locator('input[type="file"]');
  await input.setInputFiles([png("harbour.png")]);
  await live.getByRole("textbox", { name: "Message" }).fill("Compare these");
  await live.getByRole("button", { name: "Send message" }).click();
  await expect(live.locator('[data-slot="waited"]')).toHaveText("Waiting for the uploads…");
  // A second file arrives while the first is still going: it is not part of this message.
  await input.setInputFiles([png("plan.png")]);
  await page.evaluate(() => window.__composerBench!.release("harbour.png"));
  await expect(live.locator('[data-slot="waited"]')).toHaveText("Sent “Compare these” with 1 file: harbour.png.");
  await expect(live.locator(".fui-attachment")).toHaveCount(1);
  await expect(live.getByRole("button", { name: "Remove plan.png" })).toHaveCount(1);
});

test("a pasted screenshot and a file dropped on the page both land in the composer", async ({ page }) => {
  await open(page);
  const live = block(page, "A composer that uploads");
  await page.evaluate(() => {
    const area = document.querySelector<HTMLTextAreaElement>("#storybook-root .fui-composer-input")!;
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([1, 2, 3])], "screenshot.png", { type: "image/png" }));
    area.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
  });
  await expect(live.locator(".fui-attachment")).toHaveCount(1);
  await expect(live.getByRole("button", { name: "Remove screenshot.png" })).toHaveCount(1);

  // A drag of files shows the panel over the composer, and the drop adds them.
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([1, 2, 3])], "dropped.png", { type: "image/png" }));
    document.body.dispatchEvent(new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  const panel = live.locator(".fui-drop-overlay-panel");
  await expect(panel).toHaveAttribute("aria-hidden", "false");
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("Drop files to attach");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([1, 2, 3])], "dropped.png", { type: "image/png" }));
    document.body.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  await expect(live.locator(".fui-attachment")).toHaveCount(2);
  await expect(panel).toHaveAttribute("aria-hidden", "true");

  // A drag of text is not a drag of files: nothing is offered, and nothing is taken.
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "a paragraph someone dragged in");
    document.body.dispatchEvent(new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  await expect(panel).toHaveAttribute("aria-hidden", "true");
  await expect(live.locator(".fui-attachment")).toHaveCount(2);
});

test("the drop panel is announced when it appears, and a drag of the wrong kind says so", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([1])], "report.pdf", { type: "application/pdf" }));
    const area = document.querySelector<HTMLElement>(".fui-drop-overlay")!;
    area.dispatchEvent(new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  const panel = page.locator(".fui-drop-overlay-panel").last();
  await expect(panel).toHaveAttribute("aria-hidden", "false");
  // The live composer accepts pictures and text, so a PDF is refused before it is dropped.
  await expect(block(page, "A composer that uploads").locator(".fui-drop-overlay-panel")).toHaveAttribute("data-refused", "");
  const spoken = page.locator('[data-slot="announcer"][data-live="polite"]');
  await expect(spoken).toHaveText("That kind of file is not accepted");
});

test("over one area, a drag of text is not taken, and files keep the panel up until they leave or are dropped", async ({ page }) => {
  await open(page);
  const area = block(page, "Dropping files").locator(".fui-drop-overlay").nth(1);
  const panel = area.locator(".fui-drop-overlay-panel");
  const child = area.getByText("the conversation");
  /** Sends one event of a drag, and says whether the area took it from the browser. */
  const drag = (type: string, what: "file" | "text" = "file", on = area) =>
    on.evaluate(
      (node, [type, what]) => {
        const data = new DataTransfer();
        if (what === "file") data.items.add(new File([new Uint8Array([1])], "plan.png", { type: "image/png" }));
        else data.setData("text/plain", "a paragraph someone dragged in");
        return !node.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
      },
      [type, what] as const,
    );
  for (const type of ["dragenter", "dragover", "drop"]) expect(await drag(type, "text"), type).toBe(false);
  await expect(panel).toHaveAttribute("aria-hidden", "true");

  expect(await drag("dragenter")).toBe(true);
  await expect(panel).toHaveAttribute("aria-hidden", "false");
  // Into a child: the browser enters it before it leaves the area. A text that leaves is not the files leaving.
  await drag("dragenter", "file", child);
  await drag("dragleave");
  await drag("dragleave", "text", child);
  expect(await drag("dragover", "file", child)).toBe(true);
  await expect(panel).toHaveAttribute("aria-hidden", "false");
  await drag("dragleave", "file", child);
  await expect(panel).toHaveAttribute("aria-hidden", "true");

  await drag("dragenter");
  await expect(panel).toHaveAttribute("aria-hidden", "false");
  expect(await drag("drop")).toBe(true);
  await expect(panel).toHaveAttribute("aria-hidden", "true");
});

test("the key that picks opens with the keyboard, moves with the arrows, tells its new value and keeps focus on Escape", async ({ page }) => {
  await open(page);
  const pill = page.locator("#effort-pill");
  await expect(pill).toHaveAttribute("aria-label", "Reasoning effort: Low");
  await expect(pill).toHaveAttribute("data-state", "off");
  const idle = await pill.evaluate((node) => getComputedStyle(node).backgroundColor);

  // The row a key would act on. It is lit at once and has the focus a frame later, and until then a key still goes to the one that
  // opened the list, where Enter closes it: so each press waits for the focus, and not only for the light.
  const at = async (name: RegExp) => {
    const row = page.getByRole("option", { name });
    await expect(row).toBeFocused();
    await expect(row).toHaveAttribute("data-highlighted", "");
  };

  await pill.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.getByRole("option", { name: /^High/ })).toBeVisible();
  // The list opens on the current value.
  await at(/^Low/);
  await page.keyboard.press("ArrowDown");
  await at(/^Medium/);
  await page.keyboard.press("Enter");
  await expect(pill).toHaveAttribute("aria-label", "Reasoning effort: Medium");
  await expect(pill).toHaveAttribute("data-state", "on");
  await expect(pill).toBeFocused();
  const active = await pill.evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(active).not.toBe(idle);

  // Space opens it again; Escape closes it and leaves the focus where it was.
  await page.keyboard.press("Space");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(pill).toBeFocused();
  await expect(pill).toHaveAttribute("aria-label", "Reasoning effort: Medium");

  // Typing the first letters of an option moves to it, as a select does.
  await page.keyboard.press("ArrowDown");
  await at(/^Medium/);
  await page.keyboard.press("h");
  await at(/^High/);
  await page.keyboard.press("Enter");
  await expect(pill).toHaveAttribute("aria-label", "Reasoning effort: High");

  // The key of a mode that is not the usual one is on from the start.
  const mode = page.locator("#mode-pill");
  await expect(mode).toHaveAttribute("aria-label", "Mode: Tutor");
  await expect(mode).toHaveAttribute("data-state", "on");
});

test("the key of a menu opens it with Enter and closes it with Escape", async ({ page }) => {
  await open(page);
  const more = block(page, "More controls").getByRole("button", { name: "More controls" });
  await more.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "Chat controls" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitemcheckbox", { name: "Search the web" })).toHaveAttribute("aria-checked", "true");
  await expect(menu.getByRole("menuitemradio", { name: "High" })).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(more).toBeFocused();
});

test("a key reads an answer with the host's voices, and a second key stops the first", async ({ page }) => {
  await open(page);
  const voices: string[] = [];
  await page.exposeFunction("__heard", (text: string) => voices.push(text));
  // The name changes while a key reads, so each is found by the answer it belongs to.
  const answer = (text: string) => page.locator(".fui-chat-message").filter({ hasText: text });
  const first = answer("The harbour opens at nine").getByRole("button");
  const second = answer("The orchard is on the north side").getByRole("button");
  await expect(first).toHaveAttribute("aria-label", "Read aloud");
  await expect(page.locator(".fui-message-action[data-reading]")).toHaveCount(2);
  await first.click();
  // Its name is what a press does now. A pressed state beside a name that changes would say the opposite.
  await expect(first).toHaveAttribute("aria-label", "Stop reading");
  await expect(first).not.toHaveAttribute("aria-pressed", /.*/);
  await expect(first).toBeFocused();
  // A second answer, read from its own key, stops the first: one reader at a time on a page.
  await second.click();
  await expect(second).toHaveAttribute("aria-label", "Stop reading");
  await expect(first).toHaveAttribute("aria-label", "Read aloud");
  // The same key stops it.
  await second.click();
  await expect(second).toHaveAttribute("aria-label", "Read aloud");
  expect(voices).toEqual([]);
});

test("forced colors: a key that is on and the drop panel keep a form", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  const result = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.forcedColorAdjust = "none";
    document.body.append(probe);
    const system = (name: string) => {
      probe.style.backgroundColor = name;
      return getComputedStyle(probe).backgroundColor;
    };
    const colours = { Highlight: system("Highlight"), Canvas: system("Canvas"), CanvasText: system("CanvasText") };
    probe.remove();
    const picked = document.querySelector<HTMLElement>("#mode-pill")!;
    const panel = document.querySelector<HTMLElement>(".fui-drop-overlay-panel[data-refused]")!;
    return {
      colours,
      bar: [getComputedStyle(picked, "::after").content, getComputedStyle(picked, "::after").backgroundColor],
      panelEdge: getComputedStyle(panel).borderTopColor,
      panelSurface: getComputedStyle(panel).backgroundColor,
    };
  });
  const { Highlight, Canvas, CanvasText } = result.colours;
  expect(result.bar).toEqual(['""', Highlight]);
  expect(result.panelEdge).toBe(CanvasText);
  expect(result.panelSurface).toBe(Canvas);
});

test("under reduced motion the drop panel does not move", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.querySelector(".fui-drop-overlay-panel")!)
        .transitionDuration.split(",")
        .every((value) => value.trim() === "0s"),
    ),
  ).toBe(true);
  expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
});

test("right to left: the composer's row follows the page and the files are on the correct side", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  const rtl = block(page, "Right to left").locator(".fui-composer");
  const geometry = await rtl.evaluate((node) => {
    const input = node.querySelector(".fui-composer-input")!;
    const send = node.querySelector(".fui-composer-send")!.getBoundingClientRect();
    const tools = node.querySelector(".fui-composer-tools")!.getBoundingClientRect();
    return {
      direction: getComputedStyle(input).direction,
      textAlign: getComputedStyle(input).textAlign,
      toolsAtStart: tools.left < send.left,
      inside: send.right <= node.getBoundingClientRect().right + 0.5,
    };
  });
  expect(geometry).toEqual({ direction: "rtl", textAlign: "start", toolsAtStart: false, inside: true });
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("Enter writes a line, as the keyboard of a phone says, and the send key sends", async ({ page }) => {
    await open(page, "light", STATES);
    const { composer, field, sent } = states(page);
    await expect(field).toHaveAttribute("enterkeyhint", "enter");
    await field.fill("One");
    await field.press("Enter");
    await expect(field).toHaveValue("One\n");
    await expect(page.locator(".fb-muted")).toHaveCount(0);
    await composer.getByRole("button", { name: "Send message" }).tap();
    await expect(sent).toHaveText("Sent: One");
    // A keyboard that is plugged in has Ctrl.
    await composer.getByRole("button", { name: "Stop" }).tap();
    await field.fill("Two");
    await field.press("Control+Enter");
    await expect(sent).toContainText("Two");
  });

  test("a message can be queued with a finger: Stop and Send stand side by side, 44 px each", async ({ page }) => {
    await open(page, "light", STATES);
    const composer = page.locator(".fui-composer").filter({ has: page.getByRole("textbox", { name: "A message that waits its turn" }) });
    const [stop, send] = await Promise.all(["Stop", "Queue message"].map((name) => composer.getByRole("button", { name }).boundingBox()));
    expect([stop!.width, stop!.height, send!.width, send!.height]).toEqual([44, 44, 44, 44]);
    expect(stop!.x + stop!.width).toBeLessThanOrEqual(send!.x);
    expect(stop!.y).toBe(send!.y);
    // With nothing written there is nothing to queue, and the key that would only push the others to a second row is not there.
    const asking = page.locator(".fui-composer").filter({ has: page.getByRole("button", { name: "Stop" }) }).first();
    const height = (await asking.boundingBox())!.height;
    await expect(asking.getByRole("button", { name: "Queue message" })).toHaveCount(0);
    expect(height).toBe((await states(page).composer.boundingBox())!.height);
    // The mark of the first key stands under the first letter here too.
    const first = states(page).composer;
    const [mark, text] = await Promise.all([".fui-composer-tools svg", ".fui-composer-input"].map((selector) => first.locator(selector).first().boundingBox()));
    expect(mark!.x).toBeCloseTo(text!.x + 16, 1);
  });

  test("the keys that pick and that open a menu are 44 px targets, and a narrow composer keeps only the mark", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const sizes = await page.evaluate(() => {
      const boxes = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].map((node) => node.getBoundingClientRect());
      const list = boxes(".fui-composer-select");
      return {
        least: Math.min(...list.map((box) => Math.min(box.width, box.height))),
        iconOnly: boxes(".fui-composer-select").filter((box) => box.width < 60).length,
        menu: Math.min(...boxes(".fui-composer-menu").map((box) => Math.min(box.width, box.height))),
      };
    });
    expect(sizes.least).toBeGreaterThanOrEqual(44);
    expect(sizes.menu).toBeGreaterThanOrEqual(44);
    expect(sizes.iconOnly).toBeGreaterThan(0);
  });

  test("what has an edge stands as far from its side as the send key from the other", async ({ page }) => {
    await open(page);
    const composer = page.locator(".fui-composer").filter({ has: page.getByRole("group", { name: "What the question may look at" }) });
    const [box, choice, send] = await Promise.all([composer, composer.locator(".fui-toggle-group"), composer.locator(".fui-composer-send")].map((part) => part.boundingBox()));
    expect(choice!.x - box!.x).toBeCloseTo(box!.x + box!.width - (send!.x + send!.width), 1);
  });
});
