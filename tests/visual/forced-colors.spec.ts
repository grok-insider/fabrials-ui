// The colours of the system in place of the page's (Windows high contrast), as Chromium emulates them. That every state and every
// drawing is seen there is asked of each bench (references.ts); this is the rest: amounts, edges, marks and a focus that was a shadow.
// WebKit's emulation paints everything Canvas and would answer for itself; Firefox is asked about the mark of what is at work.
import { chromium, expect, firefox, test, type Page } from "@playwright/test";

/** The colours of a palette. A probe that was itself forced would answer Canvas for all of them. */
const palette = (page: Page) =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.forcedColorAdjust = "none";
    const read = (name: string) => ((probe.style.backgroundColor = name), getComputedStyle(probe).backgroundColor);
    const system = { Canvas: read("Canvas"), CanvasText: read("CanvasText"), Highlight: read("Highlight"), HighlightText: read("HighlightText"), GrayText: read("GrayText") };
    probe.remove();
    return system;
  });

/** Opens a story once and asks the same of both palettes. The page keeps its light theme, so the dark one is a palette the theme knows nothing of. */
async function inBothPalettes(page: Page, story: string, ask: (system: Awaited<ReturnType<typeof palette>>) => Promise<void>) {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const colorScheme of ["light", "dark"] as const)
    await test.step(`${colorScheme} palette`, async () => {
      await page.emulateMedia({ forcedColors: "active", colorScheme });
      await ask(await palette(page));
    });
}

/** Computed styles of the first match of `selector`, or of its pseudo-element. */
const style = (page: Page, selector: string, properties: string[], pseudo?: string) =>
  page.locator(selector).first().evaluate(
    (node, [properties, pseudo]) => {
      const computed = getComputedStyle(node, pseudo) as unknown as Record<string, string>;
      return Object.fromEntries(properties.map((name) => [name, computed[name]]));
    },
    [properties, pseudo] as const,
  );

/** The colour painted at fractions of an element's width, half way down unless `down` says where: a gradient and a `<progress>` answer nothing else. */
async function paintedAt(page: Page, selector: string, fractions: number[], down = 0.5): Promise<string[]> {
  const png = (await page.locator(selector).first().screenshot()).toString("base64");
  return page.evaluate(
    async ([png, fractions, down]) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      context.drawImage(image, 0, 0);
      return fractions.map((at) => `rgb(${context.getImageData(Math.min(image.width - 1, Math.round(image.width * at)), Math.floor(image.height * down), 1, 1).data.slice(0, 3).join(", ")})`);
    },
    [png, fractions, down] as const,
  );
}

test("plates keep an edge, amounts keep their fill, and a tone is a shape and not a colour", async ({ page }) => {
  await inBothPalettes(page, "tests-components-gallery--gallery", async (system) => {
    expect(await style(page, ".fui-meter-track", ["borderTopStyle", "borderTopColor"])).toEqual({ borderTopStyle: "solid", borderTopColor: system.CanvasText });
    expect(await style(page, ".fui-meter-indicator", ["backgroundColor"])).toEqual({ backgroundColor: system.Highlight });
    expect(await style(page, ".fui-badge", ["outlineStyle", "outlineWidth", "outlineColor"])).toEqual({ outlineStyle: "solid", outlineWidth: "1px", outlineColor: system.CanvasText });
    for (const plate of [".fui-avatar", ".fui-toggle-group"]) expect(await style(page, plate, ["outlineStyle"]), plate).toEqual({ outlineStyle: "solid" });
    const dots = await page.locator(".fui-status-dot:not([data-hollow])").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor));
    expect(dots.length).toBeGreaterThan(3);
    expect(new Set(dots)).toEqual(new Set([system.CanvasText]));
  });
  // The state of a pressed key is a bar under its word: a fill behind it would get Chromium's plate of Canvas under the letters. The
  // ring of the focus is another line, so both are seen.
  const pressed = page.locator(".fui-theme-switcher .fui-toggle[data-pressed]").first();
  for (let press = 0; press < 5 && !(await pressed.evaluate((node) => node === document.activeElement)); press += 1) await page.keyboard.press("Tab");
  await expect(pressed).toBeFocused();
  const { CanvasText, Highlight } = await palette(page);
  expect(await style(page, ".fui-theme-switcher .fui-toggle[data-pressed]", ["color", "outlineStyle", "outlineWidth"])).toEqual({ color: CanvasText, outlineStyle: "solid", outlineWidth: "2px" });
  expect(await style(page, ".fui-theme-switcher .fui-toggle[data-pressed]", ["backgroundColor", "blockSize"], "::after")).toEqual({ backgroundColor: Highlight, blockSize: "3px" });
});

test("a progress bar is filled as far as it says, and a switch that is off is an edge with its thumb in it", async ({ page }) => {
  await inBothPalettes(page, "tests-foundation--controls", async (system) => {
    expect(await style(page, ".fui-progress-track", ["borderTopStyle", "borderTopColor"])).toEqual({ borderTopStyle: "solid", borderTopColor: system.CanvasText });
    const [filled, empty] = await paintedAt(page, ".fui-progress-track", [0.2, 0.9]);
    expect(empty).toBe(system.Canvas);
    expect(filled).not.toBe(empty);
  });
  await page.locator(".fui-switch").click();
  await expect(page.locator(".fui-switch[data-checked]")).toHaveCount(0);
  const { CanvasText } = await palette(page);
  expect(await style(page, ".fui-switch", ["borderTopStyle"])).toEqual({ borderTopStyle: "solid" });
  expect(await style(page, ".fui-switch-thumb", ["backgroundColor"])).toEqual({ backgroundColor: CanvasText });
});

test("the cells of a chart of days step through Highlight, a check that failed stands out, and the mark of an event is a shape", async ({ page }) => {
  await inBothPalettes(page, "tests-monitoring--gallery", async (system) => {
    const fills: string[] = [];
    for (const state of ['[data-level="0"]', '[data-level="1"]', '[data-level="2"]', '[data-level="3"]', '[data-level="4"]:not([data-tone])', '[data-tone="success"]', '[data-tone="danger"]'])
      fills.push((await style(page, `.fui-activity-cell${state}`, ["backgroundColor"])).backgroundColor!);
    expect([fills[4], fills[6]]).toEqual([system.Highlight, system.Highlight]);
    expect(new Set([system.Canvas, ...fills]).size).toBe(7);
    expect(await style(page, ".fui-timeline-marker .fui-status-dot", ["backgroundColor"])).toEqual({ backgroundColor: system.CanvasText });
  });
});

test("the badge of an avatar is a shape in any tone, and a count is words in a box", async ({ page }) => {
  await inBothPalettes(page, "tests-media--people", async (system) => {
    const badges = await page.locator(".fui-avatar-badge").evaluateAll((nodes) => nodes.map((node) => [node.childNodes.length > 0, getComputedStyle(node).backgroundColor, getComputedStyle(node).borderTopColor]));
    expect(new Set(badges.map(([count]) => count)).size).toBe(2);
    for (const [count, fill, edge] of badges) expect([fill, edge]).toEqual(count ? [system.Canvas, system.CanvasText] : [system.CanvasText, system.Canvas]);
  });
});

test("a hollow mark is an edge with no fill, and a state without a plate gets no box", async ({ page }) => {
  await inBothPalettes(page, "tests-feedback--tags", async (system) => {
    expect(await style(page, ".fui-status-dot[data-hollow]", ["outlineStyle", "outlineColor", "backgroundColor"])).toEqual({
      outlineStyle: "solid",
      outlineColor: system.CanvasText,
      backgroundColor: expect.stringMatching(/, 0\)$/),
    });
    expect(await style(page, ".fui-badge[data-bare]", ["outlineStyle"])).toEqual({ outlineStyle: "none" });
  });
});

test("a skeleton is greys of the palette, quieter than the text it stands for, and its plates keep their edge", async ({ page }) => {
  await inBothPalettes(page, "tests-loading--gallery", async (system) => {
    const grey = (colour: string) => Number(/\d+/.exec(colour)![0]);
    const [paper, ink] = [grey(system.Canvas), grey(system.CanvasText)];
    for (const selector of [".fui-card-title", ".fui-stat-value", ".fui-button", ".fui-badge", ".fui-meter-track", ".fui-sparkline"]) {
      const [painted] = await paintedAt(page, `[data-fui-loading] ${selector}`, [selector === ".fui-card-title" ? 0.02 : 0.1]);
      const share = (grey(painted!) - paper) / (ink - paper);
      expect(share, selector).toBeGreaterThan(0.15);
      expect(share, selector).toBeLessThan(0.45);
    }
    expect(await style(page, "[data-fui-loading] .fui-card", ["borderTopColor", "borderTopWidth"])).toEqual({ borderTopColor: system.CanvasText, borderTopWidth: "1px" });
  });
});

test("the parts of a bar and a ring are Highlight, and work of unknown length is a still dashed line, with motion too", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await inBothPalettes(page, "tests-feedback--progress-bars", async (system) => {
    expect(await style(page, ".fui-progress-segment", ["borderTopColor"])).toEqual({ borderTopColor: system.CanvasText });
    expect(await style(page, ".fui-progress-segment", ["backgroundColor"], "::before")).toEqual({ backgroundColor: system.Highlight });
    expect(await style(page, ".fui-progress-ring-fill", ["stroke"])).toEqual({ stroke: system.Highlight });
    expect(await style(page, ".fui-progress-ring-track", ["stroke", "strokeWidth"])).toEqual({ stroke: system.CanvasText, strokeWidth: "1px" });
    expect(await style(page, ".fui-progress-ring-light", ["display"])).toEqual({ display: "none" });
    expect(await style(page, ".fui-progress-indicator[data-indeterminate]", ["forcedColorAdjust", "animationName", "backgroundImage"], "::before")).toEqual({
      forcedColorAdjust: "none",
      animationName: "none",
      backgroundImage: expect.stringContaining(system.Highlight),
    });
  });
});

test("a thumb that scrolls is ink, and what drew its focus with a shadow draws a ring", async ({ page }) => {
  await inBothPalettes(page, "tests-catalogue--gallery", async (system) => {
    await expect(page.locator(".fui-scrollbar-thumb").first()).toBeVisible();
    expect(await style(page, ".fui-scrollbar-thumb", ["backgroundColor"])).toEqual({ backgroundColor: system.CanvasText });
    await page.getByRole("region", { name: "Suggestions" }).focus();
    await page.keyboard.press("ArrowDown");
    expect(await style(page, ".fui-scroll-area", ["outlineStyle"])).toEqual({ outlineStyle: "solid" });
    for (const [control, wrapper, outlineOffset] of [
      [".fui-input-group-control", ".fui-input-group", "2px"],
      [".fui-command-input", ".fui-command-input-wrapper", "-2px"],
    ] as const) {
      await page.locator(control).first().focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(page.locator(control).first()).toBeFocused();
      expect(await style(page, wrapper, ["outlineStyle", "outlineWidth", "outlineColor", "outlineOffset"])).toEqual({ outlineStyle: "solid", outlineWidth: "2px", outlineColor: system.Highlight, outlineOffset });
    }
  });
});

test("each series of a chart has a colour and a form of its own, the same on its key, and what is written on an axis is ink", async ({ page }) => {
  await inBothPalettes(page, "tests-charts--forms", async (system) => {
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
});

test("the chosen day of a calendar is a number on Highlight, a range is two lines, today is a dot and a day off is GrayText", async ({ page }) => {
  await inBothPalettes(page, "tests-dates--calendars", async (system) => {
    // Without its own colours the number would have a plate of Canvas behind it, and be HighlightText on that.
    expect(await style(page, ".fui-calendar-day[data-selected]", ["backgroundColor", "color", "forcedColorAdjust"])).toEqual({ backgroundColor: system.Highlight, color: system.HighlightText, forcedColorAdjust: "none" });
    const line = { borderTopWidth: "1px", borderTopColor: system.Highlight, borderBottomWidth: "1px", borderInlineStartWidth: "0px" };
    expect(await style(page, "td[data-in-range] > .fui-calendar-day:not([data-selected])", Object.keys(line))).toEqual(line);
    expect(await style(page, ".fui-calendar-day[data-today]", ["borderTopWidth", "borderTopColor"], "::after")).toEqual({ borderTopWidth: "2px", borderTopColor: system.CanvasText });
    expect(await style(page, ".fui-calendar-day[data-disabled]", ["color"])).toEqual({ color: system.GrayText });
  });
});

for (const [name, engine] of Object.entries({ chromium, firefox }))
  test(`${name}: what is at work shows its mark, in the ink of the words beside it`, async () => {
    const browser = await engine.launch();
    const page = await browser.newPage({ colorScheme: "dark", forcedColors: "active", reducedMotion: "reduce" });
    await page.goto(`http://127.0.0.1:${process.env.STORYBOOK_PORT ?? "6041"}/iframe.html?id=tests-foundation--controls&viewMode=story&globals=theme:dark`);
    const key = page.locator(".fui-button[data-loading]").first();
    await expect(key).toBeVisible();
    const ink = () => key.evaluate((node) => getComputedStyle(node).color);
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
