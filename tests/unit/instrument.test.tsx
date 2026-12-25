import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Card, CardCaption, CornerMarks, GridGuides, Meter, Stat } from "../../packages/ui/src";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const tokens = readFileSync(new URL("../../packages/ui/src/tokens.css", import.meta.url), "utf8");
// Light, dark and the dark half of data-theme="system", in that order.
const themes = [declared(tokens, ":root"), declared(tokens, ".dark"), declared(tokens, '[data-theme="system"]', "(prefers-color-scheme: dark)")];

test("corner marks wrap their child and add four decorative crosses that never take focus", () => {
  const html = renderToStaticMarkup(
    <CornerMarks>
      <Card>Plate</Card>
    </CornerMarks>,
  );
  assert.match(html, /^<div data-slot="corner-marks" class="fui-corner-marks"><section/);
  const marks = html.match(/<span aria-hidden="true" class="fui-corner-mark" data-corner="[a-z-]+"><\/span>/g) ?? [];
  assert.equal(marks.length, 4);
  for (const corner of ["top-start", "top-end", "bottom-start", "bottom-end"]) assert.ok(html.includes(`data-corner="${corner}"`));
  assert.doesNotMatch(html, /tabindex/);
});

test("grid guides are hidden from assistive technology and draw one column per guide", () => {
  const html = renderToStaticMarkup(<GridGuides columns={6} />);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /--fui-guide-columns:6/);
  assert.equal((html.match(/<span><\/span>/g) ?? []).length, 6);
});

test("a ruler meter keeps the meter role and inks its ticks up to the value", () => {
  const html = renderToStaticMarkup(<Meter variant="ruler" label="Quota" value={25} ticks={20} />);
  assert.match(html, /role="meter"/);
  assert.match(html, /aria-valuenow="25"/);
  assert.match(html, /data-variant="ruler"/);
  assert.equal((html.match(/fui-meter-tick-on/g) ?? []).length, 6);
  assert.equal((html.match(/class="fui-meter-tick"/g) ?? []).length, 15);
  assert.equal((html.match(/fui-meter-mark/g) ?? []).length, 1);
  assert.doesNotMatch(html, /fui-meter-indicator/);
  const empty = renderToStaticMarkup(<Meter variant="ruler" label="Quota" value={0} ticks={20} />);
  assert.equal((empty.match(/fui-meter-tick-on/g) ?? []).length, 0);
});

test("a stat can carry a ruler with its own accessible name, and drops it while loading", () => {
  const html = renderToStaticMarkup(<Stat label="Unread" value="6,102" meter={{ value: 21, label: "21% unread" }} />);
  assert.match(html, /aria-label="21% unread"/);
  assert.match(html, /fui-stat-meter/);
  const loading = renderToStaticMarkup(<Stat label="Unread" value="6,102" loading meter={{ value: 21, label: "21% unread" }} />);
  assert.doesNotMatch(loading, /fui-stat-meter/);
});

test("the card caption is a slot in the label voice", () => {
  const html = renderToStaticMarkup(<CardCaption>Fig. 1</CardCaption>);
  assert.equal(html, '<div data-slot="card-caption" class="fui-card-caption">Fig. 1</div>');
  assert.equal(declared(styles, ".fui-card-caption")["font-family"], "var(--fui-font-label)");
});

test("plates have sharp 4 px architectural corners and stay borderless and unshadowed at rest", () => {
  const plates = [".fui-card", ".fui-stat", ".fui-stat-group", ".fui-table-scroll", ".fui-code-panel"];
  for (const selector of plates) {
    const plate = declared(styles, selector);
    assert.equal(plate["border-radius"], "var(--fui-radius-plate)", selector);
    assert.equal(plate.border, "0", selector);
    assert.equal(plate["box-shadow"], undefined, selector);
  }
  const shadowed = styleRules(styles).filter(({ declarations }) => declarations.some(([property]) => property === "box-shadow")).flatMap(({ selectors }) => selectors);
  assert.deepEqual(plates.filter((plate) => shadowed.includes(plate)), [], "the elevation the material once gave the plates is back, in some context");
  assert.equal(themes[0]["--fui-radius-plate"], "0.25rem");
  assert.equal(themes[0]["--fui-font-label"], "var(--fui-font-mono)");
});

test("a stat group is one plate: the figures are divided by soft lines short of its edges, never by boxes", () => {
  const cell = declared(styles, ".fui-stat-group > .fui-stat");
  assert.equal(cell.border, "0");
  assert.equal(cell.background, "transparent");
  const line = declared(styles, ".fui-stat-group > .fui-stat::before");
  assert.equal(line["inset-block"], "var(--fui-space-4)");
  assert.equal(line["inset-inline-start"], "-1px");
  assert.equal(line.width, "1px");
  for (const side of ["before", "after"]) assert.equal(declared(styles, `.fui-stat-group > .fui-stat::${side}`).background, "var(--fui-separator)", side);
});

test("labels, table heads and axis text use the label voice", () => {
  for (const selector of [".fui-stat-label", ".fui-description-term", ".fui-eyebrow"]) assert.equal(declared(styles, selector)["font-family"], "var(--fui-font-label)", selector);
  const chart = readFileSync(new URL("../../packages/ui/src/chart.tsx", import.meta.url), "utf8");
  assert.equal((chart.match(/fontFamily: "var\(--fui-font-label\)"/g) ?? []).length, 2);
});

test("corner marks and the ruler keep a form in forced colors, and the guides step aside", () => {
  const forced = (selector: string) => declared(styles, selector, "(forced-colors: active)");
  assert.equal(forced(".fui-corner-mark::before").background, "CanvasText");
  assert.equal(forced(".fui-corner-mark::after").background, "CanvasText");
  assert.equal(forced(".fui-meter-tick-on").fill, "CanvasText");
  assert.equal(forced(".fui-grid-guides").display, "none");
});

test("chart series default to solid hues and use patterns only on request, preserving explicit colours", async () => {
  const { SeriesChart } = await import("../../packages/ui/src");
  const data = [{ day: "Mon", a: 1, b: 2, c: 3 }];
  const series = [{ key: "a" }, { key: "b" }, { key: "c", color: "var(--chart-4)" }];
  const html = renderToStaticMarkup(<SeriesChart data={data} xKey="day" series={series} caption="Test" texture="dither" />);
  assert.match(html, /<svg aria-hidden="true" focusable="false" class="fui-chart-swatch"[^>]*><rect width="10" height="10" fill="url\(#fui-dither-[\w-]+-a\)"/);
  assert.match(html, /fill="url\(#fui-dither-[\w-]+-b\)"/);
  assert.match(html, /<span aria-hidden="true" class="fui-chart-swatch" style="background:var\(--chart-4\)"/);
  const solid = renderToStaticMarkup(<SeriesChart data={data} xKey="day" series={series} caption="Test" />);
  assert.doesNotMatch(solid, /fui-dither-/);
  assert.match(solid, /background:var\(--chart-1\)/);
});

test("data-theme=system carries exactly the dark tokens under prefers-color-scheme: dark (L6)", () => {
  const [dark, system] = [".dark", '[data-theme="system"]'].map((theme) => styleRules(tokens).find(({ selectors }) => selectors.includes(theme))!);
  assert.deepEqual(dark.selectors, [".dark", '[data-theme="dark"]']);
  assert.deepEqual(system.at, ["@media (prefers-color-scheme: dark)"]);
  assert.ok(dark.declarations.length > 60);
  assert.deepEqual(system.declarations, dark.declarations);
});

// Who writes a gradient out, and the tokens its rule reads. Not the masks: an opaque fill whose colour does not matter.
const gradients = styleRules(styles).flatMap(({ selectors, declarations }) => {
  const paint = declarations.filter(([property]) => !property.startsWith("mask")).map(([, value]) => value).join("; ");
  return paint.includes("gradient(") ? selectors.map((selector) => ({ selector, inks: paint.match(/--[\w-]+/g) ?? [] })) : [];
});
// The working light, light in words, and the light Progress carries while its total is not known.
const lights = [".fui-working-light::before", ".fui-working-light-bloom::before", '.fui-shimmer-text[data-tone="light"]', ".fui-progress-indicator[data-indeterminate]", ".fui-progress-indicator[data-indeterminate]:dir(rtl)", ".fui-progress-ring-light"];
// Not a gradient of light at all: the dashes of a quiz segment that was answered wrong or skipped, one solid ink with gaps, so a
// wrong answer reads without colour.
const dashes = ['.fui-progress-part[data-state="incorrect"]::before', '.fui-progress-part[data-state="skipped"]::before'];
// Nor are a native select's chevron, words that shimmer in ink, the bones of a skeleton and a night sky.
const bone = '[data-fui-loading] > .fui-loading-content :is(input:not([type="checkbox"], [type="radio"], [type="range"], [type="hidden"]), textarea, select):not(:where([data-skeleton="keep"], [data-skeleton="keep"] *))';
const drawings = [".fui-input.fui-native-select", ".fui-shimmer-text", ".fui-skeleton", bone, ".fui-starfield-near", ".fui-starfield-far"];

test("material: gradients exist only as the sheen tokens, and every theme defines the recipes", () => {
  // Said of the whole sheet: only a light, a dash or a drawing writes a gradient out, and each of them does, so a key, a field or a
  // switch reads a token.
  assert.deepEqual([...new Set(gradients.map(({ selector }) => selector))].sort(), [...lights, ...dashes, ...drawings].sort());
  for (const token of ["--fui-shadow-well", "--fui-bevel", "--fui-sheen", "--fui-sheen-soft", "--fui-pressed"]) for (const theme of themes) assert.ok(theme[token], token);
  assert.ok(themes[0]["--fui-focus-halo"]);
});

test("the working light is the only light: painted from the three light tokens, in its own rules, still under reduced motion", () => {
  for (const { selector, inks } of gradients.filter((gradient) => !drawings.includes(gradient.selector))) {
    const dashed = dashes.includes(selector);
    assert.ok(dashed || lights.includes(selector), selector);
    const allowed = dashed ? /^--(destructive|muted-foreground)$/ : /^--(fui-light-[123]|fui-progress-light-[123]|fui-light-angle|fui-shimmer-spread|muted-foreground)$/;
    for (const ink of inks) assert.match(ink, allowed, `${selector}: ${ink}`);
  }
  for (const n of [1, 2, 3]) {
    for (const theme of themes) assert.match(theme[`--fui-light-${n}`], /^oklch\(/);
    assert.equal(tokens.match(new RegExp(`--fui-light-${n}:`, "g"))?.length, themes.length);
    assert.equal(declared(styles, ".fui-progress")[`--fui-progress-light-${n}`], `var(--fui-light-${n})`);
  }
  // Progress's light is the working light unless a tone that says an outcome paints it in its own colour.
  const lit = styleRules(styles).filter(({ declarations }) => declarations.some(([property]) => property === "--fui-progress-light-1"));
  assert.deepEqual(lit.flatMap(({ selectors }) => selectors), [".fui-progress", '.fui-progress:is([data-tone="success"], [data-tone="warning"], [data-tone="danger"])']);
  for (const band of [".fui-working-light::before", ".fui-working-light-bloom::before"]) {
    assert.match(declared(styles, band, "(prefers-reduced-motion: no-preference)").animation, /^fui-light-turn /, band);
    assert.equal(declared(styles, band).animation, undefined, band);
  }
  assert.equal(declared(styles, ".fui-working-light", "(forced-colors: active)").display, "none");
});

test("an off switch keeps a light thumb on its dark track in the dark themes, and stays white on light", () => {
  assert.equal(declared(styles, ".fui-switch-thumb").background, "var(--fui-switch-thumb)");
  const dark = "color-mix(in oklab, var(--foreground) 66%, var(--muted))";
  assert.deepEqual(themes.map((theme) => theme["--fui-switch-thumb"]), ["var(--card)", dark, dark]);
});
