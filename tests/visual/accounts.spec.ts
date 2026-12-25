import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";
import { es } from "../../stories/accounts-es";
import {
  apiKeyFieldsLabels,
  apiKeyFormLabels,
  balanceCardLabels,
  consumptionViewLabels,
  linkedAccountUsageLabels,
  migrationReviewLabels,
  observationStatusLabels,
  privateHistoryLabels,
  providerCardLabels,
  resetInventoryLabels,
  routingExplanationLabels,
  routingPolicyFormLabels,
  synchronizedAccountsLabels,
} from "../../packages/ai-ui/src/accounts-labels";

// The accounts and usage family in fixed states. The clock is fixed so every "Updated 09:58" and every reset credit reads the
// same on every run, and the proposals that come from a promise are awaited before the picture is taken.
const STORY = "/iframe.html?id=tests-accounts-and-usage--pieces&viewMode=story";
const NOW = "2026-03-12T09:00:00Z";

async function open(page: Page, theme = "light") {
  await page.clock.setFixedTime(NOW);
  await page.goto(`${STORY}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await settle(page);
}

/** Everything a promise brings: the consumption, the history and the sessions of a migration. One of each never answers. */
async function settle(page: Page) {
  await expect(page.getByText("Loading consumption…")).toHaveCount(1);
  await expect(page.getByText("No consumption synchronized yet")).toBeVisible();
  await expect(page.getByText("No synchronized observations yet")).toBeVisible();
  await expect(page.getByText("The relay did not answer. Try again in a minute.")).toHaveCount(3);
  await expect(page.getByText("migration-ada-expired")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const block = (page: Page, name: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name, exact: true }) }).last();

references("accounts", "tests-accounts-and-usage--pieces", { now: NOW, prepare: settle });

test("the key form is a keyboard form: three fields in order, Enter saves, the key is a password and is emptied", async ({ page }) => {
  await open(page);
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
  await open(page);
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
  await open(page);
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
  await open(page);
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
  await expect(key("Copied")).toBeFocused();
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
  await open(page);
  const provider = block(page, "A provider");
  const expiry = provider.locator("summary", { hasText: "Expiry dates" }).first();
  await expiry.focus();
  await page.keyboard.press("Enter");
  await expect(expiry.locator("xpath=..")).toHaveAttribute("open", "");
  await expect(provider.getByText("Reset 1").first()).toBeVisible();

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
  await open(page);
  const consumption = block(page, "Consumption").locator(".fb-consumption").first();
  const group = consumption.getByRole("combobox", { name: "Group by", exact: true });
  await expect(group).toHaveValue("daily");
  await group.focus();
  await page.keyboard.press("m");
  await expect(group).toHaveValue("models");
  const table = consumption.getByRole("table", { name: "Consumption breakdown", exact: true });
  await expect(table.getByRole("columnheader")).toHaveText(["Model", "Requests", "Tokens", "Known cost"]);
  await expect(table.getByRole("rowheader")).toHaveText(["grok-4.7-fast", "gpt-6-sol", "grok-4.7"]);
  const ends = await table.locator("tbody td:last-child").evaluateAll((cells) =>
    cells.map((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell.lastChild!);
      return Math.round(range.getBoundingClientRect().right);
    }),
  );
  expect(new Set(ends).size).toBe(1);
});

test("the three figures fill their plate at every width", async ({ page }) => {
  await open(page);
  const figures = block(page, "Consumption").locator(".fui-stat-group").first();
  for (const width of [1440, 768, 390, 320]) {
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
  }
});

test("what an account's installations say opens from the keyboard, on the line of the card's text and without a plate of its own", async ({ page }) => {
  await open(page);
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

test("the Spanish frame says nothing in the defaults' English", async ({ page }) => {
  await open(page);
  const frame = block(page, "En español");
  const spoken = [
    (await frame.innerText()).replace(/\s+/g, " "),
    (await frame.evaluate((node) =>
      [...node.querySelectorAll("[aria-label], [title], [placeholder]")]
        .map((element) => ["aria-label", "title", "placeholder"].map((name) => element.getAttribute(name)).filter(Boolean).join(" "))
        .join(" "),
    )).replace(/\s+/g, " "),
  ].join(" ");
  const pairs = [
    [routingExplanationLabels, es.routingExplanation],
    [routingPolicyFormLabels, es.routingPolicyForm],
    [resetInventoryLabels, es.resetInventory],
    [observationStatusLabels, es.observationStatus],
    [balanceCardLabels, es.balanceCard],
    [providerCardLabels, es.providerCard],
    [linkedAccountUsageLabels, es.linkedAccountUsage],
    [consumptionViewLabels, es.consumptionView],
    [apiKeyFormLabels, es.apiKeyForm],
    [apiKeyFieldsLabels, es.apiKeyFields],
    [migrationReviewLabels, es.migrationReview],
    [synchronizedAccountsLabels, es.synchronizedAccounts],
    [privateHistoryLabels, es.privateHistory],
  ] as const;
  const left: string[] = [];
  for (const [english, spanish] of pairs) {
    const translated = new Set(words(spanish));
    for (const word of words(english)) {
      // "Tokens" is the same word in both languages: only a word that the Spanish keeps in English is a leak.
      if (word.length > 3 && !translated.has(word) && whole(spoken, word)) left.push(word);
    }
  }
  expect([...new Set(left)]).toEqual([]);
  // And the numbers follow the language too: a Spanish total writes its thousands with a dot.
  await expect(frame.getByText("322.560")).toBeVisible();
  await expect(frame.getByText("12,34 US$")).toBeVisible();
});

test("the right-to-left frame mirrors the rows and the labels", async ({ page }) => {
  await open(page);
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
});

test("forced colors: a limit and a warning keep their marks", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const ink = await page.locator(".fb-notice").first().evaluate((node) => [getComputedStyle(node).color, getComputedStyle(node.querySelector("svg")!).color]);
  expect(ink[0]).toBe(ink[1]);
  const fill = await page.locator(".fui-meter-indicator").nth(1).evaluate((node) => getComputedStyle(node).backgroundColor);
  const track = await page.locator(".fui-meter-track").nth(1).evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(fill).not.toBe(track);
});

/** The word on its own, never the front of a longer one: "Client" is not inside "Cliente". */
function whole(text: string, word: string) {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}\\p{N}]|$)`, "u").test(text);
}

/** Every default string inside a labels object, so a whole frame can be checked against all of them at once. */
function words(value: unknown, found: string[] = []): string[] {
  if (typeof value === "string") found.push(value);
  else if (typeof value === "function") {
    try {
      const text = (value as (...args: string[]) => unknown)("1", "2");
      if (typeof text === "string") found.push(text);
    } catch {
      // A label that needs a number says nothing with two words.
    }
  } else if (value !== null && typeof value === "object") for (const child of Object.values(value)) words(child, found);
  return found;
}
