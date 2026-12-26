// Geometry and behaviour of the structure pieces in a real browser: what jsdom cannot see (layout, hit testing,
// the library's own event order). Engine-agnostic on purpose: the assertions read computed geometry, never pixels.
import { expect, test, type Page } from "@playwright/test";
import { box as boxOf } from "./geometry";

const open = async (page: Page, id: string, width = 1440) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

test("a stretched item: the row is the target, controls above it are their own, the ring is inside the row", async ({ page }) => {
  await open(page, "tests-structure--items");
  const row = page.locator("ul[aria-label='Messages'] > li").first();
  const box = (await row.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  const middle = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.className, { x: box.x + 500, y: box.y + box.height / 2 });
  expect(middle).toContain("fui-item-link");
  await page.mouse.click(box.x + 500, box.y + box.height / 2);
  expect(await page.evaluate(() => location.hash)).toBe("#message");
  await page.evaluate(() => (location.hash = ""));
  await row.getByRole("button", { name: /Star/ }).click();
  expect(await page.evaluate(() => location.hash)).toBe("");
  const link = row.locator("a");
  await row.getByRole("checkbox").focus();
  await page.keyboard.press("Tab"); // keyboard focus: :focus-visible applies
  const ring = await link.evaluate((element) => {
    const after = getComputedStyle(element, "::after");
    return { outline: after.outlineStyle, offset: after.outlineOffset, position: after.position, own: getComputedStyle(element).outlineStyle };
  });
  expect(ring).toEqual({ outline: "solid", offset: "-2px", position: "absolute", own: "none" });
});

test("the open row is a fill and a ticked one a tint; in forced colors a bar marks the open row and the tick the other", async ({ page }) => {
  await open(page, "tests-structure--items");
  const rows = page.locator("ul[aria-label='Messages'] > li");
  const look = (index: number) => rows.nth(index).evaluate((row) => ({ fill: getComputedStyle(row).backgroundColor, weight: getComputedStyle(row.querySelector("h3")!).fontWeight, bar: getComputedStyle(row, "::before").content }));
  const [ticked, current] = [await look(1), await look(2)];
  expect(ticked.fill).not.toBe(current.fill);
  expect([ticked.bar, current.bar]).toEqual(["none", "none"]);
  expect(current.weight).toBe(ticked.weight);
  await page.emulateMedia({ forcedColors: "active" });
  expect([(await look(1)).bar, (await look(2)).bar]).toEqual(["none", '""']);
  expect(await rows.nth(1).getByRole("checkbox").isChecked()).toBe(true);
});

test("titles start on one line whether read or not, the box stands beside the title, and a star adds nothing to a row", async ({ page }) => {
  await open(page, "tests-structure--items");
  const rows = page.locator("ul[aria-label='Messages'] > li");
  const lines = await rows.evaluateAll((items) =>
    items.map((row) => {
      const box = (selector: string) => row.querySelector(selector)?.getBoundingClientRect();
      const link = box("h3 a")!;
      const check = box("input")!;
      const first = (row.querySelector("h3 a") as HTMLElement).getClientRects()[0]!;
      const pad = parseFloat(getComputedStyle(row).paddingTop) + parseFloat(getComputedStyle(row).borderTopWidth) + parseFloat(getComputedStyle(row).paddingBottom);
      return { title: link.left, off: check.top + check.height / 2 - (first.top + first.height / 2), slack: row.getBoundingClientRect().height - pad - box(".fui-item-content")!.height };
    }),
  );
  expect(new Set(lines.map(({ title }) => title)).size).toBe(1);
  for (const { off, slack } of lines) {
    expect(Math.abs(off)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(slack)).toBeLessThanOrEqual(0.5);
  }
  // The mark of an unread row hangs in the margin, on the middle of the title's line.
  const mark = await rows.first().evaluate((row) => {
    const [dot, title] = [row.querySelector(".fui-item-unread")!, row.querySelector("h3")!].map((node) => node.getBoundingClientRect());
    return { start: dot!.left - row.getBoundingClientRect().left, off: dot!.top + dot!.height / 2 - (title!.top + title!.height / 2) };
  });
  expect(mark).toEqual({ start: 7, off: 0 });
  // A tag after the words of a title does not touch them.
  const gap = await page.locator(".fui-item-title:has(> .fui-badge)").evaluate((title) => {
    const words = document.createRange();
    words.selectNodeContents(title.firstChild!);
    return title.querySelector(".fui-badge")!.getBoundingClientRect().left - words.getBoundingClientRect().right;
  });
  expect(gap).toBeCloseTo(8, 1);
});

test("in a narrow list several actions go under the text, on its line, and a lone switch keeps the end of its row", async ({ page }) => {
  await open(page, "tests-structure--items", 390);
  for (const [name, side] of [["Messages", "left"], ["رسائل", "right"]] as const) {
    const rows = await page.locator(`ul[aria-label='${name}'] > li`).evaluateAll(
      (items, edge) =>
        items.map((row) => {
          const [text, actions] = [".fui-item-content", ".fui-item-actions"].map((selector) => row.querySelector(selector)!.getBoundingClientRect());
          return { off: actions![edge] - text![edge], below: actions!.top - text!.bottom };
        }),
      side,
    );
    expect(rows.length).toBeGreaterThan(1);
    for (const { off, below } of rows) {
      expect(Math.abs(off)).toBeLessThanOrEqual(0.5);
      expect(below).toBeGreaterThanOrEqual(0);
    }
  }
  const settings = await page.locator("ul[aria-label='Settings, narrow'] > li").evaluateAll((items) =>
    items.map((row) => {
      const [text, control] = [".fui-item-content", "[role='switch']"].map((selector) => row.querySelector(selector)!.getBoundingClientRect());
      return { end: row.getBoundingClientRect().right - control!.right, beside: control!.left >= text!.right, off: Math.abs(control!.top + control!.height / 2 - (text!.top + text!.height / 2)) };
    }),
  );
  for (const { end, beside, off } of settings) {
    expect(end).toBe(12);
    expect(beside).toBe(true);
    expect(off).toBeLessThanOrEqual(0.5);
  }
});

test("a long reading at the end of a narrow row goes under the words before it takes their room, and stays in the row", async ({ page }) => {
  await open(page, "tests-structure--items", 390);
  for (const size of ["100%", "200%"]) {
    const rows = await page.locator("ul[aria-label='Contacts'] > li").evaluateAll((items, fontSize) => {
      document.documentElement.style.fontSize = fontSize;
      return items.map((row) => {
        const [text, reading] = [".fui-item-content", ".fui-item-actions"].map((selector) => row.querySelector<HTMLElement>(selector)!);
        const measure = (words: string) => {
          reading!.textContent = words;
          const [box, end] = [text!, reading!].map((part) => part.getBoundingClientRect());
          return { below: end!.top - box!.bottom, inside: end!.right <= row.getBoundingClientRect().right && end!.left >= row.getBoundingClientRect().left };
        };
        return { short: measure("Now").below < 0, long: measure("Reported by another installation") };
      });
    }, size);
    expect(rows).toHaveLength(3);
    for (const { short, long } of rows) {
      if (size === "100%") expect(short).toBe(true);
      expect(long.inside, size).toBe(true);
      expect(long.below, size).toBeGreaterThanOrEqual(0);
    }
  }
});

test("a row stretched to the height of its neighbour keeps its parts together, in the middle", async ({ page }) => {
  await open(page, "tests-structure--items");
  const middles = await page.locator(".fui-item[data-variant='outline']").evaluate((row) => [row, ...row.children].map((part) => part.getBoundingClientRect()).map((box) => box.top + box.height / 2));
  expect(middles).toHaveLength(4);
  for (const middle of middles) expect(Math.abs(middle - middles[0]!)).toBeLessThanOrEqual(0.5);
});

test("the recipe of an application's bar: Tab goes as the eye does, the pages stand on its hairline, and on a phone the launcher is its icon", async ({ page }) => {
  await open(page, "tests-structure--application-bar");
  const bar = page.getByRole("banner");
  const launcher = bar.getByRole("button", { name: "Search mail" });
  await expect(launcher.locator(".fui-command-trigger-label")).toBeVisible();
  for (const name of ["Skip to content", "Harbour", "Search mail", "Account: alex@example.test", "Mail12", "Contacts"]) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement!.getAttribute("aria-label") ?? document.activeElement!.textContent)).toBe(name);
  }
  const bottom = (selector: string) => page.locator(selector).evaluate((node) => node.getBoundingClientRect().bottom);
  expect(await bottom(".app-pages .fui-tabs-list")).toBeCloseTo(await bottom(".fui-workspace-header"), 1);
  // What covers that hairline while nothing is under the bar does not cover the line under the current page.
  const onHairline = await bar.getByRole("link", { name: /^Mail/ }).evaluate((link) => {
    const y = link.closest("header")!.getBoundingClientRect().bottom - 0.5;
    return document.elementFromPoint(link.getBoundingClientRect().left + 4, y)?.textContent;
  });
  expect(onHairline).toBe("Mail12");
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(launcher.locator(".fui-command-trigger-label")).toBeHidden();
  expect((await launcher.boundingBox())!.width).toBe(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  // The pages keep to one line and scroll in it.
  expect(new Set(await bar.locator(".fui-tab").evaluateAll((tabs) => tabs.map((tab) => tab.getBoundingClientRect().top))).size).toBe(1);
});

test("a double click on a handle resets the layout and is reported as a user interaction, wherever in the hit target it lands", async ({ page }) => {
  await open(page, "tests-structure--navigation");
  const saved = page.locator("output").first();
  const handle = page.getByRole("separator", { name: "Resize the navigation", exact: true });
  await handle.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(saved).not.toContainText("24 / 36 / 40");
  const box = (await handle.boundingBox())!;
  await page.mouse.dblclick(box.x + 3, box.y + 60);
  await expect(saved).toContainText("Saved layout: 24 / 36 / 40");
});

test("the resizable handle moves with the arrows, Home and End, and a disabled handle leaves the tab order", async ({ page }) => {
  await open(page, "tests-structure--navigation");
  const handle = page.getByRole("separator", { name: "Resize the navigation", exact: true });
  await handle.focus();
  const start = Number(await handle.getAttribute("aria-valuenow"));
  await page.keyboard.press("ArrowRight");
  expect(Number(await handle.getAttribute("aria-valuenow"))).toBeGreaterThan(start);
  await page.keyboard.press("End");
  const end = Number(await handle.getAttribute("aria-valuenow"));
  await page.keyboard.press("Home");
  expect(Number(await handle.getAttribute("aria-valuenow"))).toBeLessThan(end);
  await expect(page.getByRole("separator", { name: "Resize the reader", exact: true })).toHaveAttribute("data-separator", "disabled");
});

test("the grip of a handle is on the middle of its line from right to left, and forced colours keep the line", async ({ page }) => {
  await open(page, "tests-structure--navigation");
  const handle = page.getByRole("separator", { name: "غيّر عرض القائمة" });
  expect((await boxOf(handle.locator(".fui-resizable-grip"))).cx).toBeCloseTo((await boxOf(handle)).cx, 0);
  await page.emulateMedia({ forcedColors: "active" });
  expect(await handle.evaluate((node) => getComputedStyle(node).backgroundColor === getComputedStyle(document.body).color)).toBe(true);
});

test("the recipe of a switcher: it opens on the current link, Tab goes through the links, Escape returns focus to its trigger", async ({ page }) => {
  await open(page, "tests-structure--navigation");
  const trigger = page.getByRole("button", { name: "Switch mailbox: ana@example.test" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const list = page.getByRole("navigation", { name: "Accounts" });
  await expect(list.getByRole("link", { name: "ana@example.test" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(list.getByRole("link", { name: /^shared@example\.test/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

// ---------------------------------------------------------------------------------------- BulkActions parts

const focusedName = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element) return null;
    if (element.tagName === "SELECT") return (element as HTMLSelectElement).labels?.[0]?.textContent?.trim() ?? "select";
    return element.getAttribute("aria-label") ?? element.textContent?.trim() ?? element.tagName;
  });

test("BulkActions parts: the status is a live region that exists at 0 and is the same node at 1; the hidden actions are out of the tab order and the shown ones follow the title row", async ({ page }) => {
  await open(page, "tests-commands--bulk-parts", 1440);
  const root = page.locator(".fui-bulk-actions-root").first();
  const status = root.getByRole("status");
  // 0: the live region is in the DOM, visually hidden (1 px), and the group of actions is not rendered.
  await expect(status).toHaveText("Selected: 0");
  expect(await status.evaluate((element) => ({ live: element.getAttribute("role"), width: element.getBoundingClientRect().width, hidden: element.hasAttribute("data-empty") }))).toEqual({ live: "status", width: 1, hidden: true });
  await expect(root.getByRole("group", { name: "Selection actions" })).toBeHidden();
  await status.evaluate((element) => ((element as HTMLElement & { marked?: boolean }).marked = true));
  // Tab from select-all skips the closed form: the next stop is the first row.
  await root.getByRole("checkbox", { name: "Select all" }).focus();
  await page.keyboard.press("Tab");
  expect(await focusedName(page)).toBe("Select Quarterly planning notes");
  // 1: the same element now says one is selected (a live region that was replaced would not be announced), and the form appears.
  await page.keyboard.press("Space");
  await expect(status).toHaveText("Selected: 1");
  expect(await status.evaluate((element) => (element as HTMLElement & { marked?: boolean }).marked)).toBe(true);
  expect(await status.evaluate((element) => element.hasAttribute("data-empty"))).toBe(false);
  await expect(root.getByRole("group", { name: "Selection actions" })).toBeVisible();
  // The order: select-all, the form's controls, then the rows.
  await root.getByRole("checkbox", { name: "Select all" }).focus();
  const order: (string | null)[] = [];
  for (let index = 0; index < 4; index += 1) {
    await page.keyboard.press("Tab");
    order.push(await focusedName(page));
  }
  expect(order).toEqual(["Action", "Apply", "Clear selection", "Select Quarterly planning notes"]);
  // Clearing empties the region again: the form leaves the tab order and the status is back to hidden, still mounted.
  await root.getByRole("button", { name: "Clear selection" }).click();
  await expect(status).toHaveText("Selected: 0");
  await expect(root.getByRole("group", { name: "Selection actions" })).toBeHidden();
});

test("BulkActions parts on a phone row: the form stays closed (mounted) until the menu button opens it, and the layout does not overflow", async ({ page }) => {
  await open(page, "tests-commands--bulk-parts", 390);
  const root = page.locator(".fui-bulk-actions-root").nth(2);
  const group = root.getByRole("group", { name: "Selection actions" });
  await expect(root.getByRole("status")).toHaveText("Selected: 1");
  await expect(group).toBeHidden();
  expect(await root.locator(".fui-bulk-actions-content[hidden]").count()).toBe(1); // mounted, hidden (a role query does not see it)
  const row = await root.locator("> div").first().boundingBox();
  expect(row!.height).toBeLessThanOrEqual(49);
  await root.getByRole("button", { name: "More actions" }).click();
  await expect(group).toBeVisible();
  await expect(root.getByRole("button", { name: "Hide options" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("BulkActions parts: a layout's own display does not reopen a hidden form", async ({ page }) => {
  await open(page, "tests-commands--bulk-parts", 1440);
  // The story gives the form `display: flex` inline; [hidden] must still win, or Tab would reach a closed form.
  const form = page.locator(".fui-bulk-actions-root").first().locator(".fui-bulk-actions-content");
  expect(await form.evaluate((element) => ({ hidden: element.hasAttribute("hidden"), display: getComputedStyle(element).display }))).toEqual({ hidden: true, display: "none" });
});

// A toolbar's heights are in px, so a larger text does not wrap the bar, and a finger gets 44 of them. A coarse pointer on a
// 390 px screen, at 100 % and 200 % root text, set before the first paint (Firefox does not re-evaluate rem container queries on
// a live change).
test.describe("a toolbar on a phone keeps its targets at 44 px", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  for (const scale of [100, 200]) {
    test(`at ${scale} % root text`, async ({ page }) => {
      await page.addInitScript((size) => {
        const set = () => {
          if (!document.documentElement) return false;
          document.documentElement.style.fontSize = `${size}%`;
          return true;
        };
        if (!set()) new MutationObserver((_, observer) => {
          if (set()) observer.disconnect();
        }).observe(document, { childList: true });
      }, scale);
      await page.goto("/iframe.html?id=tests-controls--toolbars&viewMode=story&globals=theme:light");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
      const bars = await page.evaluate(() =>
        [...document.querySelectorAll(".fui-toolbar")].map((bar) => ({
          label: bar.getAttribute("aria-label"),
          height: Math.round(bar.getBoundingClientRect().height),
          boxes: [...bar.querySelectorAll(".fui-button")]
            .map((button) => button.getBoundingClientRect())
            .filter((box) => box.width > 0)
            .map((box) => [Math.round(box.width), Math.round(box.height)]),
        })),
      );
      expect(bars.length).toBeGreaterThan(3);
      for (const bar of bars) {
        for (const [width, height] of bar.boxes) {
          expect(height, `${bar.label} button height`).toBe(44);
          expect(width, `${bar.label} button width`).toBeGreaterThanOrEqual(44);
        }
      }
      // An icon button (a ToolbarButton and a class-only back link) stays square, and the row stays one row.
      const touch = bars.find((bar) => bar.label === "Message actions, touch")!;
      expect(touch.height).toBe(44);
      expect(touch.boxes.filter(([width]) => width === 44).length).toBe(3);
      expect(bars.find((bar) => bar.label === "Tools")!.boxes, "a vertical bar").toEqual([[44, 44], [44, 44]]);
      // Outside a toolbar a button's 44 px grow with the text, and a parent that stretches its items leaves the square as it is.
      const outside = await page.evaluate(() =>
        ["", "display: grid; inline-size: 300px", "display: flex; block-size: 200px"].map((parent) => {
          const box = document.body.appendChild(document.createElement("div"));
          box.style.cssText = parent;
          box.innerHTML = '<button class="fui-button" data-size="icon"></button>';
          const { width, height } = box.firstElementChild!.getBoundingClientRect();
          box.remove();
          return [Math.round(width), Math.round(height)];
        }),
      );
      expect(outside).toEqual(Array(3).fill([44 * (scale / 100), 44 * (scale / 100)]));
    });
  }
});

// ---------------------------------------------------------------------------------------- data-hit shapes

test("data-hit: 44 reaches four sides, y block-wise only, end block-wise and past the end edge only (LTR and RTL)", async ({ page }) => {
  await open(page, "tests-structure--hit-areas");
  const reach = (demo: string) =>
    page.locator(`[data-demo="${demo}"] [data-hit]`).first().evaluate((element) => {
      const box = element.getBoundingClientRect();
      const before = getComputedStyle(element, "::before");
      const number = (value: string) => Math.round(parseFloat(value));
      // Pixels the target reaches past each painted edge (a negative inset is reach).
      // The insets are from the padding box, so the border is added back to measure from the painted edge.
      const edge = getComputedStyle(element);
      const top = -(number(before.top) + number(edge.borderTopWidth));
      const bottom = -(number(before.bottom) + number(edge.borderBottomWidth));
      const left = -(number(before.left) + number(edge.borderLeftWidth));
      const right = -(number(before.right) + number(edge.borderRightWidth));
      const hit = (x: number, y: number) => document.elementFromPoint(x, y) === element;
      const mid = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      return {
        top, bottom, left, right,
        painted: { width: Math.round(box.width), height: Math.round(box.height) },
        // Hit testing: the element answers 6 px beyond each edge, or it does not.
        above: hit(mid.x, box.y - 6), below: hit(mid.x, box.bottom + 6), before: hit(box.x - 6, mid.y), after: hit(box.right + 6, mid.y),
      };
    });
  const four = await reach("44");
  expect(four).toMatchObject({ top: 10, bottom: 10, left: 10, right: 10, above: true, below: true, before: true, after: true });
  const y = await reach("y");
  // left and right are -1: inset 0 is the padding box, which sits inside the 1 px border, so there is no reach there.
  expect(y).toMatchObject({ top: 10, bottom: 10, left: -1, right: -1, above: true, below: true, before: false, after: false });
  const end = await reach("end");
  expect(end.left).toBe(-1);
  expect(end.right).toBeGreaterThan(0);
  expect(end.top).toBeGreaterThan(0);
  expect(end).toMatchObject({ above: true, below: true, before: false, after: true });
  // The extension is whole: the target is exactly the control height wide and high, however small the painted control is.
  expect(end.painted.width + end.left + end.right).toBe(44);
  expect(end.left).toBeLessThanOrEqual(0);
  expect(end.painted.height + end.top + end.bottom).toBe(44);
  // Right to left the end edge is on the left.
  const rtl = await reach("end-rtl");
  expect(rtl).toMatchObject({ above: true, below: true, before: true, after: false });
  expect(rtl.left).toBeGreaterThan(0);
  expect(rtl.right).toBe(-1);
});

test("the three data-hit shapes, with the target drawn", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.setViewportSize({ width: 1000, height: 900 });
    await page.goto(`/iframe.html?id=tests-structure--hit-areas&viewMode=story&globals=theme:${theme}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("main.catalogue")).toHaveScreenshot(`hit-areas-${theme}.png`);
  }
});

// The rule of a row's name costs no specificity, so a consumer's bare class wins, and a trailing count or tag keeps its width.
test("a menu row cuts a long name by default, keeps a trailing count and tag at their width, and lets a bare consumer class wrap the name", async ({ page }) => {
  await open(page, "tests-structure--navigation-labels");
  const measure = () =>
    page.evaluate(() => {
      const row = (label: string, href: string) => document.querySelector(`nav[aria-label="${label}"] a[href="${href}"]`)!;
      const info = (label: string, href: string) => {
        const link = row(label, href);
        const name = [...link.children].find((child) => child.tagName === "SPAN")! as HTMLElement;
        const tail = link.lastElementChild as HTMLElement;
        const style = getComputedStyle(name);
        return {
          whiteSpace: style.whiteSpace,
          ellipsis: style.textOverflow,
          cut: name.scrollWidth > name.clientWidth,
          height: name.getBoundingClientRect().height,
          line: parseFloat(style.lineHeight),
          tailWidth: tail === name ? 0 : Math.round(tail.getBoundingClientRect().width * 10) / 10,
          tailEnd: Math.round(link.getBoundingClientRect().right - tail.getBoundingClientRect().right),
        };
      };
      return {
        cutPlain: info("Cut labels", "#long"),
        cutCount: info("Cut labels", "#count"),
        cutTag: info("Cut labels", "#tag"),
        cutOwnTag: info("Cut labels", "#own-tag"),
        cutSub: info("Cut labels", "#sub-long"),
        wrapPlain: info("Wrapped labels", "#long"),
        wrapCount: info("Wrapped labels", "#count"),
        wrapSub: info("Wrapped labels", "#sub-long"),
      };
    });
  const narrow = await measure();
  for (const key of ["cutPlain", "cutCount", "cutTag", "cutOwnTag", "cutSub"] as const) {
    expect(narrow[key].whiteSpace, key).toBe("nowrap");
    expect(narrow[key].ellipsis, key).toBe("ellipsis");
    expect(narrow[key].cut, key).toBe(true);
  }
  // A bare `.catalogue-wrap-name { white-space: normal }` (no !important, no row in front) wins, and the name takes more than one line.
  for (const key of ["wrapPlain", "wrapCount", "wrapSub"] as const) {
    expect(narrow[key].whiteSpace, key).toBe("normal");
    expect(narrow[key].height, key).toBeGreaterThan(narrow[key].line * 1.5);
  }
  // The count and the tag are exactly as wide as they are with room to spare: a long name never crushes them.
  await page.evaluate(() => document.querySelectorAll("nav").forEach((nav) => ((nav.parentElement as HTMLElement).style.maxWidth = "900px")));
  const wide = await measure();
  expect(narrow.cutCount.tailWidth).toBe(wide.cutCount.tailWidth);
  expect(narrow.cutTag.tailWidth).toBe(wide.cutTag.tailWidth);
  // A tag a host draws with badgeVariants() is a tag too: as wide, and at the end of the row.
  for (const { cutTag, cutOwnTag } of [narrow, wide]) expect([cutOwnTag.tailWidth, cutOwnTag.tailEnd]).toEqual([cutTag.tailWidth, cutTag.tailEnd]);
  expect(narrow.cutCount.tailWidth).toBeGreaterThan(0);
  expect(narrow.wrapCount.tailWidth).toBe(wide.wrapCount.tailWidth);
});

// A toggle group is as tall as the controls beside it, 32, 40 or 44 px, and an item answers over the whole height of its group.
const toggleHeights = (page: Page) =>
  page.evaluate(() => {
    const read = (label: string) => {
      const group = document.querySelector(`[role="group"][aria-label="${label}"]`)!;
      group.scrollIntoView({ block: "center" });
      const box = group.getBoundingClientRect();
      const item = group.querySelectorAll(".fui-toggle")[1]!;
      const middle = item.getBoundingClientRect().x + item.getBoundingClientRect().width / 2;
      const answers = [box.top + 0.5, box.bottom - 1].every((y) => document.elementFromPoint(middle, y)?.closest(".fui-toggle") === item);
      return { height: box.height, answers };
    };
    return { sm: read("Range, sm"), base: read("Range, default"), lg: read("Range, lg"), theme: read("Theme, large"), coarse: matchMedia("(pointer: coarse)").matches };
  });
test("a toggle group and a theme switcher are as tall as the controls beside them, and answer over that whole height", async ({ page }) => {
  await open(page, "tests-controls--toggles");
  const heights = await toggleHeights(page);
  expect(heights).toEqual({
    sm: { height: 32, answers: true },
    base: { height: 40, answers: true },
    lg: { height: 44, answers: true },
    theme: { height: 44, answers: true },
    coarse: false,
  });
});
test.describe("on a coarse pointer", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("every size of a toggle group is a 44 px target", async ({ page }) => {
    await page.goto("/iframe.html?id=tests-controls--toggles&viewMode=story&globals=theme:light");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const target = { height: 44, answers: true };
    expect(await toggleHeights(page)).toEqual({ sm: target, base: target, lg: target, theme: target, coarse: true });
  });
});
