import { test } from "node:test";
import assert from "node:assert/strict";
import { declared, styleRules, uiStyles } from "./read-styles";

// The pieces of @fabrials/ui whose rules were physical before 0.12. The browser spec (tests/visual/right-to-left.spec.ts)
// reads the result in a right-to-left page; this holds the declarations, so a physical one does not come back.
const styles = uiStyles();
const physical = /(^|[\s;{])(left|right|margin-left|margin-right|padding-left|padding-right)\s*:|text-align:\s*(left|right)/;

test("timeline, suggestion card, files, the skip link and the bars use logical properties", () => {
  const logical: Array<[string, Record<string, string>]> = [
    [".fui-timeline-item:not(:first-child)::before", { "inset-inline-start": "calc(var(--fui-space-2) + 0.5rem - 0.5px)", "border-inline-start": "1px solid var(--border)" }],
    [".fui-timeline-item:not(:last-child)::after", { "inset-inline-start": "calc(var(--fui-space-2) + 0.5rem - 0.5px)", "border-inline-start": "1px solid var(--border)" }],
    [".fui-timeline-actions", { "margin-inline-start": "auto" }],
    [".fui-suggestion-card", { "text-align": "start" }],
    [".fui-files-row", { "text-align": "start" }],
    [".fui-files-row", { "padding-inline-start": "calc(var(--fui-space-2) + var(--fui-files-depth, 0) * 1.125rem)" }],
    [".fui-files-note", { "margin-inline-start": "auto" }],
    [".fui-skip-link", { "inset-inline-start": "var(--fui-space-2)" }],
    [".fui-bulk-actions", { padding: "var(--fui-space-2)", "padding-inline-start": "var(--fui-space-4)" }],
    [".fui-side-panel-header", { padding: "var(--fui-space-2)", "padding-inline-start": "var(--fui-space-4)" }],
    [".fui-viewer-bar", { padding: "var(--fui-space-1) var(--fui-space-2)", "padding-inline-start": "var(--fui-space-4)" }],
    ['.fui-carousel-previous[data-orientation="horizontal"]', { "grid-column": "1", "margin-inline-end": "var(--fui-space-2)" }],
    ['.fui-carousel-next[data-orientation="horizontal"]', { "grid-column": "3", "margin-inline-start": "var(--fui-space-2)" }],
  ];
  for (const [selector, wanted] of logical) {
    const own = styleRules(styles).filter(({ at, selectors }) => !at.length && selectors.includes(selector)).flatMap((rule) => rule.declarations);
    // Said once and in this order: a padding after its inline start would take it back.
    assert.deepEqual(own.filter(([property]) => property in wanted), Object.entries(wanted), selector);
    const body = own.map(([property, value]) => `${property}: ${value};`).join("\n");
    assert.doesNotMatch(body, physical, selector);
    // No four-value padding or margin, whose second and fourth values are the physical right and left.
    assert.doesNotMatch(body, /(padding|margin): [^\s;]+ [^\s;]+ [^\s;]+ [^\s;]+;/, selector);
  }
});

test("what logical properties cannot say is placed again under :dir(rtl)", () => {
  for (const icon of [".fui-pagination-step svg", '.fui-files-row:not([aria-expanded="true"]) .fui-files-chevron', '.fui-carousel-control[data-orientation="horizontal"] svg'])
    assert.equal(declared(styles, `${icon}:dir(rtl)`).transform, "scaleX(-1)", icon);
  assert.equal(declared(styles, ".fui-switch[data-checked] .fui-switch-thumb:dir(rtl)").transform, "translateX(-1rem)");
  const pressed = ".fui-switch[data-checked]:active:not([data-disabled]) .fui-switch-thumb:dir(rtl)";
  assert.equal(declared(styles, pressed, "(prefers-reduced-motion: no-preference)").transform, "translateX(-0.75rem)");
  // The loading bar of a field: the same selectors as the left-to-right rule, so it wins by :dir alone.
  const bar = (field: string, side = "") =>
    declared(styles, `[data-fui-loading] > .fui-loading-content ${field}:not(:where([data-skeleton="keep"], [data-skeleton="keep"] *))${side}`)["background-position"];
  const field = ':is(input:not([type="checkbox"], [type="radio"], [type="range"], [type="hidden"]), textarea, select)';
  assert.equal(bar(field), "left center !important");
  assert.equal(bar(field, ":dir(rtl)"), "right center !important");
  assert.equal(bar("textarea"), "left calc((1lh - 0.8em) / 2) !important");
  assert.equal(bar("textarea", ":dir(rtl)"), "right calc((1lh - 0.8em) / 2) !important");
});

test("a command is left to right in any page, so its physical padding and copy key are right", () => {
  assert.equal(declared(styles, ".fui-snippet-code").direction, "ltr");
  assert.equal(declared(styles, ":is(.fui-code-panel[data-bare], .fui-snippet) > .fui-copy-key > .fui-button").right, "var(--fui-space-1)");
});
