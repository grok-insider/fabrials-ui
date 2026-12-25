import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ActivityDisclosure, Sources } from "../../packages/ai-ui/src/index";
import { aiStyles, declared, standsIn, styleRules } from "./read-styles";

const styles = aiStyles();
const active = "(forced-colors: active)";

// Every selector that gives one of the older chat pieces a form in forced colors.
const FORCED = [
  ".fui-activity-dot",
  ".fui-activity-icon[data-live] .fui-activity-dot::after",
  '.fui-attachment[data-status="error"]',
  '.fui-attachment[data-variant="grid"] .fui-attachment-remove:not(:focus-visible)',
  '.fui-chat-message[data-role="user"] > .fui-chat-message-body',
  ".fui-citation-chip",
  ".fui-citation-chip[data-active]::after",
  ".fui-composer:has(.fui-composer-input:focus-visible)",
  '.fui-composer-pill[data-state="on"]',
  '.fui-composer-pill[data-state="on"]::after',
  ".fui-search-step-rail::before",
  ".fui-search-step[data-live] .fui-search-step-badge",
  ".fui-source-card[data-active]",
  ".fui-source-card[data-active]::before",
  ".fui-source-number",
  ".fui-voice-dot",
  '.fui-voice-button[data-status="error"]',
  '.fui-voice-button[data-status="recording"]',
  '.fui-voice-button[data-status="recording"]::after',
];
const forced = (selector: string) => declared(styles, selector, active);

// A declaration that names a side of the screen. The only one left is the streaming caret, which a script places from
// getBoundingClientRect, in the screen's own coordinates, in either direction.
const PHYSICAL_ON_PURPOSE: Record<string, string> = {
  ".fui-stream-caret { left: 0 }": "placed by script from screen coordinates (chat-message.tsx, caretPlace)",
};

const PHYSICAL = [
  /^(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)(?:-(?:width|style|color))?$/,
  /^(?:left|right)$/,
  /^border-(?:top|bottom)-(?:left|right)-radius$/,
];
const SIDED_VALUE: Record<string, RegExp> = {
  "text-align": /^(?:left|right)$/,
  float: /^(?:left|right)$/,
  clear: /^(?:left|right)$/,
  "caption-side": /^(?:left|right)$/,
  resize: /^horizontal$/,
};
// Four-value shorthands name the right and the left side by position: they are physical when the two differ.
const FOUR_SIDED = /^(?:margin|padding|inset|border-width|border-style|border-color|scroll-margin|scroll-padding)$/;

function words(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of value) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (/\s/.test(char) && depth === 0) {
      if (current) parts.push(current);
      current = "";
    } else current += char;
  }
  if (current) parts.push(current);
  return parts;
}

function physicalDeclarations(css: string): string[] {
  const found: string[] = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const match of text.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const selector = match[1]!.replace(/\s+/g, " ").trim();
    if (selector.startsWith("@")) continue;
    for (const declaration of match[2]!.split(";")) {
      const colon = declaration.indexOf(":");
      if (colon < 0) continue;
      const property = declaration.slice(0, colon).trim();
      const value = declaration.slice(colon + 1).replace(/\s+/g, " ").trim();
      if (property.startsWith("--")) continue;
      const sides = FOUR_SIDED.test(property) ? words(value.replace(/\s*!important$/, "")) : [];
      const physical =
        PHYSICAL.some((pattern) => pattern.test(property)) ||
        SIDED_VALUE[property]?.test(value) ||
        (sides.length === 4 && sides[1] !== sides[3]) ||
        (property === "border-radius" && words(value.split("/")[0]!).length > 1);
      if (physical) found.push(`${selector} { ${property}: ${value} }`);
    }
  }
  return found;
}

test("the scan for physical declarations finds each kind", () => {
  const sample = `
    .a { padding-left: 1px; margin-right: 2px; border-left: 1px solid red; border-right-width: 2px; }
    .b { left: 0; right: 0; text-align: left; float: right; }
    .c { padding: 0 1px 0 2px; margin: 0 1px; inset: 0 2px 0 2px; border-radius: 4px 0 0 4px; border-top-left-radius: 2px; }
    .d { padding-inline-start: 1px; inset-inline-end: 0; text-align: start; border-radius: 4px; --fui-left: 0; }
    @keyframes k { from { left: 0; } }
  `;
  assert.deepEqual(physicalDeclarations(sample), [
    ".a { padding-left: 1px }",
    ".a { margin-right: 2px }",
    ".a { border-left: 1px solid red }",
    ".a { border-right-width: 2px }",
    ".b { left: 0 }",
    ".b { right: 0 }",
    ".b { text-align: left }",
    ".b { float: right }",
    ".c { padding: 0 1px 0 2px }",
    ".c { border-radius: 4px 0 0 4px }",
    ".c { border-top-left-radius: 2px }",
    "from { left: 0 }",
  ]);
});

test("no declaration of the ai-ui sheet names a side of the screen", () => {
  const found = physicalDeclarations(styles);
  assert.deepEqual(
    found.filter((declaration) => !Object.hasOwn(PHYSICAL_ON_PURPOSE, declaration)),
    [],
    "write the logical form (padding-inline-start, inset-inline-end, text-align: start)",
  );
  for (const declaration of Object.keys(PHYSICAL_ON_PURPOSE)) assert.ok(found.includes(declaration), `${declaration} is gone: remove it from the list`);
});

test("what follows the reading direction is written from the inline start", () => {
  const logical: Array<[string, Record<string, string>]> = [
    [".fui-markdown :is(ul, ol)", { "padding-inline-start": "1.375rem" }],
    [".fui-markdown blockquote", { "padding-inline": "var(--fui-space-4) 0", "border-inline-start": "2px solid var(--border)" }],
    ['.fui-markdown :is(th, [data-streamdown="table-header-cell"])', { "text-align": "start" }],
    [".fui-activity-trigger", { "margin-inline-start": "calc(-1 * var(--fui-space-2))", "text-align": "start" }],
    [".fui-activity-body", { "margin-inline": "var(--fui-space-2) 0", "padding-inline-start": "var(--fui-space-3)", "border-inline-start": "1px solid var(--border)" }],
    ['.fui-chat-message:not([data-role="user"]) > .fui-message-actions', { "margin-inline-start": "calc(-1 * var(--fui-space-2))" }],
    ['.fui-attachment[data-variant="grid"] .fui-attachment-remove', { "inset-inline-end": "var(--fui-space-1-5)" }],
    [".fui-voice-dot", { "inset-inline-end": "-0.25rem" }],
    [".fui-sources-preview-item + .fui-sources-preview-item", { "margin-inline-start": "-0.25rem" }],
  ];
  for (const [selector, wanted] of logical)
    for (const [property, value] of Object.entries(wanted)) assert.equal(declared(styles, selector)[property], value, `${selector} { ${property} }`);
});

test("code and mathematics stay left to right; marks and arrows that draw a direction turn with the page", () => {
  const inline = declared(styles, '.fui-markdown :is([data-streamdown="inline-code"], :not(pre) > code)');
  assert.deepEqual([inline.direction, inline["unicode-bidi"]], ["ltr", "isolate"]);
  assert.equal(declared(styles, ':is(.fui-code-block-body, .fui-markdown [data-streamdown="code-block-body"])').direction, "ltr");
  assert.deepEqual(declared(styles, ".fui-markdown :is(.katex, .katex-display)"), { direction: "ltr", "unicode-bidi": "isolate" });
  const turned = (selector: string) => declared(styles, selector);
  assert.deepEqual(turned('.fui-agent-mark:is([data-variant="scan"], [data-variant="lines"], [data-variant="type"]):dir(rtl)'), { scale: "-1 1" });
  assert.deepEqual(turned(".fui-search-step-open:dir(rtl) > svg"), { scale: "-1 1" });
  assert.equal(turned(".fui-generation-page > span:dir(rtl)").background, "repeating-linear-gradient(270deg, currentColor 0 4px, transparent 4px 6px)");
  // An address reads left to right, its host before its path.
  assert.deepEqual(turned(":is(.fui-source-card .fui-source-meta, .fui-search-result-host, .fui-search-result-path):dir(rtl)"), { direction: "ltr", "text-align": "end" });
  assert.deepEqual(turned(".fui-search-result-host:dir(rtl)"), { order: "1" });
});

test("the older chat pieces have a form in forced colors", () => {
  const classes = (selector: string) => selector.match(/\.fui-[\w-]+/g) ?? [];
  const pieces = new Set(FORCED.flatMap(classes));
  // A rule of theirs in another query for forced colors, a narrower one, comes with that query in front.
  const found = styleRules(styles)
    .filter(({ at }) => String(at).includes(active))
    .flatMap((rule) => rule.selectors.map((selector) => (standsIn(rule, [active]) ? selector : `${rule.at.join(" ")} ${selector}`)))
    .filter((selector) => classes(selector).some((name) => pieces.has(name)));
  assert.deepEqual(found.sort(), [...FORCED].sort());
  // An edge where there was a fill.
  assert.deepEqual(forced(".fui-citation-chip"), { outline: "1px solid LinkText", "outline-offset": "-1px" });
  assert.deepEqual(forced('.fui-chat-message[data-role="user"] > .fui-chat-message-body'), { outline: "1px solid CanvasText", "outline-offset": "-1px" });
  // Pressed, recording and active: a Highlight bar on a pseudo-element.
  for (const selector of ['.fui-composer-pill[data-state="on"]::after', '.fui-voice-button[data-status="recording"]::after', ".fui-citation-chip[data-active]::after", ".fui-source-card[data-active]::before"]) {
    const bar = forced(selector);
    assert.deepEqual([bar.content, bar.position, bar.background], ['""', "absolute", "Highlight"], selector);
  }
  assert.deepEqual(forced('.fui-composer-pill[data-state="on"]'), { position: "relative", "border-color": "Highlight" });
  for (const dot of [".fui-voice-dot", ".fui-activity-dot", ".fui-activity-icon[data-live] .fui-activity-dot::after"]) assert.equal(forced(dot).background, "Highlight", dot);
  for (const failed of ['.fui-voice-button[data-status="error"]', '.fui-attachment[data-status="error"]']) assert.equal(forced(failed)["border-style"], "dashed", failed);
  assert.equal(forced(".fui-search-step[data-live] .fui-search-step-badge")["border-color"], "Highlight");
  // The composer's focus was a border colour and a shadow.
  assert.equal(forced(".fui-composer:has(.fui-composer-input:focus-visible)").outline, "2px solid Highlight");
});

test("the key that records has the edge of a pressed pill in forced colors, over the tint it wears elsewhere", () => {
  assert.deepEqual(forced('.fui-voice-button[data-status="recording"]'), { position: "relative", "border-color": "Highlight" });
});

test("in forced colors a pressed or active piece is never a Highlight fill behind its label nor an outline, and every colour is a system colour", () => {
  const rules = styleRules(styles).filter(({ at, selectors }) => String(at).includes(active) && selectors.some((selector) => FORCED.includes(selector)));
  assert.ok(rules.length > 0);
  for (const { selectors, declarations } of rules) {
    const own = declarations.map((declaration) => declaration.join(": ")).join("; ");
    assert.doesNotMatch(own, /var\(--|#[0-9a-fA-F]{3,8}\b|\brgba?\(|\boklch\(|color-mix\(/, String(selectors));
    for (const selector of selectors) {
      if (!/data-state="on"|data-status="recording"|\[data-active\]/.test(selector) || /::(?:before|after)$/.test(selector)) continue;
      assert.doesNotMatch(own, /background: Highlight|HighlightText|outline/, selector);
    }
  }
});

test("on paper a conversation has no actions and no bubble, a message keeps to one page and code wraps", () => {
  const paper = (selector: string) => declared(styles, selector, "@media print");
  for (const keys of [".fui-message-actions", ':is(.fui-code-block-actions, .fui-markdown [data-streamdown="code-block-actions"])']) assert.deepEqual(paper(keys), { display: "none" }, keys);
  assert.equal(paper(".fui-chat-message")["break-inside"], "avoid");
  const words = paper('.fui-chat-message[data-role="user"] > .fui-chat-message-body');
  assert.deepEqual([words.border, words.background], ["0", "none"]);
  assert.deepEqual(paper(".fui-code-block .fui-code-line"), { "overflow-wrap": "anywhere", "white-space": "pre-wrap" });
  assert.equal(paper(':is(.fui-code-block-body, .fui-markdown [data-streamdown="code-block-body"]) pre').width, "auto");
  assert.equal(paper(':is(.fui-code-block-body, .fui-markdown [data-streamdown="code-block-body"], .fui-markdown > pre)').overflow, "visible");
});

test("the message actions brighten under the pointer only where there is one", () => {
  const hover = ".fui-message-action.fui-button:hover";
  assert.equal(declared(styles, hover, "(hover: hover)").color, "var(--foreground)");
  assert.equal(styleRules(styles).filter(({ selectors }) => String(selectors).includes(hover)).length, 1);
});

test("a sources and an activity trigger draw the chevron with its own class", () => {
  const sources = renderToStaticMarkup(createElement(Sources, { sources: [{ url: "https://docs.example.org/guide", title: "Guide" }] }));
  const activity = renderToStaticMarkup(createElement(ActivityDisclosure, { label: "Ran a calculation", live: false }, createElement("p", null, "Done")));
  for (const html of [sources, activity]) {
    assert.match(html, /<svg[^>]*class="fui-activity-chevron"/);
    assert.doesNotMatch(html, /fui-disclosure-chevron/);
  }
});
