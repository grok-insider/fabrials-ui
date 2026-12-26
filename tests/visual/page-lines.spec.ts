// The lines of a page in a real browser: what ends a header or a state is on its title's line, a setting's control is on its name's,
// the rule between two settings has the same space on both sides, and a header that stays has a line under it only while something
// is there. The pictures of the benches are in foundation.spec.ts.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { baseline, box, ring, words } from "./geometry";

const open = async (page: Page, id: string, width = 1440) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root > *").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

for (const [kind, line] of [["page", 36], ["section", 24]] as const) {
  test(`a ${kind} header: what is at the end is centred on the title's line and adds no height`, async ({ page }) => {
    await open(page, "tests-structure--headers");
    for (const header of await page.getByTestId(`${kind}-992`).locator(`.fui-${kind}-header:has(.fui-actions)`).all()) {
      const title = await box(header.getByRole("heading"));
      const end = await box(header.locator(".fui-actions > *").last());
      const name = await header.getByRole("heading").innerText();
      expect(title.height, name).toBe(line);
      expect(end.cy, name).toBeCloseTo(title.cy, 0);
      expect(end.right, name).toBeCloseTo((await box(header)).right, 0);
      // A header of one line is as high as that line, whatever stands at its end.
      if (!(await header.locator(".fui-description, .fui-page-breadcrumb, .fui-eyebrow").count())) expect((await box(header)).height, name).toBe(line);
    }
  });
}

test("in a narrow place the actions of a page go under its words, on their edge, and the small one of a section stays", async ({ page }) => {
  await open(page, "tests-structure--headers");
  for (const header of await page.getByTestId("page-358").locator(".fui-page-header:has(.fui-actions)").all()) {
    const heading = await box(header.locator(".fui-page-heading"));
    const first = await box(header.locator(".fui-actions > *").first());
    expect(first.left).toBeCloseTo(heading.left, 0);
    expect(first.top - heading.bottom).toBeGreaterThanOrEqual(16);
  }
  const sections = await page.getByTestId("section-358").locator(".fui-section-header").all();
  for (const header of sections) {
    expect((await box(header.locator(".fui-actions > *").first())).cy).toBeCloseTo((await box(header.getByRole("heading"))).cy, 0);
  }
  // On a phone a button is 44 px, and still clear of what follows the header.
  await page.setViewportSize({ width: 390, height: 900 });
  for (const header of sections) {
    const follows = await header.evaluate((node) => node.getBoundingClientRect().bottom + parseFloat(getComputedStyle(node).marginBlockEnd));
    expect(follows - (await box(header.locator(".fui-actions"))).bottom).toBeGreaterThanOrEqual(8);
  }
});

test("the way back stands over the title, in a slot of its own, and the whole header turns round in right to left", async ({ page }) => {
  await open(page, "tests-structure--headers");
  for (const [header, start, end] of [
    [page.getByTestId("page-992").locator(".fui-page-header").first(), "left", "right"],
    [page.locator('[dir="rtl"] .fui-page-header'), "right", "left"],
  ] as const) {
    const [frame, trail, title, action] = [await box(header), await words(header.locator(".fui-breadcrumb-item").first()), await words(header.getByRole("heading")), await box(header.locator(".fui-actions > *").last())];
    expect(trail[start]).toBeCloseTo(frame[start], 0);
    expect(title[start]).toBeCloseTo(frame[start], 0);
    expect(action[end]).toBeCloseTo(frame[end], 0);
    expect((await box(header.getByRole("heading"))).top - (await box(header.getByRole("navigation"))).bottom).toBeCloseTo(4, 0);
    await expect(header.locator(".fui-eyebrow")).toHaveCount(0);
  }
});

const onTheNames = async (rows: Locator) => {
  for (const [name, control] of [
    ["Appearance", ".fui-toggle-group"],
    ["Display name", "input"],
    ["Days in the bin", ".fui-number-field"],
    ["Blocked senders", ".fui-search-input"],
    ["Read receipts", ".fui-choice-words"],
    ["Sessions", "button"],
  ] as const) {
    const row = rows.getByRole("region", { name });
    expect(Math.abs((await box(row.locator(control).first())).cy - (await box(row.getByRole("heading"))).cy), name).toBeLessThanOrEqual(1);
  }
};

test("a setting: its control is centred on the name's line, a text stands on it, and the rule has 24 px on both sides", async ({ page }) => {
  await open(page, "tests-structure--sections");
  const rows = page.getByTestId("rows-wide");
  const row = (name: string) => rows.getByRole("region", { name });
  const title = (name: string) => row(name).getByRole("heading");
  await onTheNames(rows);
  expect(await baseline(row("Storage").locator(".fui-settings-section-body > p"))).toBeCloseTo(await baseline(title("Storage")), 0);
  expect((await box(row("Connected apps").locator(".fui-settings-section-body > div"))).top).toBeCloseTo((await box(title("Connected apps"))).top, 0);

  const sections = await rows.locator(".fui-settings-section").all();
  for (const [index, section] of sections.entries()) {
    const name = await section.getByRole("heading").innerText();
    const [frame, heading] = [await box(section), await box(section.getByRole("heading"))];
    // The rule is the section's own top edge, 1 px.
    expect(heading.top - frame.top, `over ${name}`).toBeCloseTo(index ? 25 : 0, 0);
    if (index === sections.length - 1) continue;
    const ends = await Promise.all([".fui-settings-section-intro", ".fui-settings-section-body > *"].map(async (part) => (await box(section.locator(part).first())).bottom));
    // A control on its own reaches 8 px over and under the name's line, the same on both sides.
    expect(frame.bottom - Math.max(...ends), `under ${name}`).toBeCloseTo(["Display name", "Days in the bin"].includes(name) ? 16 : 24, 0);
  }
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the controls of a setting are 44 px high and still on the name's line, where there is room beside it", async ({ page }) => {
    await open(page, "tests-structure--sections", 1024);
    const rows = page.getByTestId("rows-wide");
    expect((await box(rows.getByRole("region", { name: "Display name" }).locator("input"))).height).toBe(44);
    await onTheNames(rows);
  });
});

test("on a phone every control of a setting goes under its words, on their edge", async ({ page }) => {
  await open(page, "tests-structure--sections", 390);
  for (const section of await page.getByTestId("rows-narrow").locator(".fui-settings-section").all()) {
    const intro = await box(section.locator(".fui-settings-section-intro"));
    const control = await box(section.locator(".fui-settings-section-body > *").first());
    expect(control.top - intro.bottom).toBeCloseTo(16, 0);
    expect(control.left).toBeCloseTo(intro.left, 0);
  }
});

test("a state: the icon and the action are on the title's line, and the action goes under the words on a phone", async ({ page }) => {
  await open(page, "tests-feedback--state-panels");
  const panels = page.getByTestId("wide-panels").locator('.fui-state-panel:not([data-align="center"])');
  const heights = new Set<number>();
  for (const panel of await panels.all()) {
    const title = await box(panel.getByRole("heading"));
    expect((await box(panel.locator(".fui-state-icon"))).cy).toBeCloseTo(title.cy, 0);
    if (await panel.getByRole("button").count()) expect((await box(panel.getByRole("button"))).cy).toBeCloseTo(title.cy, 0);
    if (await panel.locator(".fui-description").count()) heights.add((await box(panel)).height);
  }
  // With an action of either size, or without one: the same height.
  expect(heights.size).toBe(1);
  await page.setViewportSize({ width: 390, height: 900 });
  for (const panel of await panels.filter({ has: page.getByRole("button") }).all()) {
    const [title, action] = [await box(panel.getByRole("heading")), await box(panel.getByRole("button"))];
    expect(action.left).toBeCloseTo(title.left, 0);
    expect(action.top).toBeGreaterThan(title.bottom);
  }
});

test("in an answer: what a step holds ends where its row does, a suggestion of two lines has air round it, and a source stands against the full stop", async ({ page }) => {
  await open(page, "tests-tool-calls--pieces");
  const steps = await page.locator(".fui-activity:has(> .fui-collapsible-panel .fui-activity-body)").all();
  expect(steps.length).toBeGreaterThan(4);
  for (const step of steps) {
    const end = (await step.evaluate((node) => getComputedStyle(node).direction)) === "rtl" ? "left" : "right";
    expect((await box(step.locator(".fui-activity-body")))[end]).toBeCloseTo((await box(step.locator(".fui-activity-row").first()))[end], 0);
  }
  for (const chip of await page.locator(".fui-suggestion-chip").all()) expect((await words(chip)).top - (await box(chip)).top, await chip.innerText()).toBeGreaterThanOrEqual(7);
  await open(page, "tests-ai-chat--messages");
  const gaps = await page.locator(".fui-citation-chip").evaluateAll((chips) =>
    chips.map((chip) => {
      const after = document.createRange();
      after.selectNode(chip.nextSibling ?? chip.parentElement!.nextSibling!);
      return after.getBoundingClientRect().left - chip.getBoundingClientRect().right;
    }),
  );
  expect(gaps).toEqual([0, 0]);
});

test("the glyph that opens the sidebar stands on the page's edge, over the title, and its ring is whole in the gutter", async ({ page }) => {
  for (const width of [1440, 390]) {
    await open(page, "patterns-product-pages--console", width);
    const trigger = page.locator(".fui-workspace-header > .fui-sidebar-trigger");
    const title = await box(page.getByRole("heading", { level: 1 }));
    expect((await box(trigger.locator(".fui-sidebar-trigger-icon"))).left, `${width} px`).toBeCloseTo(title.left, 0);
    for (let stops = 0; stops < 60 && !(await trigger.evaluate((node) => node === document.activeElement)); stops++) await page.keyboard.press("Tab");
    await expect(trigger).toBeFocused();
    expect((await ring(trigger))!.left, `${width} px`).toBeGreaterThanOrEqual(0);
  }
});

test("on a phone the keys at the two ends of the bar over a framed page have their whole ring", async ({ page }) => {
  await open(page, "tests-shell-0-12--pieces", 390);
  const inset = page.locator(".fui-sidebar-inset-framed").first();
  const edge = await box(inset);
  for (const name of ["Toggle navigation", "New report"]) {
    const key = inset.locator(".fui-sidebar-inset-header").getByRole("button", { name });
    await key.focus();
    const around = (await ring(key))!;
    expect(around.left, name).toBeGreaterThanOrEqual(edge.left);
    expect(around.right, name).toBeLessThanOrEqual(edge.right);
  }
});

test("a name that is edited in its row has its whole ring and its whole field", async ({ page }) => {
  await open(page, "tests-shell-0-12--pieces");
  const button = page.locator(".fui-sidebar-menu-button:has(> .fui-editable-text)");
  const name = button.locator("> .fui-editable-text");
  // Its own box cuts nothing. The row does, and has room for both.
  await expect(name).toHaveCSS("overflow-x", "visible");
  await button.scrollIntoViewIfNeeded();
  const row = await box(button);
  const value = name.locator(".fui-editable-text-value");
  await value.focus();
  const around = (await ring(value))!;
  await value.dblclick();
  for (const [what, edges] of [["ring", around], ["field", await box(name.getByRole("textbox"))]] as const) {
    expect(edges.left, what).toBeGreaterThanOrEqual(row.left);
    expect(edges.right, what).toBeLessThanOrEqual(row.right);
    expect(edges.top, what).toBeGreaterThanOrEqual(row.top);
    expect(edges.bottom, what).toBeLessThanOrEqual(row.bottom);
  }
});

test("a bar is 56 px and its line at every width, with its keys on whole pixels and level with the product in the sidebar", async ({ page }) => {
  for (const width of [1440, 390]) {
    for (const [id, bar] of [
      ["patterns-product-pages--console", ".fui-workspace-header"],
      ["patterns-product-pages--public-site", ".fui-site-header"],
      ["tests-shell-0-12--pieces", ".fui-sidebar-inset-header"],
    ] as const) {
      await open(page, id, width);
      const { height, levels } = await page.locator(bar).locator("visible=true").first().evaluate((node) => {
        const { top, height } = node.getBoundingClientRect();
        const keys = [...node.querySelectorAll("button")].filter((key) => key.checkVisibility()).map((key) => key.getBoundingClientRect());
        return { height, levels: keys.map((key) => key.top + key.height / 2 - top) };
      });
      expect(height, `${id} ${width}`).toBe(57);
      expect([...new Set(levels)], `${id} ${width}`).toEqual([28]);
    }
  }
  await open(page, "patterns-product-pages--console");
  const [product, trigger] = [await box(page.locator(".fui-sidebar .fui-lockup")), await box(page.locator(".fui-workspace-header > .fui-sidebar-trigger"))];
  expect(product.cy).toBeCloseTo(trigger.cy, 0);
});

test("a header that stays is on the page's own tone, with a line only while something is under it", async ({ page }) => {
  for (const [id, header] of [["patterns-product-pages--public-site", ".fui-site-header"], ["patterns-product-pages--console", ".fui-workspace-header"]] as const) {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page, id);
    const look = () =>
      page.locator(header).evaluate((node) => {
        const style = getComputedStyle(node);
        return { tone: style.backgroundColor, glass: style.backdropFilter, line: style.borderBottomWidth, covered: getComputedStyle(node, "::after").opacity === "1", top: node.getBoundingClientRect().top };
      });
    const rest = await look();
    expect(rest, header).toEqual({ tone: await page.evaluate(() => getComputedStyle(document.body).backgroundColor), glass: "none", line: "1px", covered: true, top: 0 });
    await page.evaluate(() => scrollTo(0, 200));
    await expect.poll(look, header).toEqual({ ...rest, covered: false });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(() => page.locator(header).evaluate((node) => getComputedStyle(node, "::after").animationName)).toBe("none");
    expect((await look()).line).toBe("1px");
  }
});
