// The calendar's keyboard and the date pickers in a real browser: focus, month changes, the plate of a range, the popover and the
// form value.
import { chromium, expect, test, webkit, type Locator, type Page } from "@playwright/test";
import { references } from "./references";

const day = (scope: Locator, iso: string) => scope.locator(`[data-day="${iso}"]:not([data-outside])`);
const popover = (page: Page) => page.locator(".fui-date-picker-popover");
const picker = (page: Page, name: string) => page.getByRole("combobox", { name });

/** How far the month keys are from the middle of the last two columns of days. */
const keysOff = (calendar: Locator) =>
  calendar.evaluate((node) => {
    const middles = (selector: string) =>
      [...node.querySelectorAll(selector)].map((element) => element.getBoundingClientRect()).map((box) => box.left + box.width / 2);
    const columns = middles(".fui-calendar-month:last-child th").slice(-2);
    return Math.max(...middles(".fui-calendar-nav button").map((key, at) => Math.abs(key - columns[at]!)));
  });

const open = async (page: Page, id: string, width = 1440, height = 1000) => {
  await page.setViewportSize({ width, height });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

references("date-range-picker", "tests-dates--pickers", {
  ready: "#storybook-root h1",
  prepare: async (page) => {
    await picker(page, "Trip").click();
    await expect(popover(page)).toBeVisible();
  },
});

test("calendar: one tab stop on the chosen day; arrows, Home, End and Page keys move; Enter chooses", async ({ page }) => {
  await open(page, "tests-dates--calendars");
  const calendar = page.locator(".fui-calendar").first();
  await calendar.getByRole("button", { name: "Next month" }).focus();
  await page.keyboard.press("Tab");
  await expect(day(calendar, "2026-11-12")).toBeFocused();
  expect(await calendar.locator('[data-slot="calendar-day"][tabindex="0"]').count()).toBe(1);
  await page.keyboard.press("ArrowRight");
  await expect(day(calendar, "2026-11-13")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(day(calendar, "2026-11-20")).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect(calendar.getByText("December 2026")).toBeVisible();
  await expect(day(calendar, "2026-12-20")).toBeFocused();
  await page.keyboard.press("Home");
  await expect(day(calendar, "2026-12-14")).toBeFocused();
  await page.keyboard.press("End");
  await expect(day(calendar, "2026-12-20")).toBeFocused();
  await page.keyboard.press("Shift+PageUp");
  await expect(calendar.getByText("December 2025")).toBeVisible();
  await page.keyboard.press("Shift+PageDown");
  await page.keyboard.press("Enter");
  await expect(calendar.locator("td[aria-selected=true]")).toHaveCount(1);
  await expect(calendar.locator("td[aria-selected=true] button")).toHaveAttribute("data-day", "2026-12-20");
  await expect(calendar.locator("td[aria-selected=true] button")).toHaveAccessibleName(/Sunday,? 20 December 2026/);
  await expect(day(calendar, "2026-12-05")).not.toHaveAttribute("aria-current");
});

test("calendar: disabled days are passed over by the arrows but cannot be chosen", async ({ page }) => {
  await open(page, "tests-dates--calendars");
  const calendar = page.locator(".fui-calendar").nth(1);
  await day(calendar, "2026-11-20").focus();
  await page.keyboard.press("ArrowRight");
  const saturday = day(calendar, "2026-11-21");
  await expect(saturday).toBeFocused();
  await expect(saturday).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  await expect(calendar.locator("td[aria-selected=true] button")).toHaveAttribute("data-day", "2026-11-20");
  // Dimmed is the one sign: its number is neither struck through nor see-through.
  const [off, on] = await Promise.all([saturday, day(calendar, "2026-11-19")].map((node) => node.evaluate((button) => {
    const { color, opacity, textDecorationLine } = getComputedStyle(button);
    return { color, opacity, textDecorationLine };
  })));
  expect(off).toMatchObject({ opacity: "1", textDecorationLine: "none" });
  expect(off!.color).not.toBe(on!.color);
});

test("a month key that reaches the last month turns off and keeps the focus, and the arrows stop there too", async ({ page }) => {
  await open(page, "tests-dates--calendars");
  const calendar = page.locator(".fui-calendar").nth(2);
  const [before, next] = ["Previous month", "Next month"].map((name) => calendar.getByRole("button", { name }));
  await expect(before!).toBeDisabled();
  await next!.focus();
  await page.keyboard.press("Enter");
  await expect(calendar.getByText("December 2026")).toBeVisible();
  // Not `disabled`: Chrome alone leaves the focus on a button that is.
  await expect(next!).toHaveAttribute("aria-disabled", "true");
  await expect(next!).not.toHaveAttribute("disabled");
  await expect(next!).toBeFocused();
  await expect(before!).toBeEnabled();
  await page.keyboard.press("Tab");
  await page.keyboard.press("PageDown");
  await expect(day(calendar, "2026-12-31")).toBeFocused();
});

test("each month key stands over the middle of a column, and a month is as tall with its neighbours' days as without", async ({ page }) => {
  await open(page, "tests-dates--calendars");
  for (const calendar of await page.locator(".fui-calendar").all()) expect(await keysOff(calendar)).toBeLessThan(0.1);
  const heights = await page.locator(".fui-calendar-grid").evaluateAll((grids) => grids.map((grid) => grid.getBoundingClientRect().height));
  expect(new Set(heights).size).toBe(1);
});

test("a day of the month after is chosen where it stands, and the calendar goes to its month with the focus", async ({ page }) => {
  await open(page, "tests-dates--calendars");
  const calendar = page.locator(".fui-calendar").first();
  await calendar.locator('[data-day="2026-12-04"]').click();
  await expect(calendar.getByText("December 2026")).toBeVisible();
  await expect(day(calendar, "2026-12-04")).toBeFocused();
  await expect(calendar.locator("td[aria-selected=true] button")).toHaveAttribute("data-day", "2026-12-04");
  await page.keyboard.press("ArrowRight");
  await expect(day(calendar, "2026-12-05")).toBeFocused();
});

test("a range is one plate between its two ends, and follows the pointer while it has only one", async ({ page }) => {
  await open(page, "tests-dates--calendars");
  const calendar = page.locator('.fui-calendar[data-mode="range"]').first();
  const plate = calendar.locator("td[data-in-range]");
  await expect(plate).toHaveCount(24);
  // Inside a week nothing parts one day of it from the next, and it is rounded at both ends of each row.
  const rows = await calendar.locator("tbody tr:has([data-in-range])").evaluateAll((weeks) =>
    weeks.map((week) => {
      const days = [...week.querySelectorAll("td[data-in-range]")];
      const boxes = days.map((node) => node.getBoundingClientRect());
      const corners = days.map((node) => getComputedStyle(node)).map((style) => [style.borderStartStartRadius, style.borderStartEndRadius]);
      return {
        gaps: boxes.slice(1).map((box, index) => box.left - boxes[index]!.right),
        ends: [corners[0]![0], corners.at(-1)![1]],
        inside: corners.flatMap(([start, end], index) => [index ? start : "0px", index < days.length - 1 ? end : "0px"]),
      };
    }),
  );
  expect(rows).toHaveLength(5);
  for (const row of rows) {
    expect(row.gaps.every((gap) => gap === 0)).toBe(true);
    expect(row.ends).toEqual(["4px", "4px"]);
    expect(new Set(row.inside)).toEqual(new Set(["0px"]));
  }

  await day(calendar, "2026-11-23").click();
  await expect(calendar).toHaveAttribute("data-range", "partial");
  await expect(plate).toHaveCount(0);
  await day(calendar, "2026-12-03").hover();
  await expect(calendar).toHaveAttribute("data-preview", "");
  await expect(plate).toHaveCount(11);
  await expect(calendar.locator("td[aria-selected=true]")).toHaveCount(1);
  // Of the next day the pointer crosses, and of no other, something is written.
  await calendar.evaluate((node) => {
    const seen = new Set<Node>();
    new MutationObserver((records) => records.forEach((record) => seen.add(record.target))).observe(node, { subtree: true, childList: true, characterData: true, attributes: true });
    Object.assign(window, { seen });
  });
  await day(calendar, "2026-12-04").hover();
  await expect(plate).toHaveCount(12);
  expect(await page.evaluate(() => [...(window as unknown as { seen: Set<Element> }).seen].map((node) => node.querySelector("[data-day]")?.getAttribute("data-day")))).toEqual(["2026-12-04"]);
  // It turns back when the pointer goes before the first end, and the keyboard draws it as well.
  await day(calendar, "2026-11-20").hover();
  await expect(plate).toHaveCount(4);
  await page.mouse.move(2, 2);
  await expect(plate).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(plate).toHaveCount(3);
  await day(calendar, "2026-12-03").click();
  await expect(calendar).toHaveAttribute("data-range", "complete");
  await expect(calendar.locator("td[aria-selected=true]")).toHaveCount(11);
});

test("right to left, the left arrow goes on a day, which is the one at its left", async ({ page }) => {
  await open(page, "tests-dates--calendars");
  const calendar = page.locator(".fui-calendar:dir(rtl)").first();
  await day(calendar, "2026-11-10").focus();
  const from = (await page.locator("*:focus").boundingBox())!;
  await page.keyboard.press("ArrowLeft");
  await expect(day(calendar, "2026-11-11")).toBeFocused();
  expect((await page.locator("*:focus").boundingBox())!.x).toBeLessThan(from.x);
});

test("date picker: opens on the chosen day, Enter chooses and closes, focus returns, the form gets yyyy-mm-dd", async ({ page }) => {
  await open(page, "tests-dates--pickers");
  const trigger = picker(page, "Due date");
  const clear = page.locator(".fui-date-picker").first().getByRole("button", { name: "Clear date" });
  await expect(trigger).toHaveText("12 Nov 2026");
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Pick a date" })).toBeVisible();
  await expect(day(popover(page), "2026-11-12")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(popover(page)).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText("13 Nov 2026");
  await expect(page.locator('input[type=hidden][name="due"]')).toHaveValue("2026-11-13");
  await page.keyboard.press("ArrowDown");
  await expect(day(popover(page), "2026-11-13")).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect(day(popover(page), "2026-12-13")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(day(popover(page), "2026-12-14")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popover(page)).toBeHidden();
  await expect(trigger).toHaveText("13 Nov 2026");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(clear).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveText("Pick a date");
  await expect(trigger).toBeFocused();
  await expect(clear).toHaveCount(0);
  await expect(page.locator('input[type=hidden][name="due"]')).toHaveValue("");
});

test("a picker says its label and its date, and that it is wrong or needed", async ({ page }) => {
  await open(page, "tests-dates--pickers");
  // The name is the label's, and the date is what the control holds: a plain button with a label would never say it.
  await expect(page.locator(".fui-field").filter({ has: page.getByText("Due date") })).toMatchAriaSnapshot(`
    - text: Due date
    - combobox "Due date": 12 Nov 2026
    - button "Clear date"
  `);
  await expect(picker(page, "Renewal")).toHaveAttribute("aria-invalid", "true");
  await expect(picker(page, "Renewal")).toHaveAccessibleDescription("Choose a date after the first payment.");
  await expect(picker(page, "Report period")).toHaveAttribute("aria-required", "true");
  await expect(picker(page, "Locked")).toBeDisabled();
});

test("date range picker: the second choice ends the range and closes; the trigger reads the range", async ({ page }) => {
  await open(page, "tests-dates--pickers");
  const trigger = picker(page, "Report period");
  await trigger.click();
  await day(popover(page), "2026-11-10").click();
  await expect(popover(page)).toBeVisible();
  await expect(trigger).toHaveText("10 Nov 2026 –");
  await day(popover(page), "2026-11-14").click();
  await expect(popover(page)).toBeHidden();
  await expect(trigger).toHaveText(/10\s?–\s?14 Nov 2026/);
});

for (const engine of [chromium, webkit])
  test(`on touch a day is 44 px, and in a card or a window with less room the days and the month keys give way together, ${engine.name()}`, async ({ baseURL }) => {
    const browser = await engine.launch();
    const page = await browser.newPage({ baseURL, hasTouch: true, isMobile: true });
    const over = (locator: Locator) => locator.evaluate((node) => node.scrollWidth - node.clientWidth);
    await open(page, "tests-dates--calendars", 390, 844);
    const calendars = page.locator(".fui-calendar");
    const size = (at: number) => calendars.nth(at).locator("[data-day]").first().evaluate((node) => [node.clientWidth, node.clientHeight]);
    // The one with two months has the room of the page; the others stand in plates of 312 px.
    expect(await size(3)).toEqual([44, 44]);
    expect(await size(0)).toEqual([37, 44]);
    for (const calendar of await calendars.all()) {
      expect(await over(calendar)).toBe(0);
      expect(await keysOff(calendar)).toBeLessThan(0.1);
    }
    await open(page, "tests-dates--pickers", 320, 640);
    await picker(page, "Trip").click();
    await expect(popover(page)).toBeVisible();
    expect(await over(popover(page))).toBe(0);
    await browser.close();
  });

test("a narrow window has room for one month of the range, and the range goes on in the next", async ({ page }) => {
  await open(page, "tests-dates--pickers");
  await page.setViewportSize({ width: 390, height: 844 });
  await picker(page, "Trip").click();
  await expect(popover(page).locator(".fui-calendar-month")).toHaveCount(1);
  const box = (await popover(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(await popover(page).evaluate((node) => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(0);
  await popover(page).getByRole("button", { name: "Next month" }).click();
  await expect(popover(page).getByText("January 2027")).toBeVisible();
  await expect(popover(page).locator("[data-day][data-selected]")).toHaveAttribute("data-day", "2027-01-04");
});
