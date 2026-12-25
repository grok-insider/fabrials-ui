// Every control beside the others in a real browser: one height and one baseline at each size, the names a field gives and the
// path of the keyboard through them, and one look for what is off and for what is wrong. Assertions read state and geometry.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { audit, references } from "./references";

const story = (name: string, theme = "light") => `/iframe.html?id=tests-control-rows--${name}&viewMode=story&globals=theme:${theme}`;

async function open(page: Page, name: string, theme = "light", width = 1440) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto(story(name, theme));
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

for (const name of ["sizes", "off", "wrong", "read-only", "words", "long"]) references(`control-rows-${name}`, `tests-control-rows--${name}`, { ready: "#storybook-root h1" });

for (const [theme, width] of [["light", 390], ["dark", 1440]] as const) {
  test(`the open list of several, ${theme} ${width}`, async ({ page }) => {
    await open(page, "several", theme, width);
    expect((await audit(page)).violations).toEqual([]);
    await expect(page).toHaveScreenshot(`control-rows-several-${theme}-${width}.png`);
  });
}

// --------------------------------------------------------------- one height, one baseline

type Size = "sm" | "default" | "lg";
/** Nothing to read in them, words of another size, or an icon first, which is then the baseline of the box: only their height is compared here. */
const ONLY_HEIGHT = ["IconButton", "Toggles in a group", "ThemeSwitcher", "InputOTP", "ComboboxChips"];

/** The outer box of every control, line by line, with the lines aligned on the baseline of their words. */
const measured = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-row]")].map((row) => {
      Object.assign(row.style, { flexWrap: "nowrap", alignItems: "baseline" });
      const { top: from } = row.getBoundingClientRect();
      const pieces = [...row.querySelectorAll<HTMLElement>("[data-piece]")].map((piece) => {
        const { top, height } = piece.firstElementChild!.getBoundingClientRect();
        return { name: piece.dataset.piece!, top: Math.round((top - from) * 4) / 4, height: Math.round(height * 4) / 4 };
      });
      return { size: row.dataset.row as "sm" | "default" | "lg", pieces };
    }),
  );

async function expectOneLine(page: Page, heights: Record<Size, number>) {
  const rows = await measured(page);
  expect(rows.map((row) => row.pieces.length)).toEqual([9, 11, 9, 11, 9, 11]);
  for (const { size, pieces } of rows) {
    expect(pieces.filter((piece) => piece.height !== heights[size]), `${size}: a control that is not ${heights[size]} px tall`).toEqual([]);
    const spoken = pieces.filter((piece) => !ONLY_HEIGHT.includes(piece.name));
    expect(spoken.filter((piece) => piece.top !== spoken[0]!.top), `${size}: words off the baseline of ${spoken[0]!.name}`).toEqual([]);
  }
  for (const size of ["sm", "default", "lg"] as const)
    expect(await page.locator(`#places-${size}`).evaluate((node) => node.getBoundingClientRect().height), `MultiSelect ${size}`).toBe(heights[size]);
}

for (const [pointer, heights] of [
  ["mouse", { sm: 32, default: 40, lg: 44 }],
  ["finger", { sm: 44, default: 44, lg: 44 }],
] as const) {
  test(`controls of one size are one height with one baseline, under a ${pointer}`, async ({ browser }) => {
    const touch = pointer === "finger";
    const context = await browser.newContext({ hasTouch: touch, isMobile: touch, viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    await page.goto(story("sizes"));
    await expect(page.locator("#storybook-root h1").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(touch);
    for (const dark of [false, true]) {
      await page.evaluate((on) => document.documentElement.classList.toggle("dark", on), dark);
      await expectOneLine(page, heights);
    }
    // A dense page takes a step off the two smaller ones, and off all of them together. A finger keeps its 44 px.
    await page.evaluate(() => document.documentElement.setAttribute("data-density", "compact"));
    await expectOneLine(page, touch ? heights : { sm: 28, default: 32, lg: 44 });
    await context.close();
  });
}

test("beside a field a key keeps its words on one line, before it and after it, and without the room nothing leaves the row", async ({ page }) => {
  await open(page, "sizes");
  const rows = (width: string) =>
    page.locator("[data-beside]").evaluateAll((nodes, inlineSize) => {
      return nodes.map((row) => {
        (row as HTMLElement).style.inlineSize = inlineSize;
        const words = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, (node) => (node.parentElement!.closest("button") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
        const lines = new Set<number>();
        while (words.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(words.currentNode);
          for (const line of range.getClientRects()) lines.add(Math.round(line.top));
        }
        return { lines: lines.size, over: row.scrollWidth - row.clientWidth };
      });
    }, width);
  expect(await rows("100%")).toEqual(Array(4).fill({ lines: 1, over: 0 }));
  expect((await rows("12rem")).map((row) => row.over)).toEqual([0, 0, 0, 0]);
  // Every field gives way to every key, and to nothing else.
  const yields = await page.evaluate(() => {
    const row = document.body.appendChild(document.createElement("div"));
    const shrink = (pieces: string[], field: number) => {
      row.innerHTML = pieces.map((name) => `<div class="fui-${name}"></div>`).join("");
      return getComputedStyle(row.children[field]!).flexShrink;
    };
    const fields = ["input", "input-group", "search-input", "password-input", "number-field", "count-field", "date-picker", "slider", "field"];
    const keys = ["button", "button-group", "toggle", "toggle-group"];
    return {
      toKeys: [...new Set(fields.flatMap((field) => keys.flatMap((key) => [shrink([field, key], 0), shrink([key, field], 1), shrink([field, "badge", key], 0)])))],
      toOthers: [...new Set(fields.flatMap((field) => [shrink([field, "input"], 0), shrink([field, "badge"], 0)]))],
    };
  });
  expect(yields).toEqual({ toKeys: ["9999"], toOthers: ["1"] });
});

test("a key inside a field stands on the centre of its line, and the list of a select opens on the edges of its trigger", async ({ page }) => {
  await open(page, "sizes");
  for (const row of await page.locator("[data-row]").all()) {
    const lines = await row.evaluate((node) =>
      [...node.querySelectorAll<HTMLElement>("[data-piece]")].flatMap((piece) => {
        const box = piece.firstElementChild!.getBoundingClientRect();
        // The keys at the end of a field, its icon, and the chips on its line.
        return [...piece.querySelectorAll(".fui-input-group .fui-button, .fui-input .fui-select-icon, .fui-search-input > *, .fui-password-input .fui-button, .fui-combobox-chip")].map((part) => {
          const { top, height } = part.getBoundingClientRect();
          return { of: piece.dataset.piece, off: Math.abs(top + height / 2 - box.top - box.height / 2) };
        });
      }),
    );
    expect(lines.length).toBeGreaterThanOrEqual(3);
    expect(lines.filter((line) => line.off > 0.5)).toEqual([]);
  }
  const list = page.locator(".fui-select-popup[data-open]");
  for (const trigger of await page.getByRole("combobox", { name: "Place, a menu" }).all()) {
    await trigger.click();
    await expect(list).toBeVisible();
    const [from, to] = [(await trigger.boundingBox())!, (await list.boundingBox())!];
    expect(Math.abs(to.x - from.x)).toBeLessThanOrEqual(1);
    expect(to.width).toBeGreaterThanOrEqual(from.width - 1);
    expect(to.y).toBeGreaterThanOrEqual(from.y + from.height);
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);
  }
});

test("two buttons in a group share one line, and it is the ink of their edge", async ({ page }) => {
  await open(page, "sizes");
  const line = await page.locator('[data-row="default"] [data-piece="ButtonGroup"] .fui-button').evaluateAll((keys) => {
    const [bold, italic] = keys.map((key) => ({ box: key.getBoundingClientRect(), style: getComputedStyle(key) }));
    return {
      shared: bold!.box.right - italic!.box.left,
      first: bold!.style.borderInlineEndColor === bold!.style.borderTopColor,
      second: italic!.style.borderInlineStartColor,
      end: italic!.style.borderInlineEndColor === italic!.style.borderTopColor,
    };
  });
  expect(line).toEqual({ shared: 1, first: true, second: "rgba(0, 0, 0, 0)", end: true });
});

test("after the chips the input stays on their line until what is typed needs one of its own", async ({ page }) => {
  await open(page, "named");
  const input = page.getByRole("combobox", { name: "Tags", exact: true });
  const height = () => page.locator(".fui-combobox-field").filter({ has: input }).evaluate((node) => node.getBoundingClientRect().height);
  expect(await height()).toBe(40);
  await input.click();
  expect(await height()).toBe(40);
  await page.keyboard.type("quarterly reports");
  expect(await height()).toBe(70);
  expect(await input.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await input.fill("");
  expect(await height()).toBe(40);
});

test("words longer than their control stay in its column, a file keeps a hint of its name and a slider a track to drag", async ({ page }) => {
  await open(page, "long");
  const columns = await page.locator("[data-piece]").evaluateAll((pieces) => pieces.map((piece) => [(piece as HTMLElement).dataset.piece, piece.clientWidth, piece.scrollWidth]));
  expect(columns.filter(([, column, words]) => column !== 320 || words !== 320)).toEqual([]);
  const width = (selector: string) => page.locator(selector).evaluate((node) => node.getBoundingClientRect().width);
  expect(await width(".fui-slider-track")).toBeGreaterThan(48);
  expect(await width(".fui-file-input-name")).toBeGreaterThanOrEqual(32);
  // A label of several lines stands off the edges of its button.
  const label = await page.locator('[data-piece="Button"] .fui-button').evaluate((node) => {
    const words = document.createRange();
    words.selectNodeContents(node);
    return words.getBoundingClientRect().top - node.getBoundingClientRect().top;
  });
  expect(label).toBeGreaterThanOrEqual(5);
  // A field in a group leaves its button the room for its word.
  expect(await page.locator('[data-piece="ButtonGroup"] .fui-button').evaluate((node) => node.getBoundingClientRect().height)).toBe(40);
  // The name of a file gives way before the words of the button do.
  await page.goto("/iframe.html?id=tests-controls--file-inputs&viewMode=story");
  const button = page.locator(".fui-file-input", { hasText: "a-very-long-file-name" }).locator(".fui-file-input-button");
  expect(await button.evaluate((node) => node.getBoundingClientRect().height)).toBe(40);
});

test("the plate stays under its key when only the keys change their width, and when the page turns the other way", async ({ page }) => {
  await open(page, "long");
  const group = page.locator('[data-piece="ToggleGroup"] .fui-toggle-group');
  const off = () =>
    group.evaluate((node) => {
      const key = node.querySelector<HTMLElement>("[data-pressed]")!;
      const plate = getComputedStyle(node, "::before");
      return { left: Number.parseFloat(plate.left) - key.offsetLeft, width: Number.parseFloat(plate.width) - key.offsetWidth, group: node.clientWidth, key: key.offsetWidth, at: key.offsetLeft };
    });
  const before = await off();
  expect(before).toMatchObject({ left: 0, width: 0 });
  // What a font that arrives late does to them.
  await group.evaluate((node) => {
    for (const key of node.children) (key as HTMLElement).style.letterSpacing = "0.06em";
  });
  await expect.poll(async () => (await off()).key).toBeGreaterThan(before.key);
  await expect.poll(off).toMatchObject({ left: 0, width: 0, group: before.group });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  expect((await off()).at).toBeGreaterThan(before.at);
  await expect.poll(off).toMatchObject({ left: 0, width: 0 });
});

test("at 200 % the icons of a control and its mark grow with its words", async ({ page }) => {
  for (const name of ["sizes", "words"]) {
    await open(page, name);
    const icons = () => page.locator("#storybook-root section svg").evaluateAll((all) => all.map((icon) => ({ of: icon.parentElement!.className, width: icon.getBoundingClientRect().width })));
    const before = await icons();
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const after = await icons();
    expect(before.length).toBeGreaterThan(3);
    expect(before.filter(({ width }, index) => width && Math.abs(after[index]!.width - 2 * width) > 0.2 * width)).toEqual([]);
  }
});

test("nothing moves when a control takes the focus", async ({ page }) => {
  await open(page, "named");
  const { stops, moved } = await page.evaluate(() => {
    const parts = [...document.querySelectorAll<HTMLElement>(".fui-field, .fui-field *")];
    const boxes = () =>
      parts.map((part) => {
        const { x, y, width, height } = part.getBoundingClientRect();
        return [x, y, width, height].join(" ");
      });
    const still = boxes();
    const controls = [...document.querySelectorAll<HTMLElement>(".fui-field :is(input, select, textarea, button, [tabindex='0'])")].filter((control) => {
      control.focus({ preventScroll: true });
      return document.activeElement === control;
    });
    const moves = controls.flatMap((control) => {
      control.focus({ preventScroll: true });
      const first = boxes().findIndex((box, index) => box !== still[index]);
      return first < 0 ? [] : [`${control.getAttribute("class")} moves ${parts[first]!.getAttribute("class")}`];
    });
    return { stops: controls.length, moved: moves };
  });
  expect(stops).toBeGreaterThan(30);
  expect(moved).toEqual([]);
});

// --------------------------------------------------------------- a field and what is inside it

const said = (page: Page) => ({
  field: (label: string) => page.locator(".fui-field").filter({ has: page.locator(".fui-label").getByText(label, { exact: true }) }),
  named: (role: Parameters<Page["getByRole"]>[0], name: string) => page.getByRole(role, { name, exact: true }),
});

/** What answers to the name of its field. A password has no role to ask by. */
const CONTROLS = [
  ["textbox", "Name"],
  ["searchbox", "Search"],
  ["textbox", "Seats"],
  ["textbox", "Address"],
  ["group", "Code"],
  ["textbox", "Notes"],
  ["combobox", "Place"],
  ["combobox", "Country"],
  ["combobox", "Nearest place"],
  ["combobox", "Opens"],
  ["combobox", "Tags"],
  ["slider", "Volume"],
  ["group", "Range"],
  ["group", "Theme"],
  ["radiogroup", "Plan"],
  ["checkbox", "Weekly summary"],
  ["checkbox", "Print a receipt"],
  ["switch", "Alerts"],
  ["button", "Contract Choose a file"],
  ["button", "Pictures Choose files"],
] as const;

const controls = (page: Page): [string, Locator][] => [
  ...CONTROLS.map(([role, name]): [string, Locator] => [name, said(page).named(role, name)]),
  ["Password", page.getByLabel("Password", { exact: true })],
];

test("a field names the control inside it and describes it, whichever it is", async ({ page }) => {
  await open(page, "named");
  for (const [name, control] of controls(page)) {
    await expect(control, name).toHaveCount(1);
    await expect(control, name).toHaveAccessibleDescription("Shown to everyone in the workspace.");
  }
  // A press on the name goes to the control: the caret to a field, a tick to a mark.
  const label = (text: string) => page.locator(".fui-label").getByText(text, { exact: true });
  for (const name of ["Name", "Seats", "Address", "Notes", "Nearest place"]) {
    await label(name).click();
    await expect(said(page).named(name === "Nearest place" ? "combobox" : "textbox", name)).toBeFocused();
  }
  await page.keyboard.press("Escape");
  for (const [role, name] of [["checkbox", "Weekly summary"], ["checkbox", "Print a receipt"], ["switch", "Alerts"]] as const) {
    await label(name).click();
    await expect(said(page).named(role, name)).not.toBeChecked();
  }
});

test("Tab walks the fields in order, and each control answers its own keys", async ({ page }) => {
  await open(page, "named");
  const { named } = said(page);
  const press = (...keys: string[]) => keys.reduce((before, key) => before.then(() => page.keyboard.press(key)), Promise.resolve());
  const stops: [string, (() => Promise<unknown>)?][] = [
    ["Name", async () => { await page.keyboard.type("Harbour"); await expect(named("textbox", "Name")).toHaveValue("Harbour"); }],
    ["Search"],
    ["Clear search"],
    ["Password"],
    ["Show password"],
    ["Seats", async () => { await press("ArrowUp"); await expect(named("textbox", "Seats")).toHaveValue("13"); }],
    ["Address"],
    // A code that is whole is entered at its end.
    ["Character 4 of 4"],
    ["Notes"],
    ["Place", async () => {
      await press("Enter");
      await expect(page.getByRole("listbox")).toBeVisible();
      await press("ArrowDown", "Enter");
      await expect(named("combobox", "Place")).toHaveText("Lighthouse");
      await expect(named("combobox", "Place")).toBeFocused();
    }],
    ["Country"],
    ["Nearest place"],
    ["Opens", async () => {
      await press("ArrowDown");
      await expect(page.locator('[data-day="2026-03-09"]')).toBeFocused();
      await press("ArrowRight", "Enter");
      await expect(named("combobox", "Opens")).toHaveText("Mar 10, 2026");
      await expect(named("combobox", "Opens")).toBeFocused();
    }],
    ["Tags"],
    ["Volume", async () => { await press("ArrowRight"); await expect(named("slider", "Volume")).toHaveValue("41"); }],
    ["24 h", async () => { await press("ArrowRight", "ArrowLeft", "Space"); await expect(named("button", "24 h")).toHaveAttribute("aria-pressed", "true"); }],
    ["System"],
    ["By the month", async () => { await press("ArrowDown"); await expect(named("radio", "By the year")).toBeChecked(); }],
    ["Weekly summary", async () => { await press("Space"); await expect(named("checkbox", "Weekly summary")).not.toBeChecked(); }],
    ["Print a receipt", async () => { await press("Space"); await expect(named("checkbox", "Print a receipt")).not.toBeChecked(); }],
    ["Alerts", async () => { await press("Space"); await expect(named("switch", "Alerts")).not.toBeChecked(); }],
    ["Rename", async () => {
      await press("Enter");
      const title = named("textbox", "Title");
      await expect(title).toBeFocused();
      await expect(title).toHaveAccessibleDescription("Shown to everyone in the workspace.");
      await press("Escape");
      await expect(named("button", "Rename")).toBeFocused();
    }],
    ["Contract Choose a file"],
    ["Pictures Choose files"],
  ];
  for (const [name, act] of stops) {
    await page.keyboard.press("Tab");
    const at = page.locator("*:focus");
    await expect(at, name).toHaveAccessibleName(name);
    await act?.();
  }
});

test("what a field requires, its control says, and only the controls that can be empty", async ({ page }) => {
  await open(page, "required");
  const asks = await page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll(".fui-field")].map((field) => [
        [...field.querySelector(".fui-label")!.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!.textContent,
        field.querySelector(":required, [aria-required='true']") !== null,
      ]),
    ),
  );
  // A slider always has a value, a group of keys has no such state, and a zone that takes files is emptied after each one.
  const never = ["Volume", "Range", "Theme", "Title", "Pictures"];
  expect(asks).toEqual(Object.fromEntries(Object.keys(asks).map((name) => [name, !never.includes(name)])));
  expect(Object.keys(asks)).toHaveLength(22);
  await expect(page.locator(".fui-label").first()).toHaveText("Name*required");
});

test("a field that is off turns its control off: one ink, one cursor, no stop for Tab, and words that can be read", async ({ page }) => {
  await open(page, "off");
  for (const [name, control] of controls(page)) {
    // Neither group has a disabled state of its own: their keys do.
    if (["Range", "Theme", "Code"].includes(name)) for (const key of await control.locator("button, input:not([aria-hidden])").all()) await expect(key, name).toBeDisabled();
    else await expect(control, name).toBeDisabled();
  }
  await expect(said(page).named("button", "Rename")).toBeDisabled();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement === document.body || !document.activeElement?.closest(".fui-field"))).toBe(true);

  const { ink, quiet, line, drop, pieces } = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    const resolved = (value: string) => {
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const parts =
      ".fui-input, .fui-input-otp-slot, .fui-number-field-input, .fui-number-field-step, .fui-input-group-addon, .fui-button:not(label .fui-button), .fui-toggle, .fui-checkbox, .fui-native-checkbox, .fui-radio, .fui-switch, .fui-combobox-chip, .fui-combobox-chip-remove, .fui-dropzone-icon, .fui-select-icon svg, .fui-search-input-icon";
    return {
      ink: resolved("color-mix(in oklab, var(--foreground) 45%, var(--background))"),
      quiet: resolved("var(--muted-foreground)"),
      line: resolved("var(--fui-separator)"),
      drop: getComputedStyle(document.querySelector(".fui-dropzone")!).border,
      pieces: [...document.querySelectorAll<HTMLElement>(".fui-field")].flatMap((field) =>
        [...field.querySelectorAll<HTMLElement>(parts)].map((part) => {
          const style = getComputedStyle(part);
          return { of: `${field.querySelector(".fui-label")!.textContent}: ${part.getAttribute("class")}`, color: style.color, cursor: style.cursor, opacity: style.opacity };
        }),
      ),
    };
  });
  expect(pieces.length).toBeGreaterThan(40);
  expect(pieces.filter((piece) => piece.color !== ink || piece.opacity !== "1")).toEqual([]);
  // What a press would land on says that it cannot be.
  expect(pieces.filter((piece) => piece.cursor !== "not-allowed" && !/-icon|addon|chip$|lucide/.test(piece.of))).toEqual([]);
  // Nothing invites a drop.
  expect(drop).toBe(`1px solid ${line}`);
  for (const words of await page.locator(".fui-field > .fui-description").all()) expect(await words.evaluate((node) => getComputedStyle(node).color)).toBe(quiet);
});

test("what is read only has the fill of a control and none of the keys that write", async ({ page }) => {
  await open(page, "read-only");
  for (const key of ["Decrease", "Increase", "Clear", "Clear search"]) await expect(said(page).named("button", key), key).toHaveCount(0);
  await expect(said(page).named("button", "Show password")).toBeVisible();
  const fills = await page.evaluate(() => {
    const wells = [...document.querySelectorAll(".fui-input:not(.fui-input-group-control), .fui-input-group, .fui-input-otp-slot, .fui-number-field-group")];
    return { wells: wells.length, fills: [...new Set(wells.map((well) => getComputedStyle(well).backgroundColor))] };
  });
  expect(fills.wells).toBeGreaterThanOrEqual(12);
  expect(fills.fills).toHaveLength(1);
});

test("a field set that is off is off as a whole, and the switch in its legend turns it on", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/iframe.html?id=tests-controls--field-sets&viewMode=story");
  const set = page.getByTestId("reminders");
  const reminders = set.getByRole("switch", { name: "Reminders" });
  const rest = [
    set.getByRole("textbox", { name: "Send them to" }),
    set.getByRole("checkbox", { name: "Send a copy to me" }),
    set.getByRole("checkbox", { name: "On weekends too" }),
    set.getByRole("radio", { name: "In the morning" }),
    set.getByRole("button", { name: "Send one now" }),
  ];
  for (const control of rest) await expect(control).toBeDisabled();
  await expect(reminders).toBeEnabled();
  await reminders.focus();
  await page.keyboard.press("Tab");
  expect(await set.evaluate((node) => node.contains(document.activeElement))).toBe(false);
  await reminders.focus();
  await page.keyboard.press("Space");
  await expect(reminders).toBeChecked();
  for (const control of rest) {
    await page.keyboard.press("Tab");
    await expect(control).toBeEnabled();
    await expect(control).toBeFocused();
  }
});

test("the red edge of what is wrong stays under the pointer and with the focus, and its words are an alert", async ({ page }) => {
  await open(page, "wrong");
  const danger = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = "var(--fui-danger-ink)";
    return getComputedStyle(probe).color;
  });
  const edge = (part: Locator) => part.evaluate((node) => getComputedStyle(node).borderTopColor);
  for (const [name, part, takesFocus] of [
    ["Name", ".fui-input", ".fui-input"],
    ["Search", ".fui-input", ".fui-input"],
    ["Password", ".fui-input", ".fui-input"],
    ["Seats", ".fui-number-field-group", "input"],
    ["Address", ".fui-input-group", "input"],
    ["Code", ".fui-input-otp-slot >> nth=1", ".fui-input-otp-slot >> nth=1"],
    ["Notes", ".fui-textarea", ".fui-textarea"],
    ["Place", ".fui-select-trigger", ".fui-select-trigger"],
    ["Country", ".fui-native-select", ".fui-native-select"],
    ["Nearest place", ".fui-combobox-field", "input"],
    ["Opens", ".fui-date-picker-trigger", ".fui-date-picker-trigger"],
    ["Tags", ".fui-combobox-field", "input"],
    ["Plan", ".fui-radio >> nth=1", ".fui-radio >> nth=1"],
    ["Weekly summary", ".fui-checkbox", ".fui-checkbox"],
    ["Print a receipt", ".fui-native-checkbox", ".fui-native-checkbox"],
    ["Alerts", ".fui-switch", ".fui-switch"],
    ["Contract", ".fui-file-input-button", "input"],
    ["Pictures", ".fui-dropzone", "input"],
  ] as const) {
    const field = said(page).field(name);
    const box = field.locator(part).first();
    expect(await edge(box), name).toBe(danger);
    await box.hover();
    await page.waitForTimeout(20);
    expect(await edge(box), `${name}, under the pointer`).toBe(danger);
    await field.locator(takesFocus).first().focus();
    expect(await edge(box), `${name}, with the focus`).toBe(danger);
    await expect(field.getByRole("alert")).toHaveText("Choose something else and try again.");
  }
  for (const name of ["Range", "Theme"]) expect(await said(page).field(name).locator(".fui-toggle-group").evaluate((node) => getComputedStyle(node).boxShadow)).toContain(danger);
  await expect(said(page).named("textbox", "Name")).toHaveAccessibleDescription("Choose something else and try again.");
  await expect(said(page).named("textbox", "Name")).toHaveAttribute("aria-invalid", "true");
});

test("forced colors: what is off is grey in every piece, and what is wrong has a broken edge", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "off");
  const grey = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    Object.assign(probe.style, { color: "GrayText", forcedColorAdjust: "none" });
    return getComputedStyle(probe).color;
  });
  const inks = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".fui-field")].flatMap((field) =>
      [...field.querySelectorAll<HTMLElement>(".fui-input, .fui-input-otp-slot, .fui-number-field-step, .fui-button, .fui-toggle, .fui-combobox-chip-remove, .fui-select-icon svg, .fui-search-input-icon, .fui-dropzone-icon")].map((part) => ({
        of: `${field.querySelector(".fui-label")!.textContent}: ${part.getAttribute("class")}`,
        color: getComputedStyle(part).color,
      })),
    ),
  );
  expect(inks.filter((part) => part.color !== grey)).toEqual([]);
  await open(page, "wrong");
  for (const part of [".fui-input", ".fui-input-group", ".fui-number-field-group", ".fui-input-otp-slot", ".fui-checkbox", ".fui-radio", ".fui-switch", ".fui-file-input-button"])
    expect(await page.locator(part).first().evaluate((node) => getComputedStyle(node).borderTopStyle), part).toBe("dashed");
  for (const part of [".fui-toggle-group", ".fui-native-checkbox", ".fui-dropzone"]) expect(await page.locator(part).first().evaluate((node) => getComputedStyle(node).outlineStyle), part).toBe("dashed");
  // On a mark that is on, it is not lost in the fill.
  for (const part of [".fui-checkbox[data-checked]", ".fui-switch[data-checked]"]) {
    const { borderTopColor, backgroundColor, backgroundClip } = await page.locator(part).first().evaluate((node) => ({ ...getComputedStyle(node) }));
    expect(borderTopColor, part).not.toBe(backgroundColor);
    expect(backgroundClip, part).toBe("padding-box");
  }
  await page.locator(".fui-native-checkbox").first().focus();
  expect(await page.locator(".fui-native-checkbox").first().evaluate((node) => getComputedStyle(node).outlineStyle)).toBe("solid");
});

// --------------------------------------------------------------- a list with something under it

test("a long list of several scrolls between its keys and over its footer, and Tab reaches what the footer holds", async ({ page }) => {
  await open(page, "several");
  const popup = page.locator(".fui-select-popup[data-open]");
  const list = page.getByRole("listbox", { name: "Berths" });
  const clear = popup.getByRole("button", { name: "Clear berths" });
  await expect(list.getByRole("option")).toHaveCount(40);
  // The footer is in view, inside the popup, and no option of the list.
  const inside = async () => {
    const [outer, footer] = [(await popup.boundingBox())!, (await clear.boundingBox())!];
    expect(footer.y + footer.height).toBeLessThanOrEqual(outer.y + outer.height);
    expect(outer.y + outer.height).toBeLessThanOrEqual(1000);
  };
  await inside();
  await expect(list.getByRole("button")).toHaveCount(0);
  await expect(popup.locator("[data-slot=select-scroll-down]")).toBeVisible();
  await page.keyboard.press("End");
  const last = list.getByRole("option", { name: "Berth 40" });
  await expect(last).toBeFocused();
  const [row, key] = [(await last.boundingBox())!, (await clear.boundingBox())!];
  expect(row.y + row.height).toBeLessThanOrEqual(key.y);
  await expect(popup.locator("[data-slot=select-scroll-up]")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(last).toHaveAttribute("aria-selected", "true");
  await expect(popup).toBeVisible();
  await inside();
  // The row that is off says so and does not change.
  const off = list.getByRole("option", { name: "Berth 05" });
  await expect(off).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Tab");
  await expect(clear).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(list.locator('[aria-selected="true"]')).toHaveCount(0);
  await expect(popup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  const trigger = page.getByRole("combobox", { name: "Berths" });
  await expect(trigger).toHaveText("Any berth");
  await expect(trigger).toBeFocused();
});

// --------------------------------------------------------------- marks with their words

test("a mark and its words are one target, the words name it, and the mark stands on their first line", async ({ page }) => {
  await open(page, "words");
  const box = page.getByRole("checkbox", { name: "Share the report" });
  await expect(box).toHaveAccessibleDescription("Anyone in the workspace can open it.");
  await expect(box).not.toBeChecked();
  await page.getByText("Anyone in the workspace can open it.").click();
  await expect(box).toBeChecked();
  await page.getByText("Two months are free.").click();
  await expect(page.getByRole("radio", { name: "By the year" })).toBeChecked();
  await page.getByText("Nothing makes a sound between 22:00 and 07:00.").click();
  await expect(page.getByRole("switch", { name: "Quiet hours" }).last()).toBeChecked();
  // One that is off does not answer, and its description says why in the muted ink of every other.
  await page.getByText("Your plan keeps them for 30 days.").click({ force: true });
  await expect(page.getByRole("checkbox", { name: "Keep the originals" })).toBeChecked();

  const marks = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".fui-choice")].map((choice) => {
      const mark = choice.querySelector<HTMLElement>(".fui-checkbox, .fui-radio, .fui-switch, .fui-native-checkbox, .fui-native-radio")!.getBoundingClientRect();
      const name = choice.querySelector<HTMLElement>(".fui-choice-words > span")!;
      const line = name.getBoundingClientRect().top + parseFloat(getComputedStyle(name).lineHeight) / 2;
      const rtl = getComputedStyle(choice).direction === "rtl";
      const words = name.getBoundingClientRect();
      return { name: name.textContent, off: Math.abs(mark.top + mark.height / 2 - line), markFirst: rtl ? mark.left > words.left : mark.left < words.left, start: choice.dataset.words === "start" };
    }),
  );
  expect(marks.length).toBeGreaterThan(20);
  expect(marks.filter((mark) => mark.off > 0.5)).toEqual([]);
  expect(marks.filter((mark) => mark.markFirst === mark.start)).toEqual([]);
});

test("the browser's own marks stand as near each other as ours", async ({ page }) => {
  await open(page, "words");
  const { room, apart } = await page.evaluate(() => {
    const tall = (node: Element) => node.getBoundingClientRect().height;
    const between = (group: string) => {
      const [first, second] = [...document.querySelectorAll(`${group} > .fui-choice`)].map((row) => row.getBoundingClientRect());
      return second!.top - first!.bottom;
    };
    return {
      room: [...document.querySelectorAll(".fui-choice")].map((row) => tall(row) - tall(row.querySelector(".fui-choice-words")!)),
      apart: [between(".fui-radio-group"), between(".fui-native-radio-options")],
    };
  });
  expect(room.filter((pixels) => pixels !== 4)).toEqual([]);
  expect(apart).toEqual([8, 8]);
});

test("a mark moves for a pointer, and what a key does is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "words");
  // Slowed fifty times, so a movement that began is still running when it is read.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.02 });
  const moves = (mark: Locator) =>
    mark.evaluate(async (node) => {
      for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame);
      return node
        .getAnimations({ subtree: true })
        .map((animation) => (animation as CSSTransition).transitionProperty)
        .filter((property) => ["stroke-dashoffset", "scale", "transform"].includes(property));
    });
  const box = page.getByRole("checkbox", { name: "Share the report" });
  const quiet = page.getByRole("switch", { name: "Quiet hours" }).first();
  const month = page.getByRole("radio", { name: "By the month" });
  const year = page.getByRole("radio", { name: "By the year" });
  for (const [mark, movement] of [[box, "stroke-dashoffset"], [quiet, "transform"], [year, "scale"]] as const) {
    await mark.click();
    await expect(mark).toBeChecked();
    expect(await moves(mark)).toEqual([movement]);
  }
  // What the pointer began is over before a key comes.
  const settle = () => page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
  await settle();
  // Away and back with Tab, so the keyboard is what the ring shows.
  const reach = async (mark: Locator) => {
    await mark.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(mark).toBeFocused();
  };
  await reach(box);
  await page.keyboard.press("Space");
  await expect(box).not.toBeChecked();
  await page.keyboard.press("Space");
  await expect(box).toBeChecked();
  expect(await moves(box)).toEqual([]);
  await reach(quiet);
  await page.keyboard.press("Space");
  await expect(quiet).not.toBeChecked();
  expect(await moves(quiet)).toEqual([]);
  await reach(year);
  await page.keyboard.press("ArrowUp");
  await expect(month).toBeChecked();
  expect(await moves(month)).toEqual([]);

  // In a list the row under the pointer draws its tick, and the ones it opens with are there. The pointer opens it: after a
  // key the focus stays the keyboard's while a pointer goes over the rows.
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
  await open(page, "several");
  const trigger = page.getByRole("combobox", { name: "Berths" });
  const inList = page.locator(".fui-select-popup *:focus");
  await expect(inList).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.blur();
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.02 });
  await trigger.click();
  await expect(inList).toHaveCount(1);
  await expect(page.getByRole("option", { selected: true })).toHaveCount(1);
  expect(await moves(page.getByRole("listbox", { name: "Berths" }))).toEqual([]);
  await settle();
  const row = page.getByRole("option", { name: "Berth 03" });
  await row.click();
  await expect(row).toHaveAttribute("aria-selected", "true");
  expect(await moves(row)).toEqual(["stroke-dashoffset"]);
  await settle();
  await page.keyboard.press("ArrowDown");
  const next = page.getByRole("option", { name: "Berth 04" });
  await expect(next).toBeFocused();
  await page.keyboard.press("Space");
  await expect(next).toHaveAttribute("aria-selected", "true");
  expect(await moves(next)).toEqual([]);
});

test("on touch a mark and its words are 44 px tall", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(story("words"));
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  const short = await page.evaluate(() => [...document.querySelectorAll(".fui-choice")].map((choice) => choice.getBoundingClientRect().height).filter((height) => height < 44));
  expect(short).toEqual([]);
  await context.close();
});
