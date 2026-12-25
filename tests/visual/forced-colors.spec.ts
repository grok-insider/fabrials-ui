// Windows high contrast, as Chromium emulates it. Every assertion reads a computed style that the forced-colors block of styles.css
// is responsible for; none compares pixels, and no reference image is added.
// Chromium only: WebKit's emulation does not map system colors (it was already seen to paint everything Canvas on x-tracker), so a
// red result there would be a false one; Firefox is looked at by hand, but for the mark of what is at work.
import { chromium, expect, firefox, test, type Page } from "@playwright/test";

test.skip(({ browserName }) => browserName !== "chromium", "forced-colors emulation maps system colors in Chromium only");

type Scheme = "light" | "dark";

async function open(page: Page, id: string, scheme: Scheme, theme: Scheme = scheme) {
  await page.emulateMedia({ forcedColors: "active", colorScheme: scheme });
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/**
 * What a system color is in this palette. A probe that is itself forced would answer Canvas for everything, so it opts out
 * (the assertions would pass for the wrong reason otherwise).
 */
async function palette(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.forcedColorAdjust = "none";
    document.body.append(probe);
    const out: Record<string, string> = {};
    for (const name of ["Canvas", "CanvasText", "Highlight", "HighlightText", "GrayText"]) {
      probe.style.backgroundColor = name;
      out[name] = getComputedStyle(probe).backgroundColor;
    }
    probe.remove();
    return out;
  });
}

/**
 * The painted colour at a fraction of an element's width, from a screenshot of it, half way down unless `down` says where. For what
 * getComputedStyle cannot answer: the filled part of a <progress> lives in a UA pseudo-element whose computed style is not the
 * painted one, and a forced palette drops a gradient that is still in the computed style.
 */
async function paintedAt(page: Page, selector: string, fractions: number[], down = 0.5): Promise<string[]> {
  const png = await page.locator(selector).first().screenshot();
  return page.evaluate(
    async ([base64, at, row]) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(bitmap, 0, 0);
      return (at as number[]).map((fraction) => {
        const x = Math.min(bitmap.width - 1, Math.max(0, Math.round(bitmap.width * fraction)));
        return Array.from(context.getImageData(x, Math.floor(bitmap.height * row), 1, 1).data).join(",");
      });
    },
    [png.toString("base64"), fractions, down] as const,
  );
}

type Computed = Partial<Record<string, string>>;
/** Computed styles of the first match of `selector` (or of its pseudo-element), by property name in camelCase. */
function style(page: Page, selector: string, properties: string[], pseudo?: string): Promise<Computed> {
  return page.evaluate(
    ([sel, props, pseudoElement]) => {
      const element = document.querySelector(sel as string);
      if (!element) throw new Error(`no ${sel}`);
      const computed = getComputedStyle(element, (pseudoElement as string | undefined) || null) as unknown as Record<string, string>;
      return Object.fromEntries((props as string[]).map((name) => [name, computed[name]]));
    },
    [selector, properties, pseudo] as const,
  );
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`forced colors, ${scheme} palette`, () => {
    test("components: meters, status dots, badges, radios, avatars, tabs and toggles", async ({ page }) => {
      await open(page, "tests-components-gallery--gallery", scheme);
      const system = await palette(page);

      // 2. A meter is an edged track with a Highlight fill, not two Canvas boxes.
      expect(await style(page, ".fui-meter-indicator", ["backgroundColor"])).toEqual({ backgroundColor: system.Highlight });
      expect(await style(page, ".fui-meter-track", ["borderTopStyle", "borderTopColor"])).toEqual({
        borderTopStyle: "solid",
        borderTopColor: system.CanvasText,
      });

      // 1. The mark of a state is a shape and not a colour: every tone is the same filled square, and the word says which it is.
      const dots = await page.evaluate(() => [...document.querySelectorAll(".fui-status-dot:not([data-hollow])")].map((dot) => getComputedStyle(dot).backgroundColor));
      expect(dots.length).toBeGreaterThan(3);
      expect(new Set(dots)).toEqual(new Set([system.CanvasText]));

      // 3. A badge has lost its plate: an outline says where it ends.
      expect(await style(page, ".fui-badge", ["outlineStyle", "outlineWidth", "outlineColor"])).toEqual({
        outlineStyle: "solid",
        outlineWidth: "1px",
        outlineColor: system.CanvasText,
      });

      // 2. The dot of the checked radio, and its edge, are Highlight; the unchecked ones show no dot.
      expect(await style(page, ".fui-radio[data-checked] .fui-radio-indicator", ["backgroundColor"])).toEqual({ backgroundColor: system.Highlight });
      expect(await style(page, ".fui-radio[data-checked]", ["borderTopColor"])).toEqual({ borderTopColor: system.Highlight });

      // 3. An avatar's edge.
      expect(await style(page, ".fui-avatar", ["outlineStyle"])).toEqual({ outlineStyle: "solid" });

      // 3. The active segmented tab is a Highlight bar, like a pressed toggle.
      expect(await style(page, '.fui-tabs-list[data-variant="segmented"] .fui-tab[data-active]', ["content", "backgroundColor"], "::after")).toEqual({
        content: '""',
        backgroundColor: system.Highlight,
      });

      // 3. A pressed toggle is a Highlight bar under its label, and the label keeps CanvasText: a Highlight fill behind the label
      // would get Chromium's Canvas backplate and read HighlightText on white. The unpressed ones have no bar.
      const group = ".fui-toggle-group:has(.fui-toggle[data-pressed]) ";
      expect(await style(page, `${group}.fui-toggle[data-pressed]`, ["color", "backgroundColor"])).toEqual({
        color: system.CanvasText,
        backgroundColor: system.Canvas,
      });
      expect(await style(page, `${group}.fui-toggle[data-pressed]`, ["content", "position", "backgroundColor", "blockSize"], "::after")).toEqual({
        content: '""',
        position: "absolute",
        backgroundColor: system.Highlight,
        blockSize: "3px",
      });
      expect(await style(page, `${group}.fui-toggle:not([data-pressed])`, ["content"], "::after")).toEqual({ content: "none" });
      expect(await style(page, ".fui-toggle-group", ["outlineStyle"])).toEqual({ outlineStyle: "solid" });
    });

    test("a focused pressed toggle still shows the bar and the ring", async ({ page }) => {
      await open(page, "tests-components-gallery--gallery", scheme);
      const system = await palette(page);
      // The theme switcher's pressed segment is a tab stop (a toggle group is a roving one, and its pressed item is not the first).
      const pressed = page.locator(".fui-theme-switcher .fui-toggle[data-pressed]").first();
      for (let press = 0; press < 5; press += 1) {
        await page.keyboard.press("Tab");
        if (await pressed.evaluate((element) => element === document.activeElement)) break;
      }
      await expect(pressed).toBeFocused();
      const both = await pressed.evaluate((element) => {
        const ring = getComputedStyle(element);
        const bar = getComputedStyle(element, "::after");
        return { ring: `${ring.outlineStyle} ${ring.outlineWidth}`, bar: bar.backgroundColor, color: ring.color };
      });
      // The ring is the UA's focus ring and the pressed state is still told by the bar: they do not share an outline.
      expect(both).toEqual({ ring: "solid 2px", bar: system.Highlight, color: system.CanvasText });
    });

    test("controls: the switch, checked and mixed checkboxes, progress and the native select", async ({ page }) => {
      await open(page, "tests-foundation--controls", scheme);
      const system = await palette(page);

      // On: a Highlight track and a HighlightText thumb. Off: an edge with nothing inside it but the thumb, in CanvasText.
      expect(await style(page, ".fui-switch[data-checked]", ["backgroundColor"])).toEqual({ backgroundColor: system.Highlight });
      expect(await style(page, ".fui-switch[data-checked] .fui-switch-thumb", ["backgroundColor"])).toEqual({ backgroundColor: system.HighlightText });
      await page.locator(".fui-switch").click();
      await expect(page.locator(".fui-switch[data-checked]")).toHaveCount(0);
      const off = await style(page, ".fui-switch", ["backgroundColor", "borderTopStyle"]);
      expect(off.borderTopStyle).toBe("solid");
      expect([system.Canvas, system.Canvas.replace("rgb(", "rgba(").replace(")", ", 0)")]).toContain(off.backgroundColor);
      expect(await style(page, ".fui-switch .fui-switch-thumb", ["backgroundColor"])).toEqual({ backgroundColor: system.CanvasText });

      for (const selector of [".fui-checkbox[data-checked]", ".fui-checkbox[data-indeterminate]"]) {
        expect(await style(page, selector, ["backgroundColor", "color"])).toEqual({ backgroundColor: system.Highlight, color: system.HighlightText });
      }

      expect(await style(page, ".fui-progress-track", ["borderTopStyle", "borderTopColor"])).toEqual({ borderTopStyle: "solid", borderTopColor: system.CanvasText });
      // 42 %: the filled part is painted (Highlight over Canvas), the rest is Canvas.
      const [filled, empty] = await paintedAt(page, ".fui-progress-track", [0.2, 0.9]);
      expect(empty).toBe(`${system.Canvas.match(/\d+/g)!.slice(0, 3).join(",")},255`);
      expect(filled).not.toBe(empty);

      // 2. The underline tabs' indicator.
      expect(await style(page, ".fui-tabs-indicator", ["backgroundColor"])).toEqual({ backgroundColor: system.Highlight });
    });

    test("monitoring: activity cells step through Highlight, a check that failed stands out, and the mark of an event is a shape", async ({ page }) => {
      await open(page, "tests-monitoring--gallery", scheme);
      const system = await palette(page);
      const fills = await page.evaluate(() =>
        ['[data-level="0"]', '[data-level="1"]', '[data-level="2"]', '[data-level="3"]', '[data-level="4"]:not([data-tone])', '[data-tone="success"]', '[data-tone="danger"]'].map(
          (state) => getComputedStyle(document.querySelector(`.fui-activity-cell${state}`)!).backgroundColor,
        ),
      );
      const [empty, one, two, three, full, well, failed] = fills;
      expect(full).toBe(system.Highlight);
      expect(failed).toBe(system.Highlight);
      expect(new Set([system.Canvas, empty, one, two, three, full, well]).size).toBe(7);

      // A tab list that is not Base UI's (the link tabs) has no indicator element: the current tab draws its own bar.
      expect(await style(page, ".fui-nav-tab[data-active]", ["content", "position", "backgroundColor", "blockSize"], "::after")).toEqual({
        content: '""',
        position: "absolute",
        backgroundColor: system.Highlight,
        blockSize: "2px",
      });
      expect(await style(page, ".fui-nav-tab:not([data-active])", ["content"], "::after")).toEqual({ content: "none" });

      expect(await style(page, ".fui-timeline-marker .fui-status-dot", ["backgroundColor"])).toEqual({ backgroundColor: system.CanvasText });
    });

    test("people: a badge of any tone is a shape, and a count is words in a box", async ({ page }) => {
      await open(page, "tests-media--people", scheme);
      const system = await palette(page);
      const badges = await page.locator(".fui-avatar-badge").evaluateAll((nodes) => nodes.map((node) => [node.childNodes.length > 0, getComputedStyle(node).backgroundColor, getComputedStyle(node).borderTopColor]));
      expect(new Set(badges.map(([count]) => count)).size).toBe(2);
      for (const [count, fill, edge] of badges) expect([fill, edge]).toEqual(count ? [system.Canvas, system.CanvasText] : [system.CanvasText, system.Canvas]);
    });

    test("states: a hollow mark is an edge with no fill, and a state without a plate gets no box", async ({ page }) => {
      await open(page, "tests-feedback--tags", scheme);
      const system = await palette(page);
      const hollow = await style(page, ".fui-status-dot[data-hollow]", ["outlineStyle", "outlineColor", "backgroundColor"]);
      expect(hollow).toMatchObject({ outlineStyle: "solid", outlineColor: system.CanvasText });
      expect(hollow.backgroundColor).toMatch(/, 0\)$/);
      expect(await style(page, ".fui-badge[data-bare]", ["outlineStyle"])).toEqual({ outlineStyle: "none" });
    });

    test("loading: bars and shapes are greys of the palette, quieter than the text they stand for, and plates keep their edge", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "tests-loading--gallery", scheme);
      const system = await palette(page);
      const grey = (color: string) => Number(color.match(/[\d.]+/g)![0]);
      const [paper, ink] = [grey(system.Canvas), grey(system.CanvasText)];
      for (const selector of [".fui-card-title", ".fui-stat-value", ".fui-button", ".fui-badge", ".fui-meter-track", ".fui-sparkline"]) {
        const [painted] = await paintedAt(page, `[data-fui-loading] ${selector}`, [selector === ".fui-card-title" ? 0.02 : 0.1]);
        const share = (grey(painted) - paper) / (ink - paper);
        expect(share, selector).toBeGreaterThan(0.15);
        expect(share, selector).toBeLessThan(0.45);
      }
      expect(await style(page, "[data-fui-loading] .fui-card", ["borderTopColor", "borderTopWidth"])).toEqual({ borderTopColor: system.CanvasText, borderTopWidth: "1px" });

      await open(page, "tests-foundation--states", scheme);
      const [bone] = await paintedAt(page, ".fui-skeleton", [0.5]);
      expect(bone).not.toBe(`${system.Canvas.match(/\d+/g)!.slice(0, 3).join(",")},255`);
    });

    test("progress: segments and a ring in Highlight; work of unknown length is a still dashed line, even with motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await open(page, "tests-feedback--progress-bars", scheme);
      const system = await palette(page);
      expect(await style(page, ".fui-progress-segment", ["borderTopColor"])).toEqual({ borderTopColor: system.CanvasText });
      expect(await style(page, ".fui-progress-segment", ["backgroundColor"], "::before")).toEqual({ backgroundColor: system.Highlight });
      expect(await style(page, ".fui-progress-ring-fill", ["stroke"])).toEqual({ stroke: system.Highlight });
      expect(await style(page, ".fui-progress-ring-track", ["stroke", "strokeWidth"])).toEqual({ stroke: system.CanvasText, strokeWidth: "1px" });
      const unknown = await style(page, ".fui-progress-indicator[data-indeterminate]", ["forcedColorAdjust", "animationName", "backgroundImage"], "::before");
      expect(unknown).toMatchObject({ forcedColorAdjust: "none", animationName: "none" });
      expect(unknown.backgroundImage).toContain(system.Highlight);
      expect(await style(page, ".fui-progress-ring-light", ["display"])).toEqual({ display: "none" });
    });

    test("a scroll area's thumb is CanvasText, and the region draws its focus ring", async ({ page }) => {
      await open(page, "tests-catalogue--gallery", scheme);
      const system = await palette(page);
      await expect(page.locator(".fui-scrollbar-thumb").first()).toBeVisible();
      expect(await style(page, ".fui-scrollbar-thumb", ["backgroundColor"])).toEqual({ backgroundColor: system.CanvasText });
      await page.getByRole("region", { name: "Suggestions" }).focus();
      await page.keyboard.press("ArrowDown");
      expect(await style(page, ".fui-scroll-area", ["outlineStyle"])).toEqual({ outlineStyle: "solid" });
    });

    test("charts: each series has a colour and a form of its own, the same on its key, and the axis text is CanvasText", async ({ page }) => {
      await open(page, "tests-charts--forms", scheme);
      const system = await palette(page);
      const drawn = await page.evaluate(() =>
        [...document.querySelectorAll(".fui-chart:has(.fui-chart-legend)")].map((chart) => {
          const looks = (selector: string) =>
            [...chart.querySelectorAll(selector)].map((path) => {
              const { stroke, strokeDasharray } = getComputedStyle(path);
              return { stroke, form: strokeDasharray };
            });
          return { keys: looks(".fui-chart-legend .fui-chart-series"), marks: looks(".fui-chart-plot .fui-chart-series") };
        }),
      );
      expect(drawn.length).toBeGreaterThan(6);
      for (const { keys, marks } of drawn) {
        expect(marks).toEqual(keys);
        expect(new Set(keys.map(({ form }) => form)).size).toBe(keys.length);
        expect(keys.map(({ stroke }) => stroke)).not.toContain(system.Canvas);
      }
      expect(Math.max(...drawn.map(({ keys }) => keys.length))).toBe(6);
      expect(await style(page, ".fui-chart-plot text", ["fill"])).toEqual({ fill: system.CanvasText });
    });

    test("the axis text is readable when the page's theme is not the palette's", async ({ page }) => {
      // A light page under a dark high-contrast palette (or the reverse): the theme's muted ink would sit on the wrong Canvas.
      const other: Scheme = scheme === "light" ? "dark" : "light";
      await open(page, "tests-catalogue--charts", scheme, other);
      const system = await palette(page);
      expect(await style(page, ".fui-chart-plot text", ["fill"])).toEqual({ fill: system.CanvasText });
    });

    test("a calendar: the chosen day is a number on Highlight, a range is two lines, today is a dot and a day off is GrayText", async ({ page }) => {
      await open(page, "tests-dates--calendars", scheme);
      const system = await palette(page);
      // Without its own colours the number would have a plate of Canvas behind it, and be HighlightText on that.
      expect(await style(page, ".fui-calendar-day[data-selected]", ["backgroundColor", "color", "forcedColorAdjust"])).toEqual({
        backgroundColor: system.Highlight,
        color: system.HighlightText,
        forcedColorAdjust: "none",
      });
      const line = { borderTopWidth: "1px", borderTopColor: system.Highlight, borderBottomWidth: "1px", borderInlineStartWidth: "0px" };
      expect(await style(page, "td[data-in-range] > .fui-calendar-day:not([data-selected])", Object.keys(line))).toEqual(line);
      expect(await style(page, ".fui-calendar-day[data-today]", ["borderTopWidth", "borderTopColor"], "::after")).toEqual({ borderTopWidth: "2px", borderTopColor: system.CanvasText });
      expect(await style(page, ".fui-calendar-day[data-disabled]", ["color"])).toEqual({ color: system.GrayText });
    });

    test("focus that was only a box-shadow: an input group and the command input draw a Highlight ring", async ({ page }) => {
      await open(page, "tests-catalogue--gallery", scheme);
      const system = await palette(page);
      for (const [control, wrapper, offset] of [
        [".fui-input-group-control", ".fui-input-group", "2px"],
        [".fui-command-input", ".fui-command-input-wrapper", "-2px"],
      ]) {
        await page.locator(control).first().focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await expect(page.locator(control).first()).toBeFocused();
        expect(await style(page, wrapper, ["outlineStyle", "outlineWidth", "outlineColor", "outlineOffset"])).toEqual({
          outlineStyle: "solid",
          outlineWidth: "2px",
          outlineColor: system.Highlight,
          outlineOffset: offset,
        });
      }
    });

    test("a highlighted row of a menu, a context menu, a select and a command list is an outline in Highlight", async ({ page }) => {
      // The tint behind a row is gone in high contrast: the row the arrows are on keeps a shape, as a row of the combobox does.
      await open(page, "tests-behaviour--menus", scheme);
      const system = await palette(page);
      const ring = { outlineStyle: "solid", outlineWidth: "2px", outlineColor: system.Highlight, outlineOffset: "-2px" };
      await page.getByRole("button", { name: "View" }).click();
      const menu = page.getByRole("menu", { name: "View" });
      await expect(menu).toBeVisible();
      const highlighted = page.locator(".fui-menu-item[data-highlighted]");
      await menu.press("ArrowDown");
      await expect(highlighted).toBeVisible();
      expect(await style(page, ".fui-menu-item[data-highlighted]", ["outlineStyle", "outlineWidth", "outlineColor", "outlineOffset"])).toEqual(ring);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
      // The context menu is the same row. It has the focus a moment after it is there, so the arrow waits for that.
      const box = (await page.getByText("Invoice 2025-0412").boundingBox())!;
      await page.mouse.click(box.x + 24, box.y + 12, { button: "right" });
      await expect(page.getByRole("menu")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(highlighted).toBeVisible();
      expect(await style(page, ".fui-menu-item[data-highlighted]", ["outlineColor"])).toEqual({ outlineColor: system.Highlight });
      await page.keyboard.press("Escape");
      // A select's rows are the same row too.
      await open(page, "tests-parts--select-parts", scheme);
      await expect(page.locator(".fui-select-list .fui-menu-item[data-highlighted]")).toBeVisible();
      expect(await style(page, ".fui-select-list .fui-menu-item[data-highlighted]", ["outlineColor", "outlineOffset"])).toEqual({
        outlineColor: system.Highlight,
        outlineOffset: "-2px",
      });
      // And a command list's own active row.
      await open(page, "tests-parts--commands", scheme);
      await page.keyboard.press("ArrowDown");
      await expect(page.locator(".fui-command-item[data-selected='true']").first()).toBeVisible();
      expect(await style(page, ".fui-command-item[data-selected='true']", ["outlineColor", "outlineOffset"])).toEqual({
        outlineColor: system.Highlight,
        outlineOffset: "-2px",
      });
    });

    test("a native select gives way to the browser's own arrow", async ({ page }) => {
      await open(page, "tests-enterprise--preferences", scheme);
      expect(await style(page, "select.fui-native-select", ["appearance", "backgroundImage"])).toEqual({ appearance: "auto", backgroundImage: "none" });
    });
  });
}

for (const [name, engine] of Object.entries({ chromium, firefox }))
  test(`${name}: what is at work shows its mark, in the ink of the words beside it`, async () => {
    const browser = await engine.launch();
    const page = await browser.newPage({ colorScheme: "dark", forcedColors: "active", reducedMotion: "reduce" });
    await page.goto(`http://127.0.0.1:${process.env.STORYBOOK_PORT ?? "6041"}/iframe.html?id=tests-foundation--controls&viewMode=story&globals=theme:dark`);
    const key = page.locator(".fui-button[data-loading]").first();
    await expect(key).toBeVisible();
    const ink = () => key.evaluate((node) => `${getComputedStyle(node).color.match(/\d+/g)!.join(",")},255`);
    // The lit cell stands at the top of the ring.
    const lit = () => paintedAt(page, ".fui-button[data-loading] .fui-spinner", [0.5], 0.125);
    expect(await lit()).toEqual([await ink()]);
    // In a row that the palette marks, the ink is the one of that row.
    const before = await ink();
    await key.evaluate((node) => (node.style.cssText = "forced-color-adjust: none; background: Highlight; color: HighlightText"));
    expect(await ink()).not.toBe(before);
    expect(await lit()).toEqual([await ink()]);
    await browser.close();
  });
