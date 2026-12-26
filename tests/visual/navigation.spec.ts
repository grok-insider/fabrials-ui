// Tabs in their four forms, the bars of a site, trails and pages, in a real browser: the lines the words stand on, what a finger or
// a pointer reaches, where the page is said to be (forced colours included) and how the panel of a menu moves. The pictures of the
// two benches are in foundation.spec.ts.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { box, ring, words } from "./geometry";

const open = async (page: Page, story: "tabs" | "bars", width = 1440, id = `tests-navigation--${story}`) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** The name of the tab or link that answers at a point. */
const answers = (page: Page, x: number, y: number) =>
  page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[role="tab"], a, button')?.textContent ?? null, [x, y]);
const fill = (locator: Locator) => locator.evaluate((node) => getComputedStyle(node).backgroundColor);
const mark = (locator: Locator) =>
  locator.evaluate((node) => {
    const { content, backgroundColor } = getComputedStyle(node, "::after");
    return content === "none" ? null : backgroundColor;
  });

test("the word of a line tab, its line and its panel start on one line, in both directions", async ({ page }) => {
  await open(page, "tabs");
  for (const [id, side] of [["line", "left"], ["line-rtl", "right"]] as const) {
    const piece = page.getByTestId(id);
    await piece.scrollIntoViewIfNeeded();
    const column = await box(piece);
    expect((await words(piece.getByRole("tab").first()))[side], id).toBeCloseTo(column[side], 0);
    expect((await words(piece.getByRole("tabpanel")))[side], id).toBeCloseTo(column[side], 0);
    // The line is as wide as the word over it, and lies on the hairline.
    const line = await box(piece.locator(".fui-tabs-indicator"));
    const word = await words(piece.getByRole("tab", { selected: true }));
    expect(line.left, id).toBeCloseTo(word.left, 0);
    expect(line.right, id).toBeCloseTo(word.right, 0);
    expect(line.bottom, id).toBeCloseTo((await box(piece.getByRole("tablist"))).bottom, 0);
  }
  // Links have no indicator and draw the same line themselves.
  const link = page.getByTestId("links").getByRole("link", { name: "Overview" });
  const own = await link.evaluate((node) => {
    const line = getComputedStyle(node, "::after");
    return { width: parseFloat(line.width), height: line.height, bottom: node.getBoundingClientRect().bottom - parseFloat(line.bottom) };
  });
  expect(own.width).toBeCloseTo((await box(link)).width, 0);
  expect(own.height).toBe("2px");
  expect(own.bottom).toBeCloseTo((await box(page.getByTestId("links").locator(".fui-tabs-list"))).bottom, 0);
});

test("a line tab answers over the whole height of its row and half the gap beside its word", async ({ page }) => {
  await open(page, "tabs");
  const piece = page.getByTestId("line");
  const word = await words(piece.getByRole("tab", { name: "Appearance" }));
  const row = await box(piece.getByRole("tablist"));
  expect(row.height).toBe(41); // a control's height and the hairline
  for (const y of [row.top + 1, word.cy, row.bottom - 2]) {
    expect(await answers(page, word.left - 11, y)).toBe("Appearance");
    expect(await answers(page, word.right + 11, y)).toBe("Appearance");
    expect(await answers(page, word.left - 13, y)).toBe("Mailboxes");
    expect(await answers(page, word.right + 13, y)).toBe("Identity");
  }
  // Two segments leave no dead line between them.
  const first = await box(page.getByTestId("segments").getByRole("tab").first());
  for (const x of [0.5, 1, 1.5]) expect(["Mailboxes", "Appearance"]).toContain(await answers(page, first.right + x, first.cy));
});

test("tabs beside their panel: the current one is a fill, the first line of the panel is on the first tab's, and a phone stacks them", async ({ page }) => {
  await open(page, "tabs");
  const piece = page.getByTestId("vertical");
  const tab = (name: string) => piece.getByRole("tab", { name });
  expect((await words(piece.getByRole("tabpanel"))).cy).toBeCloseTo((await words(tab("Mailboxes"))).cy, 0);
  expect(await fill(tab("Identity"))).not.toBe(await fill(tab("Privacy")));
  expect(await mark(tab("Identity"))).toBeNull();
  // Segments in a column are the same rows, with the plate of segments and no second fill over it. Their words begin where the
  // padding ends.
  const segments = page.getByTestId("vertical-rtl");
  await expect(segments.locator(".fui-tabs-plate")).toBeVisible();
  expect(await fill(segments.getByRole("tab", { selected: true }))).toBe("rgba(0, 0, 0, 0)");
  for (const name of await segments.getByRole("tab").all()) expect((await box(name)).right - (await words(name)).right).toBeCloseTo(12, 0);
  // The column ends at 13rem, and a longer word takes a second line.
  await tab("Advanced").evaluate((node) => (node.firstChild!.nodeValue = "Benachrichtigungseinstellungen"));
  expect((await words(tab("Benachrichtigungseinstellungen"))).right).toBeLessThanOrEqual((await box(tab("Benachrichtigungseinstellungen"))).right);
  await expect(piece.locator(".fui-tabs-indicator")).toBeHidden();
  await tab("Identity").focus();
  await page.keyboard.press("ArrowDown");
  await expect(tab("Privacy")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tab("Privacy")).toHaveAttribute("aria-selected", "true");
  await expect(piece.getByRole("tabpanel")).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 900 });
  const [list, panel] = [await box(piece.getByRole("tablist")), await box(piece.getByRole("tabpanel"))];
  expect(panel.top).toBeGreaterThanOrEqual(list.bottom);
  expect(panel.width).toBe(list.width);
  // In a place taller than both, the panel still follows its tabs.
  await piece.locator(".fui-tabs").evaluate((node: HTMLElement) => (node.style.blockSize = "800px"));
  expect((await box(piece.getByRole("tabpanel"))).top).toBe(panel.top);
});

test("the panel is the next stop of Tab and shows it, with a ring that is clear of its tabs and of its words", async ({ page }) => {
  await open(page, "tabs");
  for (const id of ["line", "segments", "vertical"]) {
    const piece = page.getByTestId(id);
    const panel = piece.getByRole("tabpanel");
    await piece.getByRole("tab", { selected: true }).focus();
    await page.keyboard.press("Tab");
    await expect(panel, id).toBeFocused();
    const [around, list, text] = [(await ring(panel))!, await box(piece.getByRole("tablist")), await words(panel)];
    if (id === "vertical") expect(around.left).toBeGreaterThan(list.right);
    else expect(around.top, id).toBeCloseTo(list.bottom + 2, 0);
    expect(text.left - around.left, id).toBeCloseTo(4, 0);
  }
});

test("in a dialog whose body does not scroll, the panel has what its tabs leave, scrolls, and shows the whole of its ring", async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 700]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/iframe.html?id=tests-overlays--settings-dialog&viewMode=story&globals=theme:light");
    const [body, panel] = [page.locator(".fui-dialog-body"), page.getByRole("tabpanel")];
    await page.getByRole("tab", { selected: true }).focus();
    await page.keyboard.press("Tab");
    await expect(panel).toBeFocused();
    const wholeRing = async (name: string) => {
      const [place, around] = [await box(body), (await ring(panel))!];
      expect(await panel.evaluate((node) => node.scrollHeight > node.clientHeight), name).toBe(true);
      expect((await box(page.getByRole("tablist"))).top, name).toBeGreaterThanOrEqual(place.top);
      expect(around.top, name).toBeGreaterThanOrEqual(place.top);
      expect(around.left, name).toBeGreaterThanOrEqual(place.left);
      expect(around.right, name).toBeLessThanOrEqual(place.right);
      expect(around.bottom, name).toBeLessThanOrEqual(place.bottom + 0.5);
      return around;
    };
    await wholeRing(`${width}`);
    // The library alone, in a body with its own padding: the ring is clear of the words too.
    await body.evaluate((node) => {
      node.removeAttribute("data-padding");
      for (const piece of node.querySelectorAll(".fui-tabs, .fui-tabs-list, .fui-tab-panel")) piece.removeAttribute("style");
    });
    const around = await wholeRing(`${width}, with padding`);
    expect((await words(panel)).left - around.left, `${width}`).toBeCloseTo(4, 0);
  }
});

test("the mark of the chosen tab goes to what a pointer chooses, and is there at once for a key", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "tabs");
  for (const [id, length] of [["line", 100], ["segments", 150]] as const) {
    const list = page.getByTestId(id).getByRole("tablist");
    const tab = (name: string) => list.getByRole("tab", { name });
    const mark = list.locator(".fui-tabs-indicator, .fui-tabs-plate");
    // How long each movement of the mark is meant to take, noted when it starts.
    const moves = await mark.evaluateHandle((node) => {
      const seen: unknown[] = [];
      node.addEventListener("transitionrun", () => seen.push(node.getAnimations()[0]?.effect?.getTiming().duration));
      return seen;
    });
    await tab("Appearance").focus();
    // A font that arrives late changes the width of a tab, and the mark goes with it: that movement is not the key's.
    await moves.evaluate((seen) => void seen.splice(0));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(tab("Identity")).toHaveAttribute("aria-selected", "true");
    expect((await box(mark)).left, id).toBeCloseTo((await box(tab("Identity"))).left, 0);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await moves.jsonValue(), id).toEqual([]);
    await tab("Mailboxes").click();
    await expect.poll(async () => [...new Set(await moves.jsonValue())], id).toEqual([length]);
    await expect.poll(async () => Math.abs((await box(mark)).left - (await box(tab("Mailboxes"))).left), id).toBeLessThan(1);
  }
});

test("a strip keeps the chosen tab in view without moving the page, also when it gets narrower, and leaves room for the ring", async ({ page }) => {
  await open(page, "tabs", 390);
  const strip = page.getByTestId("strip").locator(".fui-tabs-strip");
  const inView = (target: Locator) =>
    target.evaluate((node) => {
      const tab = node.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
      const edge = node.getBoundingClientRect();
      return tab.left >= edge.left && tab.right <= edge.right;
    });
  await strip.scrollIntoViewIfNeeded();
  await expect.poll(() => inView(strip)).toBe(true);
  expect(await inView(page.getByTestId("strip-rtl").locator(".fui-tabs-strip"))).toBe(true);
  // Chosen from outside: Playwright's own click on the tab would scroll it into view and prove nothing.
  await page.getByRole("button", { name: "Select Mailboxes from outside" }).click();
  const before = await page.evaluate(() => scrollY);
  await expect(strip.getByRole("tab", { name: "Mailboxes" })).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => inView(strip)).toBe(true);
  await expect.poll(() => strip.evaluate((node) => node.scrollLeft)).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  // The first tab: its word on the column, its whole ring inside the box that clips it.
  const first = strip.getByRole("tab", { name: "Mailboxes" });
  expect((await words(first)).left).toBeCloseTo((await box(page.getByTestId("strip"))).left, 0);
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await expect(first).toBeFocused();
  const [around, edge] = [(await ring(first))!, await box(strip)];
  expect(around.left).toBeGreaterThanOrEqual(edge.left);
  expect(around.top).toBeGreaterThanOrEqual(edge.top);
  expect(around.bottom).toBeLessThanOrEqual(edge.bottom);
  // "narrow" is one line on a phone and wraps above it; the tab stays in view when the window comes back.
  const narrow = page.getByTestId("strip-narrow").locator(".fui-tabs-strip");
  expect(await narrow.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  expect(await narrow.evaluate((node) => [getComputedStyle(node).overflowX, node.scrollWidth > node.clientWidth])).toEqual(["visible", false]);
  await page.setViewportSize({ width: 390, height: 1000 });
  await expect.poll(() => inView(narrow)).toBe(true);
});

test("a strip of links keeps the current page in view, where it begins and when it changes", async ({ page }) => {
  await open(page, "tabs");
  const strip = page.getByRole("navigation", { name: "Pages of a strip" });
  const inView = () =>
    strip.evaluate((node) => {
      const [link, edge] = [node.querySelector('[aria-current="page"]')!.getBoundingClientRect(), node.getBoundingClientRect()];
      return link.left >= edge.left && link.right <= edge.right;
    });
  expect(await strip.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  await expect.poll(inView).toBe(true);
  expect(await strip.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Go to Mailboxes" }).click();
  await expect(strip.getByRole("link", { name: "Mailboxes" })).toHaveAttribute("aria-current", "page");
  await expect.poll(() => strip.evaluate((node) => node.scrollLeft)).toBe(0);
});

test("a strip fades towards the side where there is more of it, not where it fits and not while a key is in it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "tabs", 390);
  const strip = page.getByTestId("strip").locator(".fui-tabs-strip");
  /** How much of each fade stands in the strip, the left one and the right one. */
  const fades = (target: Locator) =>
    target.evaluate((node) => {
      const { maskImage, maskPosition } = getComputedStyle(node);
      if (maskImage === "none") return null;
      const [left, right] = maskPosition.split(", ").map((at) => Math.abs(parseFloat(at)) / 32);
      return [1 - left!, right!];
    });
  for (const [share, seen] of [[0, [0, 1]], [0.5, [1, 1]], [1, [1, 0]]] as const) {
    await strip.evaluate((node, share) => {
      node.style.scrollSnapType = "none";
      node.scrollTo({ left: share * (node.scrollWidth - node.clientWidth), behavior: "instant" });
    }, share);
    await expect.poll(() => fades(strip), `${share} of the way`).toEqual(seen);
  }
  expect(await fades(page.getByTestId("links").locator(".fui-tabs-strip"))).toBeNull();
  await strip.getByRole("tab", { selected: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => fades(strip)).toBeNull();
});

test("a strip whose tabs fit has nothing to scroll", async ({ page }) => {
  await open(page, "tabs");
  const links = page.getByTestId("links").locator(".fui-tabs-strip");
  // Just wide enough for its words.
  const width = await links.locator(".fui-tabs-list").evaluate((list) => list.lastElementChild!.getBoundingClientRect().right - list.getBoundingClientRect().left);
  await page.getByTestId("links").evaluate((node, value) => (node.style.width = `${Math.ceil(value)}px`), width);
  expect(await links.evaluate((node) => [node.scrollWidth - node.clientWidth, node.scrollHeight - node.clientHeight])).toEqual([0, 0]);
});

test("where you are is a fill in every bar, and only there", async ({ page }) => {
  await open(page, "bars");
  const plain = "rgba(0, 0, 0, 0)";
  const header = page.getByTestId("site-header");
  const menu = page.getByTestId("menu");
  const pages = page.getByRole("navigation", { name: "Second page" });
  for (const [current, other] of [
    [header.getByRole("link", { name: "Pricing" }), header.getByRole("link", { name: "Product" })],
    [menu.getByRole("button", { name: "Resources" }), menu.getByRole("link", { name: "Pricing" })],
    [pages.getByRole("link", { name: "2", exact: true }), pages.getByRole("link", { name: "1", exact: true })],
  ] as const) {
    expect(await fill(current)).not.toBe(plain);
    expect(await fill(other)).toBe(plain);
    expect(await mark(current)).toBeNull();
    // A pointer brings the ink of the current one and nothing of its fill.
    await other.hover();
    await expect.poll(() => other.evaluate((node) => getComputedStyle(node).color)).toBe(await current.evaluate((node) => getComputedStyle(node).color));
    expect(await fill(other)).toBe(plain);
  }
  // In a menu's panel.
  await menu.getByRole("button", { name: "Resources" }).click();
  const guides = page.getByRole("link", { name: "Guides" });
  await expect(guides).toHaveAttribute("aria-current", "page");
  expect(await fill(guides)).not.toBe(plain);
  expect(await fill(page.getByRole("link", { name: "Examples" }))).toBe(plain);
  // A row's word is on the line of its trigger's.
  expect((await words(guides)).left).toBeCloseTo((await words(menu.getByRole("button", { name: "Resources" }))).left, 0);
});

test("the current page of a menu's own link is marked, whichever way the host says it", async ({ page }) => {
  await open(page, "bars", 1440, "tests-behaviour--navigation-menu");
  const docs = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Docs" });
  await expect(docs).toHaveAttribute("aria-current", "page");
  const neighbour = page.getByRole("navigation", { name: "Main" }).getByRole("button").first();
  expect(await fill(docs)).not.toBe(await fill(neighbour));
  expect(await docs.evaluate((node) => getComputedStyle(node).color)).not.toBe(await neighbour.evaluate((node) => getComputedStyle(node).color));
});

test("in forced colours, where a fill is nothing, each of them is a Highlight bar", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "bars");
  const highlight = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.background = "Highlight";
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  const menu = page.getByTestId("menu");
  const pages = page.getByRole("navigation", { name: "Second page" });
  expect(await mark(page.getByTestId("site-header").getByRole("link", { name: "Pricing" }))).toBe(highlight);
  expect(await mark(page.getByTestId("site-header").getByRole("link", { name: "Docs" }))).toBeNull();
  expect(await mark(menu.getByRole("button", { name: "Resources" }))).toBe(highlight);
  expect(await mark(menu.getByRole("button", { name: "Product" }))).toBeNull();
  expect(await mark(pages.getByRole("link", { name: "2", exact: true }))).toBe(highlight);
  expect(await mark(pages.getByRole("link", { name: "1", exact: true }))).toBeNull();
  await open(page, "tabs");
  for (const id of ["segments", "vertical", "links"]) {
    const current = page.getByTestId(id).locator(".fui-tab[data-active]");
    expect(await mark(current), id).toBe(highlight);
    expect(await mark(page.getByTestId(id).locator(".fui-tab:not([data-active])").first()), id).toBeNull();
  }
  expect(await fill(page.getByTestId("line").locator(".fui-tabs-indicator"))).toBe(highlight);
  expect(await fill(page.getByTestId("strip").locator(".fui-tabs-indicator"))).toBe(highlight);
});

/** The panel of a menu, read on every frame while something happens to it. */
const record = async (page: Page, act: () => Promise<void>) => {
  await page.evaluate(() => {
    const frames: { width: number; left: number; opacity: number; translate: string }[] = [];
    (window as unknown as { frames: typeof frames }).frames = frames;
    const read = () => {
      const popup = document.querySelector(".fui-nav-menu-popup");
      if (popup) {
        const style = getComputedStyle(popup);
        const rect = popup.getBoundingClientRect();
        frames.push({ width: rect.width, left: rect.left, opacity: Number(style.opacity), translate: style.translate });
      }
      requestAnimationFrame(read);
    };
    read();
  });
  await act();
  await page.waitForTimeout(600);
  return page.evaluate(() => (window as unknown as { frames: { width: number; left: number; opacity: number; translate: string }[] }).frames);
};

test("the panel of a menu arrives at its size, and goes to the next trigger as one plate that never overshoots", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "bars");
  const menu = page.getByTestId("menu");
  await menu.scrollIntoViewIfNeeded();
  const product = await box(menu.getByRole("button", { name: "Product" }));
  const resources = await box(menu.getByRole("button", { name: "Resources" }));
  await page.mouse.move(product.cx, product.bottom + 60);
  const opening = await record(page, () => page.mouse.move(product.cx, product.cy, { steps: 3 }));
  const small = opening.at(-1)!;
  expect(small.opacity).toBe(1);
  expect(small.left).toBeCloseTo(product.left, 0);
  // It is where it will be, and as wide, from its first frame: only its opacity and 4 px of its place change.
  for (const frame of opening) {
    expect(Math.abs(frame.width - small.width)).toBeLessThan(1);
    expect(Math.abs(frame.left - small.left)).toBeLessThan(1);
  }
  expect(opening.some((frame) => frame.opacity > 0 && frame.opacity < 1)).toBe(true);
  expect(opening.some((frame) => /^0px -[0-3]/.test(frame.translate))).toBe(true);
  // At the pace of a hand: after 50 ms over nothing, the menu closes.
  const moving = await record(page, () => page.mouse.move(resources.cx, resources.cy, { steps: 12 }));
  const large = moving.at(-1)!;
  expect(large.width).toBeGreaterThan(small.width + 40);
  expect(large.left).toBeCloseTo(resources.left, 0);
  expect(moving.some((frame) => frame.width > small.width + 2 && frame.width < large.width - 2)).toBe(true);
  expect(Math.max(...moving.map((frame) => frame.width))).toBeLessThanOrEqual(large.width + 0.5);
  expect(moving.every((frame) => frame.opacity === 1)).toBe(true);
});

test("a menu opened, changed or closed with a key is there, or gone, at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "bars");
  const menu = page.getByTestId("menu");
  await menu.getByRole("button", { name: "Product" }).focus();
  const opening = await record(page, () => page.keyboard.press("Enter"));
  expect(opening.at(-1)).toMatchObject({ opacity: 1, translate: "none" });
  expect(opening.filter((frame) => frame.opacity > 0 && frame.opacity < 1)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator(".fui-nav-menu-popup")).toHaveCount(0, { timeout: 60 });
});

test("while the window changes size the open panel is where its trigger is: it does not follow", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "bars");
  const menu = page.getByTestId("menu");
  await menu.evaluate((node) => (node.style.marginInlineStart = "20vw"));
  const trigger = menu.getByRole("button", { name: "Product" });
  await trigger.click();
  const place = page.locator(".fui-nav-menu-positioner");
  await expect.poll(async () => (await box(place)).left).toBeCloseTo((await box(trigger)).left, 0);
  const moves = await place.evaluateHandle((node) => {
    const seen: string[] = [];
    node.addEventListener("transitionrun", (event) => event.target === node && seen.push((event as TransitionEvent).propertyName));
    return seen;
  });
  const before = (await box(trigger)).left;
  // A step the pointer stays on the same trigger for.
  await page.setViewportSize({ width: 1300, height: 1000 });
  expect((await box(trigger)).left).toBeLessThan(before - 20);
  await expect.poll(async () => Math.abs((await box(place)).left - (await box(trigger)).left)).toBeLessThan(1);
  expect(await moves.jsonValue()).toEqual([]);
});

test("with reduced motion the panel only fades", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "bars");
  const trigger = page.getByTestId("menu").getByRole("button", { name: "Product" });
  const frames = await record(page, () => trigger.click());
  expect(frames.some((frame) => frame.opacity < 1)).toBe(true);
  expect(frames.every((frame) => frame.translate === "none")).toBe(true);
});

test("a trail has a separator between every two steps, whoever writes it, and its last step is in ink", async ({ page }) => {
  await open(page, "bars");
  const written = page.getByRole("navigation", { name: "Projects, …, Lighthouse, Usage" });
  const bare = page.getByRole("navigation", { name: "Mail, Overview" });
  const drawn = (trail: Locator) =>
    trail.locator(".fui-breadcrumb-item").evaluateAll((items) => items.filter((item) => getComputedStyle(item, "::before").content.startsWith('"/"')).length);
  await expect(written.locator(".fui-breadcrumb-separator")).toHaveText(["/", "/", "/"]);
  expect(await drawn(written)).toBe(0);
  await expect(bare.locator(".fui-breadcrumb-separator")).toHaveCount(0);
  expect(await drawn(bare)).toBe(1);
  // The same space on both sides of it, however it is drawn.
  const gap = async (trail: Locator) => (await words(trail.locator(".fui-breadcrumb-page"))).left - (await words(trail.locator(".fui-breadcrumb-link").last())).right;
  expect(await gap(bare)).toBeCloseTo(await gap(written), 0);
  const ink = await page.evaluate(() => getComputedStyle(document.body).color);
  const color = (locator: Locator) => locator.evaluate((node) => getComputedStyle(node).color);
  expect(await color(written.locator(".fui-breadcrumb-page"))).toBe(ink);
  for (const quiet of [written.locator(".fui-breadcrumb-link").first(), written.locator(".fui-breadcrumb-separator").first()]) expect(await color(quiet)).not.toBe(ink);
});

test("the dots between two pages stand on the line of the numbers, and a phone keeps the row on one line", async ({ page }) => {
  await open(page, "bars");
  const pages = page.getByRole("navigation", { name: "Second page" });
  const line = async (target: Locator) => (await words(target)).bottom;
  expect(await line(pages.locator(".fui-pagination-ellipsis > span").first())).toBeCloseTo(await line(pages.getByRole("link", { name: "3" })), 1);
  await page.setViewportSize({ width: 390, height: 900 });
  const tops = await pages.locator("li").evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  // The two steps keep their names when only the arrow is drawn.
  await expect(pages.getByRole("link", { name: "Previous" })).toBeVisible();
  await expect(pages.getByRole("link", { name: "Next" })).toBeVisible();
});

test("right to left, a trail starts on the right, its arrows and its pages turn with it", async ({ page }) => {
  await open(page, "bars");
  const trail = page.getByTestId("trail-rtl");
  expect((await words(trail.locator(".fui-breadcrumb-link").first())).right).toBeCloseTo((await box(trail)).right, 0);
  expect((await words(trail.locator(".fui-breadcrumb-page"))).right).toBeLessThan((await words(trail.locator(".fui-breadcrumb-link").last())).left);
  const pages = page.getByTestId("pages-rtl");
  const [previous, next] = [pages.locator(".fui-pagination-step").first(), pages.locator(".fui-pagination-step").last()];
  expect((await box(previous)).left).toBeGreaterThan((await box(next)).right);
  expect(await previous.locator("svg").evaluate((node) => getComputedStyle(node).transform)).toBe("matrix(-1, 0, 0, 1, 0, 0)");
});
