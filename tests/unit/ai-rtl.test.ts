import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ActivityDisclosure, Sources } from "../../packages/ai-ui/src/index";
import { aiStyles, declared, styleRules } from "./read-styles";

const styles = aiStyles();
const active = "(forced-colors: active)";

const forced = (selector: string) => declared(styles, selector, active);

test("what follows the reading direction is written from the inline start", () => {
  const logical: Array<[string, Record<string, string>]> = [
    [".fui-markdown ul", { "padding-inline-start": "1.375rem" }],
    [".fui-markdown blockquote", { "padding-inline": "var(--fui-space-4) 0", "border-inline-start": "2px solid var(--border)" }],
    ['.fui-markdown :is(th, [data-streamdown="table-header-cell"])', { "text-align": "start" }],
    [".fui-activity-row", { "margin-inline-start": "calc(-1 * var(--fui-space-2))", "text-align": "start" }],
    [".fui-activity-body", { "padding-inline-start": "var(--fui-space-6)" }],
    [".fui-activity-actions", { "padding-inline-start": "var(--fui-space-6)" }],
    ['.fui-chat-message:not([data-role="user"]) > .fui-message-actions', { "margin-inline-start": "calc(-1 * var(--fui-message-air))" }],
    ['.fui-chat-message[data-role="user"] > .fui-message-actions', { "margin-inline-end": "calc(-1 * var(--fui-message-air))" }],
  ];
  for (const [selector, wanted] of logical)
    for (const [property, value] of Object.entries(wanted)) assert.equal(declared(styles, selector)[property], value, `${selector} { ${property} }`);
});

test("code and mathematics stay left to right; marks and arrows that draw a direction turn with the page", () => {
  const inline = declared(styles, '.fui-markdown :is([data-streamdown="inline-code"], :not(pre) > code)');
  assert.deepEqual([inline.direction, inline["unicode-bidi"]], ["ltr", "isolate"]);
  assert.equal(declared(styles, '.fui-markdown [data-streamdown="code-block-body"]').direction, "ltr");
  assert.deepEqual(declared(styles, ".fui-markdown .katex"), { direction: "ltr", "unicode-bidi": "isolate" });
  const turned = (selector: string) => declared(styles, selector);
  assert.deepEqual(turned('.fui-agent-mark[data-variant="wave"]:dir(rtl)'), { scale: "-1 1" });
  assert.deepEqual(turned(".fui-search-step-open:dir(rtl)"), { scale: "-1 1" });
  // An address reads left to right, its host before its path.
  assert.deepEqual(turned(".fui-source-meta:dir(rtl)"), { direction: "ltr", "text-align": "end" });
});

test("the older chat pieces have a form in forced colors", () => {
  // An edge where there was a fill. A chip that is a link has a clear border, which is drawn there.
  assert.deepEqual(forced(".fui-attachment"), { outline: "1px solid", "outline-offset": "-1px" });
  assert.deepEqual(forced('.fui-chat-message[data-role="user"] > .fui-chat-message-body'), { outline: "1px solid CanvasText", "outline-offset": "-1px" });
  assert.equal(declared(styles, ".fui-citation-chip").border, "1px solid transparent");
  // Pressed and active: a Highlight bar on a pseudo-element.
  for (const selector of ['.fui-composer-pill[data-state="on"]::after', ".fui-citation-chip[data-active]::after", ".fui-source-card[data-active]::before"]) {
    const bar = forced(selector);
    assert.deepEqual([bar.content, bar.position, bar.background], ['""', "absolute", "Highlight"], selector);
  }
  // The composer's focus is the colour of its edge, and so is the editor's.
  for (const field of ["composer", "editable-message"]) assert.equal(forced(`.fui-${field}:has(> .fui-composer-input:focus-visible)`).outline, "2px solid Highlight", field);
});

test("on paper a conversation has no actions and no bubble, a message keeps to one page and code wraps", () => {
  const paper = (selector: string) => declared(styles, selector, "@media print");
  for (const keys of [".fui-message-actions", '.fui-markdown [data-streamdown="code-block-actions"]']) assert.deepEqual(paper(keys), { display: "none" }, keys);
  assert.equal(paper(".fui-chat-message")["break-inside"], "avoid");
  assert.deepEqual(paper('.fui-chat-message[data-role="user"] > .fui-chat-message-body'), { padding: "0", background: "none" });
  for (const line of ['.fui-markdown [data-streamdown="code-block-body"] code > span', ".fui-markdown pre"])
    assert.deepEqual({ ...paper(line), overflow: undefined }, { "overflow-wrap": "anywhere", "white-space": "pre-wrap", overflow: undefined }, line);
  assert.equal(paper('.fui-markdown [data-streamdown="code-block-body"]').overflow, "visible");
});

test("the message actions brighten under the pointer only where there is one", () => {
  const hover = styleRules(styles).filter(({ selectors }) => /\.fui-message-action\.fui-button.*:hover/.test(String(selectors)));
  assert.deepEqual(hover.map(({ at, declarations }) => [at, declarations]), [[["@media (hover: hover) and (pointer: fine)"], [["color", "var(--foreground)"]]]]);
});

test("a sources and an activity trigger draw the chevron with its own class", () => {
  const sources = renderToStaticMarkup(createElement(Sources, { sources: [{ url: "https://docs.example.org/guide", title: "Guide" }] }));
  const activity = renderToStaticMarkup(createElement(ActivityDisclosure, { icon: null, label: "Ran a calculation", live: false }, createElement("p", null, "Done")));
  for (const html of [sources, activity]) {
    assert.match(html, /<svg[^>]*class="fui-activity-chevron"/);
    assert.doesNotMatch(html, /fui-disclosure-chevron/);
  }
});
