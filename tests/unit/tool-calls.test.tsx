import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { formatDuration } from "../../packages/ui/src/index";
import { SuggestionChips, ToolCall, toolCallLabel, toolPayload, type ToolCallState } from "../../packages/ai-ui/src/index";
import { aiStyles, declared, family, styleRules, uiStyles } from "./read-styles";

const ui = uiStyles();
const ai = aiStyles();

/* ------------------------------------------------------------ the rules */

test("a tool call says its state in words, and its payload as JSON only when it is JSON", () => {
  assert.equal(toolCallLabel("pending", "search_docs"), "Waiting to run search_docs");
  assert.equal(toolCallLabel("approval", "run_command"), "Allow run_command to run?");
  assert.equal(toolCallLabel("running", "search_docs"), "Running search_docs");
  assert.equal(toolCallLabel("done", "search_docs", 1_240), "Ran search_docs in 1.2s");
  assert.equal(toolCallLabel("done", "search_docs"), "Ran search_docs");
  assert.equal(toolCallLabel("error", "read_file"), "read_file failed");
  assert.equal(toolCallLabel("denied", "run_tests"), "run_tests was not allowed");
  // The sentence places the time, which does not come last in every language, and nothing is added to it afterwards.
  const german = { done: (name: string, duration?: string) => (duration ? `${name} in ${duration} ausgeführt` : `${name} ausgeführt`) };
  assert.equal(toolCallLabel("done", "search_docs", 1_240, german, "de"), `search_docs in ${formatDuration(1_240, { style: "short", locale: "de" })} ausgeführt`);
  assert.equal(toolCallLabel("done", "x", 500, { done: (name) => `Finished ${name}` }), "Finished x");
  assert.deepEqual(toolPayload({ a: 1 }), { text: '{\n  "a": 1\n}', language: "json" });
  assert.deepEqual(toolPayload('{"b":2}'), { text: '{\n  "b": 2\n}', language: "json" });
  assert.deepEqual(toolPayload("18 tests passed"), { text: "18 tests passed", language: "text" });
  assert.deepEqual(toolPayload("{not json"), { text: "{not json", language: "text" });
  assert.equal(toolPayload(undefined), null);
  assert.equal(toolPayload("   "), null);
});

/* ------------------------------------------------------------ the markup */

test("a tool call opens by itself when it asks, fails or is not allowed, and says each state in words", () => {
  const call = (props: object) => renderToStaticMarkup(<ToolCall input={{ path: "a.md" }} name="read_file" state="done" {...props} />);
  const opens = (props: object) => /aria-expanded="true"/.test(call(props));
  const states = ["pending", "running", "done", "approval", "error", "denied"] as const;
  assert.deepEqual(states.filter((state) => opens({ state })), ["approval", "error", "denied"]);
  // The host's word comes before the row's own.
  assert.deepEqual([opens({ defaultOpen: true }), opens({ defaultOpen: false, state: "error" }), opens({ open: true }), opens({ open: false, state: "error" })], [true, false, true, false]);
  const failed = call({ error: "The file was not found.", state: "error" });
  assert.match(failed, /data-status="failed" data-state="error"/);
  assert.match(failed, /aria-label="read_file failed\. Hide details"/);
  // One sentence in plain ink, and what the call was given under it, coloured by the library's own tokens.
  assert.match(failed, /<p class="fui-tool-call-error">The file was not found\.<\/p><div class="fui-tool-call-part" data-part="input">/);
  assert.match(failed, /fui-token-property">(?:&quot;|")path(?:&quot;|")</);
  assert.match(failed, /a\.md/);
  assert.doesNotMatch(failed, /text-(red|green|yellow|blue|orange)-\d/);
  const done = call({ duration: 1_200, output: { n: 2 } });
  assert.match(done, /Ran read_file in 1\.2s/);
  assert.doesNotMatch(done, />Input</, "a call that succeeded stays closed");
  assert.match(call({ defaultOpen: true, output: { n: 2 } }), />Input<[\s\S]*>Output</);
  // A call with nothing to show is a line, not a key.
  assert.doesNotMatch(renderToStaticMarkup(<ToolCall name="pong" state="running" />), /<button|aria-expanded/);
});

test("the sign of a call is the kind of tool once it has answered, and a shape for each state before", () => {
  const sign = (state: ToolCallState) =>
    /<span class="fui-activity-icon">(.*?)<\/span><span class="fui-activity-label">/.exec(renderToStaticMarkup(<ToolCall icon={<i>kind</i>} name="x" state={state} />))![1]!;
  assert.equal(sign("done"), "<i>kind</i>");
  assert.match(sign("running"), /^<span aria-hidden="true" class="fui-agent-mark" data-tone="light" data-variant="orbit">/);
  const still = (["pending", "approval", "error", "denied"] as const).map(sign);
  for (const mark of still) assert.match(mark, /^<svg aria-hidden="true"/);
  // Waiting, asking and stopped are three shapes; not allowed is stopped, without the colour of a failure.
  assert.equal(new Set(still).size, 3);
  assert.equal(still[2], still[3]);
});

test("a call that asks shows what would run, with its answers outside its key, whether it is open or not", () => {
  const asks = (open?: boolean) =>
    renderToStaticMarkup(<ToolCall actions={<button type="button">Allow once</button>} input="bun run migrate --table invoices" name="run_command" open={open} state="approval" />);
  // A string is shown as it is, never as a quoted JSON value: it is what will run. A flag is one piece, which no line cuts in two.
  assert.match(asks(), /<code><span class="fui-code-line">bun run migrate <span class="fui-tool-call-word">--table<\/span> invoices<\/span><\/code>/);
  assert.match(asks(), /aria-label="Allow run_command to run\? Hide details"/);
  assert.doesNotMatch(asks(false), /bun run migrate/);
  for (const html of [asks(), asks(false)]) {
    assert.match(html, /<div class="fui-activity-actions"><button type="button">Allow once<\/button><\/div><\/div>$/);
    assert.doesNotMatch(html, /<button(?:(?!<\/button>).)*fui-activity-actions/, "the answers are not inside the key of the row");
    assert.doesNotMatch(html, /fui-agent-mark/, "it waits for a person: nothing moves");
  }
});

test("a closed call does not write out what it carries", () => {
  let read = 0;
  const heavy = {
    get rows() {
      read += 1;
      return ["a"];
    },
  };
  const draw = (open: boolean) => renderToStaticMarkup(<ToolCall input={heavy} name="query" open={open} output={heavy} state="done" />);
  assert.match(draw(false), /aria-expanded="false"/, "it can be opened");
  assert.equal(read, 0);
  draw(true);
  assert.equal(read, 2);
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
  // In forced colors a chip keeps an edge, because a tint is repainted away.
  assert.equal(declared(ai, ".fui-suggestion-chip", "(forced-colors: active)").border, "1px solid ButtonText");
  // A chip that arrives later rises only where motion is allowed: `.fui-rise` lives inside that query, and under the
  // system's reduced motion nothing is started.
  const rise = styleRules(ui).filter((rule) => rule.selectors.includes(".fui-rise"));
  assert.deepEqual(rise.map((rule) => rule.at), [["@media (prefers-reduced-motion: no-preference)"]]);
});

test("what a call carries stops at 14rem and scrolls inside, and a command is read whole", () => {
  const well = (context?: string) => declared(ai, ".fui-tool-call-code", context);
  assert.equal(well()["max-block-size"], "14rem");
  assert.equal(declared(ai, ".fui-tool-call-code:focus-visible")["outline-offset"], "-2px");
  assert.equal(well("(forced-colors: active)").outline, "1px solid CanvasText");
  assert.deepEqual([well("@media print")["max-block-size"], well("@media print").overflow], ["none", "visible"]);
  assert.equal(declared(ai, '.fui-tool-call-part[data-part="input"] .fui-code-line')["white-space"], "pre-wrap");
  assert.deepEqual(declared(ai, ".fui-tool-call-word"), { display: "inline-block", "max-inline-size": "100%" });
  // A neutral fill separates from the page and from a card; the ground of a code panel is a card's own.
  assert.equal(well().background, "var(--fui-fill)");
  // A failure is plain words: no plate and no edge of its own.
  assert.deepEqual(Object.keys(declared(ai, ".fui-tool-call-error")), ["margin", "color", "overflow-wrap"]);
});
