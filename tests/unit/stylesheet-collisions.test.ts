import { test } from "node:test";
import assert from "node:assert/strict";
import { aiStyles, declared, selectorList, styleRules, uiStyles } from "./read-styles";

// @fabrials/ui and @fabrials/ai-ui are loaded on the same page, in the same layer, so a class both of them define on its own
// is styled by whichever sheet comes last. That is how ai-ui's chevron once shrank and faded the chevron of Disclosure.
const ui = uiStyles();
const ai = aiStyles();

// A class may be defined on its own in both sheets only with a reason.
const SHARED_ON_PURPOSE: Record<string, string> = {};

/** Every selector of a sheet, at any depth of @media, @layer or @supports; never a keyframe's steps. */
const selectorsOf = (css: string) => styleRules(css).flatMap((rule) => rule.selectors);

/** `:is(a, b) c` and `:where(a, b) c` written out as `a c` and `b c`, so each alternative is judged on its own. */
function alternatives(selector: string): string[] {
  const match = /:(?:is|where)\(/.exec(selector);
  if (!match) return [selector];
  let depth = 0;
  let end = -1;
  for (let at = match.index + match[0].length - 1; at < selector.length; at += 1) {
    if (selector[at] === "(") depth += 1;
    if (selector[at] === ")" && --depth === 0) {
      end = at;
      break;
    }
  }
  assert.notEqual(end, -1, `unbalanced selector ${selector}`);
  const inner = selector.slice(match.index + match[0].length, end);
  return selectorList(inner).flatMap((alternative) => alternatives(selector.slice(0, match.index) + alternative + selector.slice(end + 1)));
}

const classesIn = (selector: string) => [...new Set([...selector.replace(/\[[^\]]*\]/g, "").matchAll(/\.([A-Za-z][\w-]*)/g)].map((match) => match[1]!))];

/**
 * The class a selector styles on its own: one compound, no ancestor, no sibling and no second class. States, attributes and
 * pseudo-elements do not scope it (`.fui-x:hover`, `.fui-x[data-on]::after` are still `.fui-x`); what `:not()` and `:has()`
 * name is a condition, not what is styled.
 */
function bareClass(selector: string): string | null {
  const subject = selector
    .replace(/\[[^\]]*\]/g, "")
    .replace(/:(?:not|has)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, "")
    .trim();
  if (/[\s>+~]/.test(subject)) return null;
  const classes = classesIn(subject);
  return classes.length === 1 ? classes[0]! : null;
}

function bareClasses(css: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const selector of selectorsOf(css)) {
    for (const alternative of alternatives(selector)) {
      const name = bareClass(alternative);
      if (name) found.set(name, [...(found.get(name) ?? []), selector]);
    }
  }
  return found;
}

const mentioned = (css: string) => new Set(selectorsOf(css).flatMap((selector) => classesIn(selector)));

test("the reader of selectors tells a class on its own from one that is scoped", () => {
  assert.equal(bareClass(".fui-x"), "fui-x");
  assert.equal(bareClass(".fui-x:hover"), "fui-x");
  assert.equal(bareClass('button.fui-x[data-state="on"]::after'), "fui-x");
  assert.equal(bareClass(".fui-x:not(.fui-y)"), "fui-x");
  assert.equal(bareClass(".fui-x.fui-y"), null);
  assert.equal(bareClass(".fui-a .fui-x"), null);
  assert.equal(bareClass(".fui-a > .fui-x"), null);
  assert.equal(bareClass("[data-open] > .fui-x"), null);
  assert.deepEqual(alternatives(":is(.fui-a, .fui-b .fui-c):hover"), [".fui-a:hover", ".fui-b .fui-c:hover"]);
  assert.deepEqual(selectorList('.a, :is(.b, .c) > .d, [title="x, y"]'), [".a", ":is(.b, .c) > .d", '[title="x, y"]']);
  assert.deepEqual(
    styleRules("@layer x { .a, .b { color: red; } @media print { .c { top: 0; } } @keyframes k { from { top: 0; } to { top: 1px; } } }").map((rule) => rule.selectors),
    [[".a", ".b"], [".c"]],
  );
  // A sheet that defines the same class on its own as the other is caught.
  const clash = [...bareClasses(".fui-disclosure-chevron { width: 1rem; }").keys()].filter((name) => bareClasses(ui).has(name));
  assert.deepEqual(clash, ["fui-disclosure-chevron"]);
});

test("no class is defined on its own in both stylesheets", () => {
  const inUi = bareClasses(ui);
  const inAi = bareClasses(ai);
  assert.ok(inUi.size > 400 && inAi.size > 150, "both sheets were read");
  const both = [...inAi.keys()].filter((name) => inUi.has(name) && !Object.hasOwn(SHARED_ON_PURPOSE, name));
  assert.deepEqual(
    both.map((name) => `${name}: ${inAi.get(name)!.join(" | ")}`),
    [],
    "scope the ai-ui rule under one of its own classes, or rename the class",
  );
  for (const name of Object.keys(SHARED_ON_PURPOSE)) assert.ok(inUi.has(name) && inAi.has(name), `${name} is no longer shared: remove it from the list`);
});

test("an ai-ui rule that names a class of @fabrials/ui carries a class of its own", () => {
  // The classes both sheets mention (the code line, the syntax tokens, the button, the table scroller, the loading content, the
  // language icon, the old chevron) are @fabrials/ui's. ai-ui may style them only inside one of its own pieces.
  const uiNames = mentioned(ui);
  const own = (name: string) => /^(?:fui|fb)-/.test(name) && !uiNames.has(name);
  const shared = [...mentioned(ai)].filter((name) => uiNames.has(name));
  assert.ok(shared.includes("fui-code-line") && shared.includes("fui-button") && shared.includes("fui-token-keyword"), "the shared names were read");
  const loose = selectorsOf(ai).filter((selector) =>
    alternatives(selector).some((alternative) => {
      const names = classesIn(alternative);
      return names.some((name) => uiNames.has(name)) && !names.some(own);
    }),
  );
  assert.deepEqual([...new Set(loose)], []);
});

test("the chevron of a sources or an activity trigger has its own class, and the old one is styled only inside those triggers", () => {
  const chevronRules = selectorsOf(ai).filter((selector) => selector.includes("fui-disclosure-chevron"));
  assert.ok(chevronRules.length >= 3);
  for (const selector of chevronRules) assert.match(selector, /^:is\(\.fui-sources-trigger, \.fui-activity-trigger\)(?::hover|\[data-panel-open\])? > /, selector);
  for (const chevron of [".fui-activity-chevron", ":is(.fui-sources-trigger, .fui-activity-trigger) > .fui-disclosure-chevron"]) {
    assert.equal(declared(ai, chevron).width, "0.875rem", chevron);
    assert.equal(declared(ai, chevron).opacity, "0.6", chevron);
  }
  assert.equal(bareClasses(ui).has("fui-activity-chevron"), false);
  assert.equal(declared(ui, ".fui-disclosure-chevron")["inline-size"], "1rem");
  assert.equal(declared(ui, ".fui-disclosure-chevron")["block-size"], "1rem");
});
