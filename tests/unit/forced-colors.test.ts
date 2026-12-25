import { test } from "node:test";
import assert from "node:assert/strict";
import { declared, standsIn, styleRules, uiStyles } from "./read-styles";

// What forced colors do to the parts that draw themselves with a fill, a hairline or a shadow. These tests read the sheet;
// tests/visual/forced-colors.spec.ts renders it in Chromium.
const styles = uiStyles();
const active = "(forced-colors: active)";
const forced = (selector: string) => declared(styles, selector, active);

const selectors = [
  // 1. marks that keep their colour
  ".fui-badge-dot",
  ".fui-chart-frame .recharts-surface text",
  ".fui-chart-swatch",
  ".fui-status-dot",
  ".fui-timeline-dot",
  // 2. fills
  ".fui-activity-cell",
  '.fui-activity-cell[data-level="1"]',
  '.fui-activity-cell[data-level="2"]',
  '.fui-activity-cell[data-level="3"]',
  '.fui-activity-cell[data-level="4"]',
  '.fui-activity-cell[data-level]:not([data-level="0"])',
  ".fui-checkbox[data-checked]",
  ".fui-checkbox[data-indeterminate]",
  ".fui-checkbox[data-disabled]",
  '.fui-checkbox[aria-invalid="true"]',
  ".fui-meter-indicator",
  ".fui-meter-track",
  ".fui-menu-item[data-highlighted]",
  ".fui-menu-item[data-selected] > .fui-checkbox",
  ".fui-progress-indicator",
  ".fui-progress-ring-fill",
  ".fui-progress-ring-track",
  ".fui-progress-segment",
  ".fui-progress-segment::before",
  ".fui-progress-track:not([data-steps]):not(.fui-progress-ring)",
  ".fui-radio-indicator",
  ".fui-scrollbar-thumb",
  ".fui-radio[data-checked]",
  ".fui-radio[data-disabled]",
  ".fui-radio[data-disabled] .fui-radio-indicator",
  '.fui-radio[aria-invalid="true"]',
  '.fui-radio-group[aria-invalid="true"] .fui-radio',
  ".fui-switch-thumb",
  ".fui-switch[data-checked]",
  ".fui-switch[data-checked] .fui-switch-thumb",
  ".fui-switch[data-disabled]",
  ".fui-switch[data-disabled] .fui-switch-thumb",
  '.fui-switch[aria-invalid="true"]',
  ".fui-tabs-list .fui-tabs-indicator.fui-tabs-indicator",
  '.fui-tabs-list:not([data-variant="segmented"]):not(:has(.fui-tabs-indicator)) .fui-tab[data-active]',
  '.fui-tabs-list:not([data-variant="segmented"]):not(:has(.fui-tabs-indicator)) .fui-tab[data-active]::after',
  ".fui-input-group:has(:where(.fui-input-group-control):disabled)",
  '.fui-input-group:has([aria-invalid="true"])',
  // 3. hairlines and pressed
  ".fui-avatar",
  ".fui-badge",
  'a.fui-badge[aria-current]:not([aria-current="false"])',
  'a.fui-badge[aria-current]:not([aria-current="false"])::after',
  'button.fui-badge[aria-pressed="true"]',
  'button.fui-badge[aria-pressed="true"]::after',
  '.fui-tabs-list[data-variant="segmented"]',
  '.fui-tabs-list[data-variant="segmented"] .fui-tab[data-active]',
  '.fui-tabs-list[data-variant="segmented"] .fui-tab[data-active]::after',
  ".fui-timeline-marker",
  ".fui-toggle-group",
  ".fui-toggle-group[data-disabled]",
  ".fui-toggle-group[data-invalid]",
  ".fui-toggle[data-pressed]::after",
  ".fui-toggle[data-disabled]",
  ".fui-toggle[data-disabled][data-pressed]::after",
  // 4. focus
  ".fui-command-input-wrapper:focus-within",
  ".fui-input-group:has(.fui-input-group-control:focus-visible)",
  // the same parts elsewhere: the sliding plate is gone, work of unknown length is a dashed line
  ".fui-toggle-group[data-indicator]::before",
  ".fui-progress-indicator[data-indeterminate]",
  ".fui-progress-ring[data-indeterminate] .fui-progress-ring-track",
];

/** The last value the sheet sets, in any context, for an element that matches these selectors; they weigh the same, so it is what the element gets. */
const last = (property: string, ...matched: string[]) =>
  styleRules(styles)
    .filter((rule) => rule.selectors.some((selector) => matched.includes(selector)))
    .flatMap((rule) => rule.declarations)
    .filter(([name]) => name === property)
    .at(-1)?.[1];

test("the parts of the four groups have exactly these selectors in forced colors", () => {
  const classes = (selector: string) => selector.match(/\.fui-[\w-]+/g) ?? [];
  const parts = new Set(selectors.flatMap(classes));
  // A rule of theirs in another query for forced colors, a narrower one, comes with that query in front.
  const found = styleRules(styles)
    .filter(({ at }) => String(at).includes(active))
    .flatMap((rule) => rule.selectors.map((selector) => (standsIn(rule, [active]) ? selector : `${rule.at.join(" ")} ${selector}`)))
    .filter((selector) => classes(selector).some((name) => parts.has(name)));
  assert.deepEqual([...new Set(found)].sort(), [...selectors].sort());
});

test("group 1 marks keep their own colour and get a CanvasText edge", () => {
  const marks = selectors.filter((selector) => forced(selector)["forced-color-adjust"] === "none" && forced(selector).outline);
  assert.deepEqual(marks, [".fui-badge-dot", ".fui-chart-swatch", ".fui-status-dot", ".fui-timeline-dot"]);
  for (const mark of marks) {
    assert.equal(forced(mark).outline, "1px solid CanvasText", mark);
    assert.equal(forced(mark)["outline-offset"], "-1px", mark);
  }
  // Important, because recharts writes the axis text's own fill into its style attribute.
  assert.equal(forced(".fui-chart-frame .recharts-surface text").fill, "CanvasText !important");
});

test("every color these parts get is a system color, a mix of them, or the timeline dot's own tone", () => {
  const values = selectors.flatMap((selector) => Object.values(forced(selector))).join("; ");
  assert.deepEqual([...values.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]), ["--fui-timeline-color"]);
  assert.doesNotMatch(values, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(/);
  for (const mix of values.matchAll(/color-mix\(([^)]*)\)/g)) assert.match(mix[1]!, /in srgb, Highlight \d+%, Canvas/);
});

test("pressed and active are never a Highlight fill behind a label, and never an outline", () => {
  // Chromium paints a Canvas backplate behind text over any author background unless the element opts out of forcing: a label on a
  // Highlight fill reads HighlightText on white. And an outline is the focus ring's own shape.
  for (const selector of selectors.filter((name) => /\.fui-(toggle|tab)\b[^\s:]*$/.test(name))) {
    const own = Object.entries(forced(selector)).map((declaration) => declaration.join(": ")).join("; ");
    assert.doesNotMatch(own, /background: Highlight|HighlightText/, `${selector} must not fill its label's background`);
    if (/data-pressed|data-active/.test(selector)) assert.doesNotMatch(own, /outline/, `${selector} must not use an outline`);
  }
  // A bar of its own says it instead, on a toggle and on a segmented tab alike, placed inside the key.
  for (const key of [".fui-toggle", '.fui-tabs-list[data-variant="segmented"] .fui-tab[data-active]']) assert.equal(forced(key).position ?? declared(styles, key).position, "relative", key);
  for (const key of [".fui-toggle[data-pressed]", '.fui-tabs-list[data-variant="segmented"] .fui-tab[data-active]']) {
    const bar = forced(`${key}::after`);
    assert.equal(bar.background, "Highlight", key);
    assert.equal(bar["block-size"], "3px", key);
  }
});

test("HighlightText only where text or a glyph sits on a Highlight fill that is not a label", () => {
  const withText = selectors.filter((selector) => Object.values(forced(selector)).some((value) => value.includes("HighlightText")));
  assert.deepEqual(withText, [
    ".fui-checkbox[data-checked]",
    ".fui-checkbox[data-indeterminate]",
    ".fui-menu-item[data-selected] > .fui-checkbox",
    ".fui-switch[data-checked] .fui-switch-thumb",
  ]);
});

test("the tabs' bar outranks the vertical list's own rule, which has three classes", () => {
  // The vertical list's rule paints --brand-ink; a lone `.fui-tabs-indicator` would lose to it and the bar would be forced to Canvas.
  const vertical = '.fui-tabs-list[data-orientation="vertical"] .fui-tabs-indicator';
  assert.equal(declared(styles, vertical).background, "var(--brand-ink)");
  assert.equal(last("background", vertical, ".fui-tabs-list .fui-tabs-indicator.fui-tabs-indicator"), "Highlight");
});

test("what forced colors set comes after every component rule it overrides", () => {
  for (const selector of [".fui-meter-indicator", ".fui-switch-thumb", ".fui-activity-cell", ".fui-timeline-marker", ".fui-badge"]) assert.notDeepEqual(declared(styles, selector), {}, `${selector} has a rule to override`);
  // `forced` already says what an element ends up with; here the value is read where the query sets it, and nothing may come after it.
  const inQuery = styleRules(styles).filter((rule) => standsIn(rule, [active]));
  for (const selector of selectors) {
    const set = Object.fromEntries(inQuery.filter((rule) => rule.selectors.includes(selector)).flatMap((rule) => rule.declarations));
    assert.notDeepEqual(set, {}, selector);
    for (const [property, value] of Object.entries(set)) assert.equal(last(property, selector), value, `${selector} { ${property} }`);
  }
});
