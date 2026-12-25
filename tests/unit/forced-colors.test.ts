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
  ".fui-chart-frame .recharts-surface text",
  ".fui-chart-swatch",
  // 2. fills
  ".fui-status-dot",
  ".fui-status-dot[data-hollow]",
  ".fui-activity-cell",
  ".fui-activity-cell[data-tone]",
  '.fui-activity-cell[data-level="0"]',
  '.fui-activity-cell:is([data-tone="neutral"], [data-tone="success"]):not([data-level="0"])',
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
  ".fui-spinner::after",
  ".fui-spinner::before",
  ".fui-radio[data-checked]",
  ".fui-radio[data-disabled]",
  ".fui-radio[data-disabled] .fui-radio-indicator",
  '.fui-radio[aria-invalid="true"]',
  '.fui-radio-group[aria-invalid="true"] .fui-radio',
  ".fui-switch-thumb",
  ".fui-switch[data-checked]",
  ".fui-switch[data-checked] .fui-switch-thumb",
  ".fui-tabs-indicator",
  ".fui-tab[data-active]::after",
  '.fui-tabs-list[data-orientation="vertical"] > .fui-tab[data-active]::after',
  ".fui-switch[data-disabled]",
  ".fui-switch[data-disabled] .fui-switch-thumb",
  '.fui-switch[aria-invalid="true"]',
  ".fui-input-group:has(:where(.fui-input-group-control):disabled)",
  '.fui-input-group:has([aria-invalid="true"])',
  // 3. hairlines and pressed
  '.fui-button[aria-pressed="true"]::after',
  '.fui-button[aria-pressed="true"]:is(:disabled, [data-disabled]):not([data-loading])::after',
  ".fui-button[data-disabled]:not([data-loading])",
  ".fui-avatar",
  ".fui-badge:not([data-bare])",
  'a.fui-badge[aria-current]:not([aria-current="false"])',
  'a.fui-badge[aria-current]:not([aria-current="false"])::after',
  'button.fui-badge[aria-pressed="true"]',
  'button.fui-badge[aria-pressed="true"]::after',
  ".fui-tabs-list-segmented",
  ".fui-tabs-list-segmented > .fui-tab[data-active]::after",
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
  ".fui-progress-indicator[data-indeterminate]::before",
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
  assert.deepEqual(marks, [".fui-chart-swatch"]);
  for (const mark of marks) {
    assert.equal(forced(mark).outline, "1px solid CanvasText", mark);
    assert.equal(forced(mark)["outline-offset"], "-1px", mark);
  }
  // The mark of a state is a shape and not a colour: filled, or its outline.
  assert.deepEqual(forced(".fui-status-dot"), { background: "CanvasText" });
  assert.equal(forced(".fui-status-dot[data-hollow]").outline, "1px solid CanvasText");
  // Important, because recharts writes the axis text's own fill into its style attribute.
  assert.equal(forced(".fui-chart-frame .recharts-surface text").fill, "CanvasText !important");
});

test("every color these parts get is a system color or a mix of them", () => {
  const values = selectors.flatMap((selector) => Object.entries(forced(selector)).flatMap(([property, value]) => (property === "stroke-width" ? [] : [value]))).join("; ");
  assert.doesNotMatch(values, /\bvar\(|#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(/);
  for (const mix of values.matchAll(/color-mix\(([^)]*)\)/g)) assert.match(mix[1]!, /in srgb, (Highlight|CanvasText) \d+%, Canvas/);
});

test("pressed and active are never a Highlight fill behind a label, and never an outline", () => {
  // Chromium paints a Canvas backplate behind text over any author background unless the element opts out of forcing: a label on a
  // Highlight fill reads HighlightText on white. And an outline is the focus ring's own shape.
  for (const selector of selectors.filter((name) => /\.fui-(toggle|tab)\b[^\s:]*$/.test(name))) {
    const own = Object.entries(forced(selector)).map((declaration) => declaration.join(": ")).join("; ");
    assert.doesNotMatch(own, /background: Highlight|HighlightText/, `${selector} must not fill its label's background`);
    if (/data-pressed|data-active/.test(selector)) assert.doesNotMatch(own, /outline/, `${selector} must not use an outline`);
  }
  // A bar of its own says it instead, on a button, a toggle and a segmented tab alike, placed inside the key.
  for (const key of [".fui-button", ".fui-toggle", ".fui-tab"]) assert.equal(declared(styles, key).position, "relative", key);
  for (const key of ['.fui-button[aria-pressed="true"]', ".fui-toggle[data-pressed]", ".fui-tabs-list-segmented > .fui-tab[data-active]"]) assert.equal(forced(`${key}::after`)["block-size"], "3px", key);
  for (const key of ['.fui-button[aria-pressed="true"]', ".fui-toggle[data-pressed]", ".fui-tab[data-active]"]) assert.equal(forced(`${key}::after`).background, "Highlight", key);
});

test("what is wrong has a broken edge, on the trigger of a date picker as on every field", () => {
  for (const wrong of ['.fui-input[aria-invalid="true"]', ".fui-date-picker[data-invalid] .fui-date-picker-trigger"]) assert.equal(forced(wrong)["border-style"], "dashed", wrong);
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

test("the current tab of a column is a bar at the start of its row, as in the sidebar", () => {
  const bar = forced('.fui-tabs-list[data-orientation="vertical"] > .fui-tab[data-active]::after');
  assert.deepEqual([bar.content, bar["inset-inline"], bar["inline-size"], bar["block-size"]], ['""', "0 auto", "2px", "auto"]);
});

test("what forced colors set comes after every component rule it overrides", () => {
  for (const selector of [".fui-meter-indicator", ".fui-switch-thumb", ".fui-activity-cell", ".fui-badge"]) assert.notDeepEqual(declared(styles, selector), {}, `${selector} has a rule to override`);
  // `forced` already says what an element ends up with; here the value is read where the query sets it, and nothing may come after it.
  const inQuery = styleRules(styles).filter((rule) => standsIn(rule, [active]));
  for (const selector of selectors) {
    const set = Object.fromEntries(inQuery.filter((rule) => rule.selectors.includes(selector)).flatMap((rule) => rule.declarations));
    assert.notDeepEqual(set, {}, selector);
    for (const [property, value] of Object.entries(set)) assert.equal(last(property, selector), value, `${selector} { ${property} }`);
  }
});
