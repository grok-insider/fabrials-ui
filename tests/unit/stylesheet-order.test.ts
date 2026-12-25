import { test } from "node:test";
import assert from "node:assert/strict";
import { aiStyles, styleRules, uiStyles } from "./read-styles";

// `declared()` knows a property by its name, so it does not see that a later `border` outside a query undoes the `border-color` inside
// it. That fault shows only on a phone, under a finger, in forced colors or with reduced motion, so no picture at rest has it.

/** A shorthand resets its longhands: `border` undoes `border-color`. */
const covers = (later: string, earlier: string) => later === earlier || earlier.startsWith(`${later}-`);

function undone(css: string) {
  const found = new Set<string>();
  const waiting = new Map<string, { at: string; property: string; value: string }[]>();
  for (const { selectors, at, declarations } of styleRules(css))
    for (const selector of selectors)
      for (const [property, value] of declarations) {
        const conditions = waiting.get(selector) ?? [];
        if (at.length) waiting.set(selector, [...conditions, { at: at.join(" "), property, value }]);
        else
          for (const before of conditions)
            if (covers(property, before.property) && !before.value.endsWith("!important") && before.value !== value)
              found.add(`${selector} { ${before.property}: ${before.value} } in ${before.at} is undone by a later { ${property}: ${value} }`);
      }
  return [...found];
}

test("what a selector gets under a condition stands after what it gets everywhere", () => {
  assert.deepEqual(undone("@media (max-width: 1px) { .a { border-color: red; } } .a { border: 0; }"), [
    ".a { border-color: red } in @media (max-width: 1px) is undone by a later { border: 0 }",
  ]);
  assert.deepEqual(undone(".a { border: 0; } @media (max-width: 1px) { .a { border-color: red; } }"), []);
  assert.deepEqual({ ui: undone(uiStyles()), ai: undone(aiStyles()) }, { ui: [], ai: [] });
});
