import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { SuggestionChips, ToolCall, toolCallLabel, toolPayload } from "../../packages/ai-ui/src/index";
import { aiStyles, declared, styleRules, uiStyles } from "./read-styles";

const ui = uiStyles();
const ai = aiStyles();

/* ------------------------------------------------------------ the rules */

test("a tool call says its state in words, and its payload as JSON only when it is JSON", () => {
  assert.equal(toolCallLabel("pending", "search_docs", undefined), "Waiting to run search_docs");
  assert.equal(toolCallLabel("running", "search_docs", undefined), "Running search_docs");
  assert.equal(toolCallLabel("done", "search_docs", 1_240), "Ran search_docs in 1.2s");
  assert.equal(toolCallLabel("done", "search_docs", undefined), "Ran search_docs");
  assert.equal(toolCallLabel("error", "read_file", undefined), "read_file failed");
  assert.equal(toolCallLabel("denied", "run_tests", undefined), "run_tests was not allowed");
  assert.equal(toolCallLabel("done", "x", 500, { done: (name) => `Finished ${name}` }), "Finished x in 0.5s");
  assert.deepEqual(toolPayload({ a: 1 }), { text: '{\n  "a": 1\n}', language: "json" });
  assert.deepEqual(toolPayload('{"b":2}'), { text: '{\n  "b": 2\n}', language: "json" });
  assert.deepEqual(toolPayload("18 tests passed"), { text: "18 tests passed", language: "text" });
  assert.deepEqual(toolPayload("{not json"), { text: "{not json", language: "text" });
  assert.equal(toolPayload(undefined), null);
  assert.equal(toolPayload("   "), null);
});

/* ------------------------------------------------------------ the markup */

test("a tool call opens by itself only when it failed, and says each state in words", () => {
  const failed = renderToStaticMarkup(<ToolCall error="The file was not found." input={{ path: "a.md" }} name="read_file" state="error" />);
  assert.match(failed, /data-state="error"/);
  assert.match(failed, /aria-expanded="true"/);
  assert.match(failed, /read_file failed/);
  assert.match(failed, /class="fui-tool-call-error"/);
  assert.match(failed, /fui-token-property">(?:&quot;|")path(?:&quot;|")</);
  assert.match(failed, /a\.md/);
  // The mark is the library's own, settled on a cross: no stock colour classes anywhere.
  assert.match(failed, /data-outcome="failed"/);
  assert.doesNotMatch(failed, /text-(red|green|yellow|blue|orange)-\d/);
  const done = renderToStaticMarkup(<ToolCall duration={1_200} input={{ q: "x" }} name="search_docs" output={{ n: 2 }} state="done" />);
  assert.match(done, /aria-expanded="false"/);
  assert.match(done, /Ran search_docs in 1\.2s/);
  assert.match(done, /data-outcome="done"/);
  assert.doesNotMatch(done, />Input</, "a call that succeeded stays closed");
  const opened = renderToStaticMarkup(<ToolCall defaultOpen duration={900} input={{ q: "x" }} name="search_docs" output={{ n: 2 }} state="done" />);
  assert.match(opened, />Input</);
  assert.match(opened, />Output</);
  assert.match(opened, /aria-expanded="true"/);
  // A call with nothing to show is a line, not a disclosure.
  const bare = renderToStaticMarkup(<ToolCall name="pong" state="running" />);
  assert.match(bare, /role="status"/);
  assert.doesNotMatch(bare, /aria-expanded/);
});

test("follow-up chips are one tab stop with the arrows between them", () => {
  const html = renderToStaticMarkup(
    <SuggestionChips items={[{ id: "a", label: "Quiz me" }, { id: "b", label: "أبسط", lang: "ar" }]} onSelect={() => {}} />,
  );
  assert.match(html, /role="group"[^>]*aria-label="Follow-ups"|aria-label="Follow-ups"[^>]*role="group"/);
  const buttons = html.match(/<button[^>]*data-slot="suggestion-chip"[^>]*>/g) ?? [];
  assert.equal(buttons.length, 2);
  assert.match(buttons[0]!, /tabindex="0"/);
  assert.match(buttons[1]!, /tabindex="-1"/);
  assert.match(buttons[1]!, /dir="auto"/);
  assert.match(buttons[1]!, /lang="ar"/);
  // A disabled group blocks every chip, and an empty one renders nothing.
  const disabled = renderToStaticMarkup(<SuggestionChips disabled items={[{ id: "a", label: "Quiz me" }]} onSelect={() => {}} />);
  assert.match(disabled, /<button[^>]*disabled/);
  assert.equal(renderToStaticMarkup(<SuggestionChips items={[]} onSelect={() => {}} />), "");
});

/* --------------------------------------------------------------- the styles */

test("a follow-up chip is a soft tag that is a button, and a 44 px target on a coarse pointer", () => {
  const chip = declared(ai, ".fui-suggestion-chip");
  assert.equal(chip["border-radius"], "var(--fui-radius-sm)");
  assert.equal(chip["min-block-size"], "1.75rem");
  assert.equal(chip.background, "color-mix(in oklab, var(--muted-foreground) var(--fui-tint-strong), var(--card))");
  assert.equal(declared(ai, ".fui-suggestion-chip", "(max-width: 767px), (pointer: coarse)")["min-block-size"], "2.75rem");
  // The pointer deepens the tint, and only where there is a pointer to hover with.
  const hover = ".fui-suggestion-chip:hover:not(:disabled)";
  assert.equal(declared(ai, hover, "(hover: hover) and (pointer: fine)").background, "color-mix(in oklab, var(--muted-foreground) var(--fui-tint-edge), var(--card))");
  assert.deepEqual(declared(ai, hover), {});
  // A call that has not started holds its mark still.
  assert.equal(declared(ai, '.fui-tool-call[data-state="pending"] .fui-agent-mark rect').animation, "none !important");
  // A long payload stops at 14rem and scrolls inside, and its tab stop draws the ring inside.
  assert.equal(declared(ai, ".fui-tool-call-code")["max-block-size"], "14rem");
  assert.equal(declared(ai, ".fui-tool-call-code:focus-visible")["outline-offset"], "-2px");
  // In forced colors a chip and a failed call keep an edge, because a tint is repainted away.
  assert.equal(declared(ai, ".fui-suggestion-chip", "(forced-colors: active)").border, "1px solid ButtonText");
  assert.equal(declared(ai, ".fui-tool-call-error", "(forced-colors: active)").border, "1px solid CanvasText");
  assert.equal(declared(ai, ".fui-tool-call-code", "(forced-colors: active)").outline, "1px solid CanvasText");
  // On paper the payload is shown whole.
  const printed = declared(ai, ".fui-tool-call-code", "@media print");
  assert.equal(printed["max-block-size"], "none");
  assert.equal(printed.overflow, "visible");
  // A chip that arrives later rises only where motion is allowed: `.fui-rise` lives inside that query, and under the
  // system's reduced motion nothing is started.
  const rise = styleRules(ui).filter((rule) => rule.selectors.includes(".fui-rise"));
  assert.deepEqual(rise.map((rule) => rule.at), [["@media (prefers-reduced-motion: no-preference)"]]);
});
