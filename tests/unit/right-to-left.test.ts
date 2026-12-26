import { test } from "node:test";
import assert from "node:assert/strict";
import { declared, uiStyles } from "./read-styles";

// What is placed by hand in a right-to-left page. tests/visual/right-to-left.spec.ts reads the result in a browser.
const styles = uiStyles();

test("what logical properties cannot say is placed again under :dir(rtl)", () => {
  for (const icon of [".fui-pagination-step svg", '.fui-carousel-control[data-orientation="horizontal"] svg'])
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
  assert.equal(declared(styles, ".fui-snippet > .fui-copy-key > .fui-button").right, "var(--fui-space-1)");
});
