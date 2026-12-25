import { test } from "node:test";
import assert from "node:assert/strict";
import { compileTokens, minifyStyles, withExtensions } from "../../scripts/build.mjs";

// What ships is the sheet minified, and a product's screens must not notice: no target is set, so nothing is lowered,
// prefixed or reordered. These are the constructs the library depends on, each written the way a browser needs it.
const sheet = `@layer components {
  @property --fui-probe {
    syntax: "<percentage>";
    inherits: false;
    initial-value: 0%;
  }
  .fui-probe {
    --fui-probe-ink: oklch(0.62 0.14 255);
    inset-inline-start: 1px;
    color: color-mix(in oklab, var(--fui-probe-ink) 40%, transparent);
    animation: fui-probe 1s steps(4);
  }
  .fui-probe:has(> .fui-probe-part) {
    padding-inline-end: 2px;
  }
  @container (min-width: 20rem) {
    .fui-probe {
      margin-inline-start: 1rem;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .fui-probe:hover {
      transform: scale(1.01);
    }
  }
  @keyframes fui-probe {
    50% {
      padding-inline-start: 1px;
    }
  }
}
`;

const minified = minifyStyles(sheet, "probe.css");

test("the minified sheet keeps the constructs the library is written with", () => {
  for (const construct of [
    "@layer components",
    "@property --fui-probe",
    'syntax:"<percentage>"',
    "oklch(",
    "color-mix(",
    ":has(",
    "inset-inline-start:",
    "padding-inline-end:",
    "margin-inline-start:",
    // A width query written as a range: the form every browser of the documented baseline reads.
    "@container (width>=20rem)",
    "@media (prefers-reduced-motion:no-preference)",
    "@keyframes fui-probe",
    "--fui-probe-ink:",
  ])
    assert.ok(minified.includes(construct), `the minified sheet lost ${construct}`);
});

test("the minified sheet lowers nothing and prefixes nothing", () => {
  assert.doesNotMatch(minified, /-webkit-|-moz-/);
  assert.doesNotMatch(minified, /\brgba?\(/, "oklch was lowered to rgb");
  assert.doesNotMatch(minified, /\bmargin-left|\bpadding-left|\bleft:/, "a logical property became physical");
  assert.doesNotMatch(minified, /@supports/, "a fallback block was invented");
});

test("the minified sheet keeps the order of two rules that share a selector", () => {
  // A later rule that sets another property does not replace the earlier one: both survive, in place.
  const text = minifyStyles(
    ".fui-once{color:red}.fui-other{color:blue}.fui-once{background:gold}",
    "probe.css",
  );
  assert.equal(text, ".fui-once{color:red}.fui-other{color:#00f}.fui-once{background:gold}");
});

test("a licence notice written /*! keeps its place and ordinary comments go", () => {
  const text = minifyStyles("/* written for a reader */\n/*! Recipes adapted from Radix Themes (MIT) */\n.fui-x{color:red}", "probe.css");
  assert.ok(text.startsWith("/*! Recipes adapted from Radix Themes (MIT) */"));
  assert.doesNotMatch(text, /written for a reader/);
});

test("sizes: the minified sheet is smaller and still closes every block", () => {
  assert.ok(minified.length < sheet.length);
  let depth = 0;
  for (const character of minified.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (character === "{") depth += 1;
    if (character === "}") depth -= 1;
    assert.ok(depth >= 0);
  }
  assert.equal(depth, 0);
});

test("a colour written once ships as a pair of toggles, for a browser without light-dark() and a script that reads a token", () => {
  const source = `:root { color-scheme: light; --probe: light-dark(oklch(0.2 0 0), oklch(0.9 0 0)); }
.dark { color-scheme: dark; }
[data-theme="system"] { color-scheme: light dark; }`;
  const shipped = compileTokens(source, "tokens.css");
  const code = shipped.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(code, /light-dark\(/);
  // One declaration still, which both themes read; what each scheme sets is the pair, and an empty one is what turns a side off.
  assert.equal(code.match(/--probe:/g)?.length, 1);
  assert.match(code, /--probe: var\(--([\w-]+-light), oklch\(20% 0 0\)\) var\(--([\w-]+-dark), oklch\(90% 0 0\)\);/);
  assert.match(code, /:root \{[^}]*-light: initial;[^}]*-dark: ;/);
  assert.match(code, /\.dark \{[^}]*-light: ;[^}]*-dark: initial;/);
  assert.match(code, /@media \(prefers-color-scheme: dark\) \{\s*\[data-theme="system"\] \{[^}]*-light: ;[^}]*-dark: initial;/);
  // Nothing else is lowered: the colours stay in oklch.
  assert.match(shipped, /oklch\(/);
  // A host whose build runs Lightning CSS writes that tool's names beside its own `color-scheme`; ours must be others.
  assert.doesNotMatch(code, /--lightningcss-/);
});

test("a declaration names the file beside it with its extension, for a project on node16 or nodenext", () => {
  assert.equal(
    withExtensions('import type { A } from "./labels";\nexport * from "./button-variants";\nimport * as React from "react";\nexport declare const B: typeof import("./card").Card;'),
    'import type { A } from "./labels.js";\nexport * from "./button-variants.js";\nimport * as React from "react";\nexport declare const B: typeof import("./card.js").Card;',
  );
});
