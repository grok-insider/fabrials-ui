// The sidebar in a real browser: its shortcut and cookie, the phone sheet and what closes it, rings drawn inside the rows,
// the action centred on its row with a 44 px target under a finger, both writing directions, and the current row's tokens.
// Assertions read state and geometry; the references are of the two benches at rest.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { box, words } from "./geometry";
import { references } from "./references";

const STORY = "tests-sidebar--pieces";
const SHAPES = "tests-sidebar--shapes";

references("sidebar", STORY);
references("sidebar-shapes", SHAPES);

async function open(page: Page, story = STORY) {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const ring = (locator: Locator) =>
  locator.evaluate((node) => {
    const style = getComputedStyle(node);
    return { style: style.outlineStyle, width: style.outlineWidth, offset: parseFloat(style.outlineOffset) };
  });

test("in the open sidebar the product, the labels and the icons share one line, the names another, and the counts end on one", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, SHAPES);
  const shape = page.getByTestId("shape-beside-the-page");
  const frame = (await box(shape.locator(".fui-sidebar-container"))).left;
  const labels = shape.locator(".fui-sidebar-group-label");
  const row = (name: string) => shape.getByRole("button", { name, exact: true }).first();
  const first = (await words(labels.first())).left;
  expect(first - frame).toBeCloseTo(20, 1);
  expect((await words(labels.nth(1))).left).toBeCloseTo(first, 1);
  expect((await box(shape.locator(".fui-lockup-mark svg"))).left).toBeCloseTo(first, 1);
  for (const name of ["Overview", "Projects", "Reports"]) expect((await box(row(name).locator("svg"))).left, name).toBeCloseTo(first, 1);
  // The name of the product, of a row, of a row under it and of a row led by a mark.
  const name = (await words(row("Overview").locator("span"))).left;
  expect((await words(shape.locator(".fui-lockup-product"))).left).toBeCloseTo(name, 0);
  expect((await words(shape.locator(".fui-sidebar-menu-sub-button span").first())).left).toBeCloseTo(name, 1);
  expect((await words(shape.locator(".fui-sidebar-group").nth(1).locator(".fui-sidebar-menu-button > span:last-child").first())).left).toBeCloseTo(name, 1);
  // A count that floats over its row, a count inside its row, and a state inside its row.
  const floating = await box(shape.locator(".fui-sidebar-menu-item > .fui-sidebar-menu-badge"));
  const inside = await box(shape.locator(".fui-sidebar-menu-button > .fui-sidebar-menu-badge"));
  expect(floating.right).toBeCloseTo(inside.right, 1);
  expect(floating.height).toBe(inside.height);
  const state = await box(shape.locator(".fui-status-dot"));
  expect(state.right).toBeCloseTo(inside.right, 1);
  expect(state.cy).toBeCloseTo((await box(shape.locator(".fui-sidebar-menu-button").filter({ has: page.locator(".fui-status-dot") }))).cy, 1);
  // The product's name is on the line of the page's own bar.
  expect((await box(shape.locator(".fui-lockup"))).cy).toBeCloseTo((await box(shape.locator(".fui-sidebar-trigger"))).cy, 1);
});

test("folded away, the sidebar has no tab stop and says nothing; its rail still brings it back", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, SHAPES);
  for (const id of ["shape-folded-away", "shape-folded-away-on-the-right"]) {
    const shape = page.getByTestId(id);
    const sidebar = shape.locator(".fui-sidebar");
    await expect(sidebar).toHaveAttribute("data-collapsible", "offcanvas");
    // What a screen reader finds is the page, the trigger and the rail, which is a pointer's: no row, no search, no account.
    await expect(shape.getByRole("link")).toHaveCount(0);
    await expect(shape.getByRole("button")).toHaveCount(2);
    await expect(shape.getByRole("button", { name: "Toggle navigation" })).toHaveCount(2);
    await shape.locator(".fui-sidebar-trigger").focus();
    for (const key of ["Tab", "Shift+Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest(".fui-sidebar"))), `${id} ${key}`).toBe(false);
    }
    // The rail straddles the edge the sidebar left by.
    await shape.scrollIntoViewIfNeeded();
    const frame = await box(shape);
    const rail = await box(shape.locator(".fui-sidebar-rail"));
    expect(Math.abs(rail.cx - (id.endsWith("right") ? frame.right : frame.left)), id).toBeLessThanOrEqual(1);
    await page.mouse.click(id.endsWith("right") ? frame.right - 4 : frame.left + 4, frame.cy);
    await expect(sidebar).toHaveAttribute("data-state", "expanded");
    await expect(shape.getByRole("button", { name: "Overview" })).toBeVisible();
  }
});

test("folding to icons keeps the row a person is on, under the same name, and gives it its tooltip", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, SHAPES);
  const shape = page.getByTestId("shape-folded-to-icons");
  const sidebar = shape.locator(".fui-sidebar");
  const fold = () => shape.locator(".fui-sidebar-trigger").evaluate((node: HTMLElement) => node.click());
  await fold();
  await expect(sidebar).toHaveAttribute("data-state", "expanded");
  const row = shape.getByRole("button", { name: "Members" });
  await row.focus();
  await row.evaluate((node) => {
    (node as HTMLElement & { seen?: boolean }).seen = true;
  });
  await page.waitForTimeout(700);
  await expect(page.locator(".fui-tooltip")).toHaveCount(0);
  await fold();
  await expect(sidebar).toHaveAttribute("data-collapsible", "icon");
  await expect(row).toBeFocused();
  expect(await row.evaluate((node) => (node as HTMLElement & { seen?: boolean }).seen)).toBe(true);
  await expect(row).toHaveAccessibleName(/^Members/);
  await page.keyboard.press("Tab");
  await expect(shape.getByRole("button", { name: "Reports" })).toBeFocused();
  await expect(page.locator(".fui-tooltip")).toHaveText("Reports");
  await page.keyboard.press("Escape");
  await expect(page.locator(".fui-tooltip")).toHaveCount(0);
});

test("folded to icons, everything stands on one line and every icon is a target from edge to edge", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, SHAPES);
  for (const id of ["shape-folded-to-icons", "shape-floating-icons", "shape-icons-around-the-page"]) {
    const shape = page.getByTestId(id);
    // A browser that looks for a name, or a host that shows a row, takes nothing out of its place.
    await shape.locator(".fui-sidebar-menu-button > span:last-child").evaluateAll((names) => names.forEach((name) => name.scrollIntoView({ inline: "center" })));
    await shape.scrollIntoViewIfNeeded();
    const inner = await box(shape.locator(".fui-sidebar-inner"));
    const pictures = shape.locator(".fui-sidebar :is(.fui-lockup-mark svg, .fui-sidebar-menu-button > :first-child)");
    expect(await pictures.count()).toBe(9);
    for (const picture of await pictures.all()) expect(Math.abs((await box(picture)).cx - inner.cx), id).toBeLessThanOrEqual(0.5);
    // The labels of the groups are out of sight and out of the pointer's way: each icon answers over its whole height.
    const covered = await shape.locator(".fui-sidebar-menu-button").evaluateAll((rows) =>
      rows.filter((row) => {
        const { left, top, width, height } = row.getBoundingClientRect();
        return [1, height / 2, height - 1].some((y) => !row.contains(document.elementFromPoint(left + width / 2, top + y)));
      }).length,
    );
    expect(covered, id).toBe(0);
    await expect(shape.getByText("Accounts")).toHaveCSS("clip-path", "inset(50%)");
  }
});

test("folded to icons, Tab stops at the rows and at nothing that cannot be seen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  const sidebar = page.locator('.fui-sidebar[data-collapsible="icon"]').first();
  // The group whose name folds it, as in shadcn's examples.
  await sidebar.locator(".fui-sidebar-group-label").evaluate((node) => {
    const name = document.createElement("button");
    name.className = node.className;
    name.textContent = node.textContent;
    node.replaceWith(name);
  });
  await sidebar.getByRole("button", { name: "Settings" }).focus();
  const stops: string[] = [];
  const stop = () => page.evaluate(() => (document.activeElement?.closest(".fui-sidebar") ? document.activeElement.textContent : null));
  for (let name = await stop(); name; name = await stop()) {
    stops.push(name);
    expect(await page.evaluate(() => document.activeElement!.getBoundingClientRect().width), name).toBe(36);
    await page.keyboard.press("Shift+Tab");
  }
  expect(stops).toEqual(["Settings", "Reports", "Members3", "Invoices", "Projects", "Overview"]);
});

test("folded to icons, the row that holds the current one stands for it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, SHAPES);
  const row = (shape: string, name: string) => page.getByTestId(shape).getByRole("button", { name, exact: true });
  const fill = (locator: Locator) => locator.evaluate((node) => getComputedStyle(node).backgroundColor);
  const current = await fill(row("shape-folded-to-icons", "Overview"));
  const holds = row("shape-icons-around-the-page", "Projects");
  expect(await fill(holds)).toBe(current);
  const icon = (locator: Locator) => locator.locator("svg").evaluate((node) => getComputedStyle(node).color);
  expect(await icon(holds)).toBe(await icon(row("shape-folded-to-icons", "Overview")));
  expect(await fill(row("shape-icons-around-the-page", "Invoices"))).not.toBe(current);
  // Open, the row under it says so itself.
  expect(await fill(row("shape-around-the-page-on-the-right", "Projects"))).not.toBe(current);
  await page.emulateMedia({ forcedColors: "active" });
  expect(await holds.evaluate((node) => getComputedStyle(node, "::before").width)).toBe("2px");
});

test("the inset page is a plate with 8 px on every side, wherever the sidebar stands", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, SHAPES);
  for (const id of ["shape-around-the-page", "shape-icons-around-the-page", "shape-around-the-page-on-the-right"]) {
    const shape = page.getByTestId(id);
    // The frame has a 1 px edge of its own; the sidebar's rows end 12 px and its padding 8 px before the plate.
    const frame = await box(shape);
    const sidebar = await box(shape.locator(".fui-sidebar-container"));
    const plate = await box(shape.locator(".fui-sidebar-inset"));
    const right = id.endsWith("right");
    expect(plate.top - frame.top - 1, id).toBeCloseTo(8, 1);
    expect(frame.bottom - 1 - plate.bottom, id).toBeCloseTo(8, 1);
    expect(right ? plate.left - frame.left - 1 : frame.right - 1 - plate.right, id).toBeCloseTo(8, 1);
    expect(right ? sidebar.left : sidebar.right, id).toBeCloseTo(right ? plate.right : plate.left, 1);
  }
});

test("on a phone the sheet is the sidebar: the host's id, class, name and style are on it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, SHAPES);
  await page.getByTestId("shape-beside-the-page").locator(".fui-sidebar-trigger").click();
  const sheet = page.getByRole("dialog", { name: "Beside the page" });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute("id", "beside-the-page");
  await expect(sheet).toHaveClass(/(^| )harbour-sidebar( |$)/);
  expect(await sheet.evaluate((node) => node.style.blockSize)).toBe("100%");
  await expect(sheet).toHaveAccessibleDescription("Primary navigation for this workspace.");
  await expect(page.locator("#beside-the-page")).toHaveCount(1);
});

test("in forced colours the current row and a current row under it keep a bar, and every icon has the ink of its words", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, SHAPES);
  const highlight = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.backgroundColor = "Highlight";
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  });
  const bar = (locator: Locator) =>
    locator.evaluate((node) => {
      const style = getComputedStyle(node, "::before");
      return style.content === "none" ? null : [style.backgroundColor, style.width];
    });
  expect(await bar(page.getByTestId("shape-beside-the-page").getByRole("button", { name: "Overview" }))).toEqual([highlight, "2px"]);
  expect(await bar(page.getByTestId("shape-around-the-page-on-the-right").getByRole("link", { name: "Lighthouse" }))).toEqual([highlight, "2px"]);
  expect(await bar(page.getByTestId("shape-beside-the-page").getByRole("button", { name: "Invoices" }))).toBeNull();
  const inks = await page.locator(".fui-sidebar-menu-button svg").evaluateAll((icons) => icons.map((icon) => [getComputedStyle(icon).color, getComputedStyle(icon.parentElement!).color]));
  expect(inks.length).toBeGreaterThan(20);
  for (const [icon, words] of inks) expect(icon).toBe(words);
});

test("Ctrl+B folds the sidebar and writes the cookie, and leaves the key to a field a person types in", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const shell = page.getByTestId("shell").first();
  const sidebar = shell.locator(".fui-sidebar");
  const cookie = () => page.evaluate(() => document.cookie);
  await expect(sidebar).toHaveAttribute("data-state", "expanded");
  expect(await cookie()).not.toContain("sidebar_state");

  await page.keyboard.press("Control+b");
  await expect(sidebar).toHaveAttribute("data-state", "collapsed");
  await expect(sidebar).toHaveAttribute("data-collapsible", "offcanvas");
  expect(await cookie()).toContain("sidebar_state=false");
  await expect(shell.locator(".fui-sidebar-trigger")).toHaveAttribute("aria-expanded", "false");
  // The other sidebars of the page have no shortcut.
  await expect(page.getByTestId("shell").nth(1).locator(".fui-sidebar")).toHaveAttribute("data-state", "expanded");

  await page.keyboard.press("Control+b");
  await expect(sidebar).toHaveAttribute("data-state", "expanded");
  expect(await cookie()).toContain("sidebar_state=true");

  // Ctrl+B is Bold in an editor: while the caret is in a field, the sidebar stays.
  await shell.getByRole("textbox", { name: "Notes" }).focus();
  await page.keyboard.press("Control+b");
  await expect(sidebar).toHaveAttribute("data-state", "expanded");
  await shell.getByRole("searchbox", { name: "Search projects" }).focus();
  await page.keyboard.press("Control+b");
  await expect(sidebar).toHaveAttribute("data-state", "expanded");
  expect(await cookie()).toContain("sidebar_state=true");
});

test("on a phone the trigger opens a sheet; its close key, Escape and a change of page close it, and focus goes back to the trigger", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const shell = page.getByTestId("shell").first();
  // By class: while the sheet is open the page behind it is inert, so the trigger has no role to be found by.
  const trigger = shell.locator(".fui-sidebar-trigger");
  await expect(trigger).toHaveAccessibleName("Toggle navigation");
  const sheet = page.getByRole("dialog", { name: "Navigation" });
  await expect(shell.locator(".fui-sidebar")).toHaveCount(0);

  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const close = sheet.getByRole("button", { name: "Close navigation" });
  const key = await box(close);
  expect(key.width).toBeGreaterThanOrEqual(44);
  expect(key.height).toBeGreaterThanOrEqual(44);
  // The sheet is at the left edge and its key at the inline end of the header.
  await expect.poll(async () => (await box(sheet)).left).toBe(0);
  const panel = await box(sheet);
  expect(key.right).toBeLessThanOrEqual(panel.right);
  expect(key.left).toBeGreaterThan(panel.cx);
  await page.screenshot({ path: testInfo.outputPath("sheet-open.png") });

  await close.click();
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();

  // A row takes the person to another page: the host's navigation key changes and the sheet closes by itself.
  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Invoices" }).click();
  await expect(sheet).toBeHidden();
  await expect(shell.getByTestId("route")).toHaveText("Page: Invoices");

  // Opening it again on the same page keeps it open: only a change closes it.
  await trigger.click();
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Invoices" })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("on a phone: the default close key has its own row, and a start sidebar in a right-to-left page opens from the right", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  // The third shell asks for the default key (sheetCloseButton) and has none in its header.
  const third = page.getByTestId("shell").nth(2);
  await third.locator(".fui-sidebar-trigger").click();
  const sheet = page.getByRole("dialog", { name: "Navigation" });
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".fui-sidebar-sheet-bar").getByRole("button", { name: "Close navigation" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Close navigation" })).toHaveCount(1);
  const bar = await box(sheet.locator(".fui-sidebar-sheet-bar"));
  const header = await box(sheet.locator(".fui-sidebar-header"));
  expect(bar.bottom).toBeLessThanOrEqual(header.top + 0.5);
  await sheet.getByRole("button", { name: "Close navigation" }).click();
  await expect(sheet).toBeHidden();

  const rtl = page.getByTestId("shell").nth(1);
  await rtl.locator(".fui-sidebar-trigger").click();
  const arabic = page.getByRole("dialog", { name: "التنقل" });
  await expect(arabic).toBeVisible();
  await expect.poll(async () => (await box(arabic)).right).toBe(390);
  const close = arabic.getByRole("button", { name: "أغلق التنقل" });
  expect((await box(close)).cx).toBeLessThan((await box(arabic)).cx);
  await close.click();
  await expect(arabic).toBeHidden();
});

test("the focus ring is drawn inside every row, the sub rows and the action keys", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const shell = page.getByTestId("shell").first();
  // Tab from the search through the sidebar, reading the ring of each kind of stop on the way.
  await shell.getByRole("searchbox", { name: "Search projects" }).focus();
  const seen = new Map<string, { style: string; width: string; offset: number }>();
  for (let step = 0; step < 9; step += 1) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const node = document.activeElement as HTMLElement;
      const style = getComputedStyle(node);
      const kind = [...node.classList].find((name) => name.startsWith("fui-sidebar-")) ?? node.className;
      return { kind, style: style.outlineStyle, width: style.outlineWidth, offset: parseFloat(style.outlineOffset), visible: node.matches(":focus-visible") };
    });
    expect(stop.visible).toBe(true);
    seen.set(stop.kind, stop);
  }
  for (const kind of ["fui-sidebar-group-action", "fui-sidebar-menu-button", "fui-sidebar-menu-action", "fui-sidebar-menu-sub-button"]) {
    expect(seen.get(kind), kind).toMatchObject({ style: "solid", width: "2px", offset: -2 });
  }

  // Small, large and touch rows: Tab from each list's add key to its first row.
  for (const [size, offset] of [["sm", -2], ["lg", -2], ["touch", -4]] as const) {
    const still = page.getByTestId(`still-${size}`);
    await still.getByRole("button", { name: "Add a project" }).focus();
    await page.keyboard.press("Tab");
    const row = still.getByRole("button", { name: "Overview" });
    await expect(row).toBeFocused();
    await expect(row).toHaveAttribute("data-size", size);
    expect(await ring(row), size).toEqual({ style: "solid", width: "2px", offset });
  }

  // WorkspaceShell draws the ring of the plain links in it, and leaves that of a row alone.
  const framed = page.getByTestId("still-default");
  await framed.evaluate((node) => node.classList.add("fui-workspace"));
  const link = framed.getByRole("link", { name: "Lighthouse" });
  await link.focus();
  expect(await ring(link)).toEqual({ style: "solid", width: "2px", offset: -2 });
});

test("the action and the floating count sit centred on their row at its inline end, above a sub menu too", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  for (const [id, height, under] of [["still-default", 34, 30], ["still-sm", 28, 28], ["still-lg", 48, 30], ["still-touch", 44, 30]] as const) {
    const still = page.getByTestId(id);
    const row = await box(still.getByRole("button", { name: "Projects", exact: true }));
    const action = await box(still.getByRole("button", { name: "More for Projects" }));
    const item = await box(still.locator(".fui-sidebar-menu-item").nth(1));
    expect(row.height, id).toBe(height);
    expect((await box(still.getByRole("link", { name: "Lighthouse" }))).height, id).toBe(under);
    // The item also holds the sub menu, so it is much taller than the row the action belongs to.
    expect(item.height, id).toBeGreaterThan(row.height + 40);
    expect(action.width, id).toBe(20);
    expect(Math.abs(action.cy - row.cy), id).toBeLessThanOrEqual(0.5);
    expect(row.right - action.right, id).toBeCloseTo(4, 1);
    const count = await box(still.locator(".fui-sidebar-menu-item > .fui-sidebar-menu-badge"));
    const invoices = await box(still.getByRole("button", { name: "Invoices" }));
    expect(Math.abs(count.cy - invoices.cy), id).toBeLessThanOrEqual(0.5);
    expect(invoices.right - count.right, id).toBeCloseTo(8, 1);
  }
  // Right to left: the same, from the left edge of the row; the group's add key is at the left too.
  const rtl = page.getByTestId("still-default-rtl");
  const row = await box(rtl.getByRole("button", { name: "المشاريع", exact: true }));
  const action = await box(rtl.getByRole("button", { name: "المزيد: المشاريع" }));
  expect(Math.abs(action.cy - row.cy)).toBeLessThanOrEqual(0.5);
  expect(action.left - row.left).toBeCloseTo(4, 1);
  const count = await box(rtl.locator(".fui-sidebar-menu-item > .fui-sidebar-menu-badge"));
  const invoices = await box(rtl.getByRole("button", { name: "الفواتير" }));
  expect(count.left - invoices.left).toBeCloseTo(8, 1);
  const add = await box(rtl.getByRole("button", { name: "أضف مشروعاً" }));
  expect(add.cx).toBeLessThan(row.cx);
  // The sub menu hangs from the inline start: its guide line is on the right.
  const sub = rtl.locator(".fui-sidebar-menu-sub");
  expect(await sub.evaluate((node) => getComputedStyle(node).borderRightWidth)).toBe("1px");
  expect(await sub.evaluate((node) => getComputedStyle(node).borderLeftWidth)).toBe("0px");
  expect(await sub.evaluate((node) => getComputedStyle(node).marginLeft)).toBe("0px");
});

test("a tag and a count stand together at the end of a row, those of a sub row on its own line, and an edge moves nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  const ends = page.getByTestId("row-ends");
  const invoices = ends.getByRole("button", { name: /^Invoices/ });
  const [row, tag, count] = [await box(invoices), await box(invoices.locator(".fui-badge")), await box(invoices.locator(".fui-sidebar-menu-badge"))];
  expect(row.right - count.right).toBeCloseTo(8, 1);
  expect(count.left - tag.right).toBeCloseTo(10, 1);
  for (const [name, end, reach] of [["Lighthouse", ".fui-sidebar-menu-action", 4], ["Breakwater", ".fui-sidebar-menu-badge", 8]] as const) {
    const item = ends.locator(".fui-sidebar-menu-sub-item", { hasText: name });
    const [under, piece] = [await box(item.getByRole("link")), await box(item.locator(`> ${end}`))];
    expect(piece.cy, name).toBeCloseTo(under.cy, 0);
    expect(under.right - piece.right, name).toBeCloseTo(reach, 1);
  }
  const edged = ends.getByRole("button", { name: "Add a mailbox" });
  expect((await box(edged.locator("svg"))).left).toBe((await box(invoices.locator("svg"))).left);
  expect((await box(ends.locator(".fui-sidebar-group-label svg"))).width).toBe(16);
  // The edge is a shadow, which forced colours take away.
  await page.emulateMedia({ forcedColors: "active" });
  await expect(edged).toHaveCSS("border-top-width", "1px");
});

test("a touch row paints 40 px of its 44, where the person is and under the pointer too, so two fills never touch; its corner and its ring are those of the band", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  const rows = page.getByTestId("still-touch");
  for (const name of ["Projects", "Invoices"]) {
    const row = rows.getByRole("button", { name, exact: name === "Projects" });
    if (name === "Invoices") await row.hover();
    await expect(row).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const painted = await row.evaluate((node) => (getComputedStyle(node).backgroundClip === "padding-box" ? node.clientHeight : node.getBoundingClientRect().height));
    expect([(await box(row)).height, painted], name).toEqual([44, 40]);
  }

  // The 2 px over the band are a border: a corner of 6 px across and 8 down is one of 6 px in the band, like that of any other row.
  const current = rows.getByRole("button", { name: "Projects", exact: true });
  await expect(page.getByTestId("still-default").getByRole("button", { name: "Projects", exact: true })).toHaveCSS("border-top-left-radius", "6px");
  await expect(current).toHaveCSS("border-top-left-radius", "6px 8px");
  await current.focus();
  await expect(current).toHaveCSS("box-shadow", /0px 0px 0px 2px inset$/);
  await expect(current).toHaveCSS("outline-color", "rgba(0, 0, 0, 0)");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(current).toHaveCSS("box-shadow", "none");
  await expect(current).not.toHaveCSS("outline-color", "rgba(0, 0, 0, 0)");
});

test("a start sidebar in a right-to-left page is at the right edge: border, rail, trigger icon and off-canvas side follow", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const ltr = page.getByTestId("shell").first();
  const rtl = page.getByTestId("shell").nth(1);
  for (const [shell, edge] of [[ltr, "left"], [rtl, "right"]] as const) {
    const frame = await box(shell);
    const container = shell.locator(".fui-sidebar-container");
    const panel = await box(container);
    // The frame has a 1 px border of its own.
    if (edge === "left") expect(panel.left - frame.left).toBeCloseTo(1, 1);
    else expect(frame.right - panel.right).toBeCloseTo(1, 1);
    const borders = await container.evaluate((node) => [getComputedStyle(node).borderLeftWidth, getComputedStyle(node).borderRightWidth]);
    expect(borders).toEqual(edge === "left" ? ["0px", "1px"] : ["1px", "0px"]);
    // The rail straddles the inner edge.
    const rail = await box(shell.locator(".fui-sidebar-rail"));
    expect(rail.width).toBe(16);
    expect(Math.abs(rail.cx - (edge === "left" ? panel.right : panel.left))).toBeLessThanOrEqual(1);
    const mirrored = await shell.locator(".fui-sidebar-trigger-icon").evaluate((node) => getComputedStyle(node).transform);
    expect(mirrored).toBe(edge === "left" ? "none" : "matrix(-1, 0, 0, 1, 0, 0)");
  }
  // Folded, it leaves through its own edge.
  await rtl.locator(".fui-sidebar-trigger").click();
  await expect(rtl.locator(".fui-sidebar")).toHaveAttribute("data-state", "collapsed");
  const frame = await box(rtl);
  await expect.poll(async () => (await rtl.locator(".fui-sidebar-container").evaluate((node) => node.getBoundingClientRect().left))).toBeGreaterThanOrEqual(frame.right - 1);
});

test("collapsed to icons, a row's tooltip opens away from the sidebar in both directions", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  for (const [index, name, away] of [[2, "Invoices", "right"], [3, "الفواتير", "left"]] as const) {
    const shell = page.getByTestId("shell").nth(index);
    await expect(shell.locator(".fui-sidebar")).toHaveAttribute("data-collapsible", "icon");
    const row = shell.getByRole("button", { name });
    await row.hover();
    const tip = page.locator(".fui-tooltip").filter({ hasText: name });
    await expect(tip).toBeVisible();
    await expect(tip).toHaveAttribute("data-side", away);
    const frame = await box(shell);
    const panel = await box(shell.locator(".fui-sidebar-container"));
    const key = await box(row);
    const bubble = await box(tip);
    // The sidebar is at the frame's left edge (right in the right-to-left frame) and the tooltip is past the row, towards the page.
    if (away === "right") {
      expect(panel.left - frame.left).toBeLessThanOrEqual(1);
      expect(bubble.left).toBeGreaterThanOrEqual(key.right);
    } else {
      expect(frame.right - panel.right).toBeLessThanOrEqual(1);
      expect(bubble.right).toBeLessThanOrEqual(key.left);
    }
    await page.mouse.move(0, 0);
    await expect(tip).toBeHidden();
  }
  // Open, the same rows have no tooltip: the name is in the row.
  const open1 = page.getByTestId("shell").first();
  await open1.getByRole("button", { name: "Invoices" }).hover();
  await page.waitForTimeout(700);
  await expect(page.locator(".fui-tooltip:visible")).toHaveCount(0);
});

test("the current row is a fill and follows its tokens; forced colors, where a fill is nothing, gives it a bar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page);
  const read = (locator: Locator) =>
    locator.evaluate((node) => {
      const style = getComputedStyle(node);
      const bar = getComputedStyle(node, "::before");
      const icon = getComputedStyle(node.querySelector("svg")!);
      return { fill: style.backgroundColor, weight: style.fontWeight, ink: style.color, bar: bar.backgroundColor, icon: icon.color };
    });
  const plain = await read(page.getByTestId("still-default").getByRole("button", { name: "Projects", exact: true }));
  const other = await read(page.getByTestId("still-default").getByRole("button", { name: "Invoices" }));
  const tinted = await read(page.getByTestId("still-default-tokens").getByRole("button", { name: "Invoices" }));
  const touch = await read(page.getByTestId("still-touch-tokens").getByRole("button", { name: "Invoices" }));
  expect(plain.fill).not.toBe(other.fill);
  expect(plain.weight).toBe(other.weight);
  expect(plain.icon).toBe(plain.ink);
  for (const row of [plain, tinted, touch]) expect(row.bar).toBe("rgba(0, 0, 0, 0)");
  for (const row of [tinted, touch]) {
    expect(row.fill).not.toBe(plain.fill);
    // The icon takes the brand ink the host gave it, the label another one.
    expect(row.icon).not.toBe(row.ink);
  }

  await page.emulateMedia({ forcedColors: "active" });
  const forced = await read(page.getByTestId("still-default-tokens").getByRole("button", { name: "Invoices" }));
  const forcedTouch = await read(page.getByTestId("still-touch-tokens").getByRole("button", { name: "Invoices" }));
  const highlight = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "Highlight";
    document.body.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  });
  expect(forced.bar).toBe(highlight);
  expect(forcedTouch.bar).toBe(highlight);
});

test("the sidebar's search clears with its key and with Escape, and takes the direction of what is typed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const shell = page.getByTestId("shell").first();
  const search = shell.getByRole("searchbox", { name: "Search projects" });
  await expect(search).toHaveAttribute("dir", "auto");
  // Empty, it reads as its page does: the words of a right-to-left page start by the magnifier.
  const direction = (locator: Locator) => locator.evaluate((node) => getComputedStyle(node).direction);
  expect(await direction(search)).toBe("ltr");
  const arabic = page.getByTestId("shell").nth(1).getByRole("searchbox");
  expect(await direction(arabic)).toBe("rtl");
  await arabic.fill("light");
  expect(await direction(arabic)).toBe("ltr");
  await arabic.fill("");
  await search.fill("light");
  await shell.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await search.fill("مرفأ");
  expect(await search.evaluate((node) => getComputedStyle(node).direction)).toBe("rtl");
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
  expect(await search.evaluate((node) => getComputedStyle(node).direction)).toBe("ltr");
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("rows are 44 px, the action stays centred on them and its target is 44 px", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const id of ["still-default", "still-sm", "still-default-rtl"]) {
      const still = page.getByTestId(id);
      const item = still.locator(".fui-sidebar-menu-item").nth(1);
      const row = await box(item.locator("> .fui-sidebar-menu-button"));
      const action = item.locator("> .fui-sidebar-menu-action");
      const key = await box(action);
      expect(row.height, id).toBeGreaterThanOrEqual(44);
      expect(key.width, id).toBe(20);
      expect(Math.abs(key.cy - row.cy), id).toBeLessThanOrEqual(0.5);
      // 21 px from its centre in every direction is still the action: a 44 px target around a 20 px key.
      await action.scrollIntoViewIfNeeded();
      const hits = await action.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        return [[-21, 0], [21, 0], [0, -21], [0, 21], [-21, -21], [21, 21]].map(([dx, dy]) => document.elementFromPoint(x + dx!, y + dy!) === node);
      });
      expect(hits, id).toEqual([true, true, true, true, true, true]);
      const add = still.locator(".fui-sidebar-group-action");
      const around = await add.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        return [[-21, 0], [21, 0], [0, -21], [0, 21]].map(([dx, dy]) => document.elementFromPoint(x + dx!, y + dy!) === node);
      });
      expect(around, `${id} add`).toEqual([true, true, true, true]);
    }
  });
});
