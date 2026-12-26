import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";
import { heard, leftInEnglish } from "../unit/accounts-words";

// The accounts and usage family in fixed states, on the four pages of its bench. The clock is fixed so every "Updated 8:58 AM" and
// every reset credit reads the same on every run, and what comes from a promise is awaited before the page is read.
const NOW = "2026-03-12T09:00:00Z";
const failure = (page: Page) => page.getByText("The relay did not answer. Try again in a minute.");

/** The pages, and what each one waits for. One consumption, one history and one list of sessions never answer. */
const arrived = {
  accounts: async () => {},
  consumption: async (page: Page) => {
    await expect(page.getByText("Loading consumption…")).toHaveCount(1);
    await expect(page.getByText("No consumption synchronized yet")).toBeVisible();
    await expect(page.getByText("No synchronized observations yet")).toBeVisible();
    await expect(failure(page)).toHaveCount(2);
  },
  keys: async (page: Page) => {
    await expect(page.getByText("migration-ada-expired")).toBeVisible();
    await expect(failure(page)).toHaveCount(1);
  },
  languages: async (page: Page) => {
    await expect(page.getByText(/^280[.,]460$/)).toHaveCount(2);
    await expect(page.getByText("migration-ada-review")).toHaveCount(2);
    await expect(page.getByText("grok-4.7-fast")).toHaveCount(2);
  },
};
type Part = keyof typeof arrived;

async function open(page: Page, part: Part) {
  await page.clock.setFixedTime(NOW);
  await page.goto(`/iframe.html?id=tests-accounts-and-usage--${part}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await arrived[part](page);
  await page.evaluate(() => document.fonts.ready);
}

const block = (page: Page, name: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name, exact: true }) }).last();

references("accounts", "tests-accounts-and-usage--accounts", { now: NOW });
for (const part of ["consumption", "keys", "languages"] as const)
  references(`accounts-${part}`, `tests-accounts-and-usage--${part}`, { now: NOW, prepare: arrived[part] });

test("the key form is a keyboard form: three fields in order, Enter saves, the key is a password and is emptied", async ({ page }) => {
  await open(page, "keys");
  const form = block(page, "An API key").locator("form").first();
  const alias = form.getByLabel("Account name");
  const key = form.getByLabel("API key", { exact: true });
  await expect(key).toHaveAttribute("type", "password");
  await form.getByLabel("Provider").focus();
  await page.keyboard.press("Tab");
  await expect(alias).toBeFocused();
  // The browser refuses a name that the relay would refuse, and the line under the field says what it can be.
  const refused = () => alias.evaluate((field: HTMLInputElement) => field.validity.patternMismatch);
  await alias.fill("ada work");
  expect(await refused()).toBe(true);
  await expect(alias).toHaveAccessibleDescription("Letters, numbers, hyphens and underscores.");
  await alias.fill("ada-work_2");
  expect(await refused()).toBe(false);
  await page.keyboard.press("Tab");
  await expect(key).toBeFocused();
  await page.keyboard.type("sk-ada-0000-1111");
  expect(await key.evaluate((field) => getComputedStyle(field).fontFamily)).toContain("IBM Plex Mono");
  await page.keyboard.press("Tab");
  await expect(form.getByRole("button", { name: "Show API key" })).toBeFocused();
  // Never in the page's own words, and as a text field only while a person asks for it.
  await expect(page.getByText("sk-ada-0000-1111")).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(key).toHaveAttribute("type", "text");
  await key.press("Enter");
  await expect(form.getByRole("status")).toHaveText("Saved openai/ada-work_2. The key has not been verified with the provider.");
  await expect(key).toHaveValue("");
  await expect(key).toHaveAttribute("type", "password");
  await expect(key).toBeFocused();
});

test("a save that fails is announced under the key, keeps the key in its field, and leaves the person where they were", async ({ page }) => {
  await open(page, "keys");
  const form = block(page, "An API key").locator("form").nth(1);
  await form.getByLabel("Account name").fill("ada-work");
  const key = form.getByLabel("API key", { exact: true });
  await key.fill("sk-ada-0000-1111");
  const submit = form.getByRole("button", { name: "Save API key" });
  await submit.click();
  await expect(form.getByRole("alert")).toHaveText("The provider refused the key. Check it and try again.");
  await expect(key).toHaveAccessibleDescription("The provider refused the key. Check it and try again.");
  await expect(form.getByRole("status")).toHaveText("");
  // Nothing was thrown away: the key is still there, still a password, and the button is the thing under the focus.
  await expect(key).toHaveAttribute("type", "password");
  await expect(key).toHaveValue("sk-ada-0000-1111");
  await expect(submit).toBeFocused();
});

test("routing is a checkbox, a number and a button that waits for a change", async ({ page }) => {
  await open(page, "accounts");
  const routing = block(page, "Routing").locator("form").first();
  const check = routing.getByRole("checkbox");
  const save = routing.getByRole("button", { name: "Save routing preferences" });
  await expect(check).not.toBeChecked();
  await expect(routing.getByText("Unpinned requests use the active account.")).toBeVisible();
  await check.focus();
  await page.keyboard.press("Space");
  await expect(check).toBeChecked();
  await expect(routing.getByText("The highest-ranked eligible account receives the next unpinned request.")).toBeVisible();
  await expect(save).toBeEnabled();
  const limit = routing.getByRole("spinbutton");
  await limit.fill("0");
  await expect(save).toBeDisabled();
  await limit.fill("75");
  await expect(save).toBeEnabled();
  // A pending form says so and takes nothing.
  const pending = block(page, "Routing").locator("form").nth(2);
  await expect(pending.getByRole("button", { name: "Saving…" })).toBeDisabled();
  await expect(pending.getByRole("checkbox")).toBeDisabled();
});

test("a migration goes by keyboard from the invitation to the approval, and the focus is where there is something new to read", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "keys");
  const migration = block(page, "A migration").locator(".fb-stack").first();
  const key = (name: string | RegExp) => migration.getByRole("button", { name });
  const press = async (...keys: string[]) => {
    for (const one of keys) await page.keyboard.press(one);
  };
  await key("Create invitation").focus();
  await press("Enter");
  // What there is to copy comes next, each value and then its key. The secret is a password until a person asks to see it.
  await expect(migration.getByText("The invitation works until 10:00 AM.")).toBeVisible();
  await press("Tab");
  await expect(migration.getByLabel("Hosted origin", { exact: true })).toBeFocused();
  await press("Tab", "Tab");
  await expect(migration.getByLabel("Session ID", { exact: true })).toBeFocused();
  await expect(migration.getByLabel("Session ID", { exact: true })).toHaveValue("invitation-ada-01");
  await press("Tab", "Tab");
  const secret = migration.getByLabel("Invitation secret", { exact: true });
  await expect(secret).toBeFocused();
  await expect(secret).toHaveAttribute("type", "password");
  await press("Tab", "Space");
  await expect(secret).toHaveAttribute("type", "text");
  await press("Tab", "Enter");
  await expect(key("Copy invitation secret")).toBeFocused();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("secret-ada-0000-1111");
  await key("Hide invitation").focus();
  await press("Enter");
  await expect(secret).toHaveCount(0);
  await expect(key("Create invitation")).toBeFocused();
  // A session is opened at its title. The box comes before the key that it unlocks.
  await key(/migration-ada-review$/).focus();
  await press("Enter");
  const title = migration.getByRole("heading", { name: "Review transfer" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  const approve = key("Approve review");
  await expect(approve).toBeDisabled();
  await press("Tab", "Space", "Tab");
  await expect(approve).toBeFocused();
  await press("Enter");
  await expect(migration.getByText("Approved. Confirm and execute the transfer in Spanreed.")).toBeVisible();
  await expect(title).toBeFocused();
  await expect(migration.getByRole("listitem").first()).toContainText("Approved");
});

test("a disclosure opens from the keyboard and the table under it is reachable", async ({ page }) => {
  await open(page, "accounts");
  const provider = block(page, "A provider");
  const expiry = provider.locator("summary", { hasText: "Expiry dates" }).first();
  await expiry.focus();
  await page.keyboard.press("Enter");
  await expect(expiry.locator("xpath=..")).toHaveAttribute("open", "");
  await expect(provider.getByText("Reset 1").first()).toBeVisible();

  await open(page, "consumption");
  const consumption = block(page, "Consumption");
  const status = consumption.locator("summary", { hasText: "Source status" }).first();
  await status.focus();
  await page.keyboard.press("Enter");
  await expect(consumption.getByText("One day could not be read.").first()).toBeVisible();

  // A table that fits is not a tab stop; one in a pane too narrow for it is, and the keyboard can reach it.
  const narrow = page.locator('[data-testid="narrow-table"] .fui-table-scroll');
  await expect(narrow).toHaveAttribute("role", "region");
  await expect(narrow).toHaveAttribute("aria-label", "Consumption breakdown table");
  expect(await narrow.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  await expect(narrow).toHaveAttribute("tabindex", "0");
  await narrow.focus();
  await expect(narrow).toBeFocused();
  const fits = consumption.locator(".fui-table-scroll").first();
  expect(await fits.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(false);
  await expect(fits).not.toHaveAttribute("role");
  await expect(fits).not.toHaveAttribute("tabindex");
});

test("the breakdown is read by one thing at a time, chosen from the keyboard, and its figures share their edge", async ({ page }) => {
  await open(page, "consumption");
  const consumption = block(page, "Consumption").locator(".fb-consumption").first();
  const group = consumption.getByRole("combobox", { name: "Group by", exact: true });
  await expect(group).toHaveValue("daily");
  await group.focus();
  await page.keyboard.press("m");
  await expect(group).toHaveValue("models");
  const table = consumption.getByRole("table", { name: "Consumption breakdown", exact: true });
  await expect(table.getByRole("columnheader")).toHaveText(["Model", "Requests", "Tokens", "Known cost"]);
  await expect(table.getByRole("rowheader")).toHaveText(["grok-4.7-fast", "gpt-6-sol", "grok-4.7"]);
  const ends = (side: "left" | "right") =>
    table.locator("tbody td:last-child").evaluateAll((cells, side) => {
      const range = document.createRange();
      return cells.map((cell) => {
        range.selectNodeContents(cell.lastChild!);
        return Math.round(range.getBoundingClientRect()[side]);
      });
    }, side);
  expect(new Set(await ends("right")).size).toBe(1);
  // From right to left they share the other edge, whatever the script of the word that stands before one of them.
  await table.evaluate((node) => node.setAttribute("dir", "rtl"));
  expect(new Set(await ends("left")).size).toBe(1);
});

for (const part of Object.keys(arrived) as Part[])
  test(`${part}: nothing has the margins of the browser, nor the size of the text round it`, async ({ page }) => {
    await open(page, part);
    const found = await page.locator("#storybook-root").evaluate((root) => {
      const name = (node: Element) => `<${node.localName} class="${node.className}">${node.textContent!.slice(0, 40)}`;
      const found: string[] = [];
      for (const node of root.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6, p, ul, ol, dl, dd")) {
        const { style } = node;
        const margins = () => {
          const { marginBlockStart, marginBlockEnd, marginInlineStart } = getComputedStyle(node);
          return [marginBlockStart, marginBlockEnd, marginInlineStart].join(" ");
        };
        const own = margins();
        style.margin = "revert";
        if (margins() === own && own !== "0px 0px 0px") found.push(name(node));
        style.margin = "";
      }
      const texts = [...root.querySelectorAll("*")].filter(
        (node) => [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent!.trim()) && node.getBoundingClientRect().width > 1,
      );
      const size = (node: Element) => getComputedStyle(node).fontSize;
      const before = texts.map(size);
      for (const around of [root, ...root.querySelectorAll("section, .catalogue-stack")]) (around as HTMLElement).style.fontSize = "31px";
      return [...found, ...texts.filter((node, index) => size(node) !== before[index]).map(name)];
    });
    expect(found).toEqual([]);
  });

test("the three figures fill their plate and are of one size at every width", async ({ page }) => {
  await open(page, "consumption");
  const figures = block(page, "Consumption").locator(".fui-stat-group").first();
  for (const width of [1440, 768, 480, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const short = await figures.evaluate((plate) => {
      const ends = new Map<number, number>();
      for (const cell of plate.children) {
        const { top, right } = cell.getBoundingClientRect();
        ends.set(Math.round(top), right);
      }
      const { right } = plate.getBoundingClientRect();
      return [...ends.values()].filter((end) => right - end > 24);
    });
    expect(short, `a row of figures ends early at ${width}`).toEqual([]);
    const sizes = await figures.locator(".fui-stat-value > bdi").evaluateAll((values) => [...new Set(values.map((value) => getComputedStyle(value).fontSize))]);
    expect(sizes, `the figures are not of one size at ${width}`).toHaveLength(1);
  }
});

test("what an account's installations say opens from the keyboard, on the line of the card's text and without a plate of its own", async ({ page }) => {
  await open(page, "accounts");
  const card = block(page, "What an account's installations say").locator(".fui-card").first();
  const line = card.locator("summary", { hasText: "Usage from 2 local sources" });
  await line.focus();
  await page.keyboard.press("Enter");
  const names = card.getByRole("heading", { level: 2 });
  await expect(names).toHaveText(["Grok", "Nous"]);
  await expect(names.first()).toBeVisible();
  const start = (locator: Locator) => locator.evaluate((node) => Math.round(node.getBoundingClientRect().left));
  const edge = await start(line);
  const days = card.locator("summary", { hasText: "Daily usage" });
  await days.focus();
  await page.keyboard.press("Enter");
  const day = card.getByRole("rowheader").first();
  await expect(day).toBeVisible();
  for (const piece of [names.first(), card.getByText("Weekly limit"), day, card.getByText("grok-cli", { exact: true })]) expect(await start(piece)).toBe(edge);
  const plates = await card.locator(".fui-card, .fui-table-scroll").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor));
  expect(new Set(plates)).toEqual(new Set(["rgba(0, 0, 0, 0)"]));
});

test("a page in Spanish has no English word of ours left in it, nor when a migration is under way", async ({ page }) => {
  await open(page, "languages");
  const frame = block(page, "En español").locator('[lang="es"]');
  expect(leftInEnglish(heard(await frame.innerHTML()))).toEqual([]);
  // The numbers follow the language too: a Spanish total writes its thousands with a dot.
  await expect(frame.getByText("280.460")).toBeVisible();
  await expect(frame.getByText("2,20 US$")).toBeVisible();
  await frame.getByRole("button", { name: "Crear invitación" }).click();
  await expect(frame.getByRole("button", { name: "Copiar el secreto de la invitación" })).toBeVisible();
  await frame.getByRole("button", { name: /migration-ada-review$/ }).click();
  await expect(frame.getByRole("heading", { name: "Revisar el traslado" })).toBeFocused();
  expect(leftInEnglish(heard(await frame.innerHTML()))).toEqual([]);
});

test("the right-to-left frame mirrors the rows and the labels", async ({ page }) => {
  await open(page, "languages");
  const frame = page.locator('[dir="rtl"]').last();
  const row = frame.locator(".fb-row").first();
  const boxes = await row.evaluate((node) => {
    const [first, second] = [...node.children].map((child) => child.getBoundingClientRect());
    return { first: first!.left, second: second!.left, direction: getComputedStyle(node).direction };
  });
  expect(boxes.direction).toBe("rtl");
  // In a mirrored row the first thing said sits on the right.
  expect(boxes.first).toBeGreaterThan(boxes.second);
  // The glyph of a warning is on the right of its words, and a limit fills from the right.
  const sides = (node: Element) => [...node.children].map((child) => child.getBoundingClientRect().left);
  const [glyph, words] = await frame.locator(".fb-notice").first().evaluate(sides);
  expect(glyph!).toBeGreaterThan(words!);
  const meter = frame.getByRole("meter").first();
  const [track, fill] = await meter.locator(".fui-meter-track").evaluate((node) => [node.getBoundingClientRect().right, node.firstElementChild!.getBoundingClientRect().right]);
  expect(fill!).toBeCloseTo(track!, 0);
  // What was not written in the language of the page keeps its own order: a sentence ends in its full stop, an address in its slash.
  const lastAfterFirst = (node: Element, words: string) => {
    node.textContent = words;
    const letter = (index: number) => {
      const range = document.createRange();
      range.setStart(node.firstChild!, index);
      range.setEnd(node.firstChild!, index + 1);
      return range.getBoundingClientRect().left;
    };
    return letter(words.length - 1) > letter(0);
  };
  expect(await frame.locator(".fb-notice > span").first().evaluate(lastAfterFirst, "The provider did not answer.")).toBe(true);
  expect(await frame.locator("code.fb-mono").first().evaluate(lastAfterFirst, "10.0.0.7:4096/spanreed/")).toBe(true);
  expect(await frame.locator(".fb-row-name bdi").first().evaluate(lastAfterFirst, "/home/ada/site/")).toBe(true);
});

test("on a phone whose text is twice as large, words stay inside their card and their line, and a choice can be read", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const enlarge = () => page.evaluate(() => void (document.documentElement.style.fontSize = "200%"));
  await open(page, "accounts");
  await enlarge();
  // A language of long words has one that is wider than the card.
  await page.locator(".fb-muted").evaluateAll((lines) => lines.forEach((line) => (line.textContent = "Kontingentaktualisierungsinformationen")));
  const over = await page.locator(".fui-card-content").evaluateAll((contents) =>
    contents.flatMap((content) => {
      const { left, right } = content.getBoundingClientRect();
      const margin = parseFloat(getComputedStyle(content).paddingInlineStart) - 1;
      const parts = [...content.querySelectorAll("p, span, strong, time, dt, dd, summary")].filter((part) => !part.closest(".fui-table-scroll"));
      const boxes = parts.map((part) => ({ words: part.textContent, box: part.getBoundingClientRect() }));
      return boxes.filter(({ box }) => box.width > 1 && (box.left < left + margin || box.right > right - margin)).map(({ words }) => words);
    }),
  );
  expect(over).toEqual([]);
  // A line that stands on the page breaks it too.
  const beyond = await page.locator(".fb-muted").evaluateAll((lines) =>
    lines.filter((line) => {
      const words = document.createRange();
      words.selectNodeContents(line);
      return words.getBoundingClientRect().right > line.getBoundingClientRect().right + 1;
    }).length,
  );
  expect(beyond).toBe(0);
  // A list to choose from goes under its name, and keeps its words, where there is no room beside it.
  await open(page, "consumption");
  const list = page.locator(".fb-picker > select").first();
  const start = () => list.evaluate((node) => Math.round(node.getBoundingClientRect().left - node.parentElement!.getBoundingClientRect().left));
  expect(await start()).toBeGreaterThan(0);
  await enlarge();
  expect(await start()).toBe(0);
});

test("what explains a source and what identifies a session are read whole, however long they are", async ({ page }) => {
  const cut = (place: Locator) =>
    place.locator(".fui-item-description").evaluateAll((lines) => {
      for (const line of lines) line.firstElementChild!.textContent = "Cannot read one of the logs of this client. ".repeat(12);
      return lines.map((line) => line.scrollHeight - line.clientHeight);
    });
  await open(page, "consumption");
  const consumption = block(page, "Consumption").locator(".fb-consumption").first();
  await consumption.getByText("Source status", { exact: true }).click();
  expect(await cut(consumption)).toEqual([0]);
  await open(page, "keys");
  expect(await cut(page.locator(".fb-sessions").first())).toEqual([0, 0]);
});

test("forced colors: a limit and a warning keep their marks, and what is in a plate has no edge of its own", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "accounts");
  const ink = await page.locator(".fb-notice").first().evaluate((node) => [getComputedStyle(node).color, getComputedStyle(node.querySelector("svg")!).color]);
  expect(ink[0]).toBe(ink[1]);
  const fill = await page.locator(".fui-meter-indicator").nth(1).evaluate((node) => getComputedStyle(node).backgroundColor);
  const track = await page.locator(".fui-meter-track").nth(1).evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(fill).not.toBe(track);
  // The rows of a linked account and the days of a log: a hairline between two, and nothing down their sides.
  const edges = (nodes: Element[]) => nodes.map((node) => [getComputedStyle(node).borderBlockStartWidth, getComputedStyle(node).borderInlineStartWidth]);
  expect(await page.locator("[data-linked]:visible > .fui-card").evaluateAll(edges)).toEqual([["0px", "0px"], ["1px", "0px"]]);
  expect(await page.locator(".fb-days .fui-table-scroll").first().evaluateAll(edges)).toEqual([["0px", "0px"]]);
});
