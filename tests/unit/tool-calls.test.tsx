import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ZoomPan, formatDuration } from "../../packages/ui/src/index";
import { clampZoom, fitZoom, sameZoom, wheelZooms, zoomByPinch, zoomByStep, zoomByWheel, zoomPercent, zoomRange } from "../../packages/ui/src/zoom-pan-logic";
import { SuggestionChips, ToolCall, toolCallLabel, toolPayload, type ToolCallState } from "../../packages/ai-ui/src/index";
import { aiStyles, declared, family, styleRules, uiStyles } from "./read-styles";

const ui = uiStyles();
const ai = aiStyles();

/* ------------------------------------------------------------ the rules */

test("a zoom range is made safe: positive, finite, and never upside down", () => {
  assert.deepEqual(zoomRange(1, 4), { min: 1, max: 4 });
  assert.deepEqual(zoomRange(0, 0), { min: 1, max: 4 });
  assert.deepEqual(zoomRange(Number.NaN, -2), { min: 1, max: 4 });
  assert.deepEqual(zoomRange(2, 1), { min: 2, max: 2 });
  assert.equal(clampZoom(9, { min: 1, max: 4 }), 4);
  assert.equal(clampZoom(0.2, { min: 1, max: 4 }), 1);
  assert.equal(clampZoom(Number.NaN, { min: 0.5, max: 4 }), 0.5);
  assert.ok(sameZoom(1.0004, 1));
  assert.ok(!sameZoom(1.01, 1));
  assert.equal(zoomPercent(1.254), 125);
});

test("the wheel zooms in `zoom` mode, only with Ctrl or Cmd in `ctrl` mode, and a notch is a quarter", () => {
  const range = { min: 1, max: 4 };
  assert.equal(wheelZooms({ ctrlKey: false }, "ctrl"), false);
  assert.equal(wheelZooms({ ctrlKey: true }, "ctrl"), true);
  assert.equal(wheelZooms({ ctrlKey: false, metaKey: true }, "ctrl"), true);
  assert.equal(wheelZooms({ ctrlKey: false }, "zoom"), true);
  // A mouse notch (>= 40 px) up is one step of 1.25; down is the same step back.
  assert.equal(zoomByWheel({ deltaY: -100, ctrlKey: false }, 1, range), 1.25);
  assert.equal(zoomByWheel({ deltaY: 100, ctrlKey: false }, 1.25, range), 1);
  // At a limit, nothing changes.
  assert.equal(zoomByWheel({ deltaY: -100, ctrlKey: true }, 4, range), null);
  // Sideways scrolls, never zooms.
  assert.equal(zoomByWheel({ deltaX: -120, deltaY: -10, ctrlKey: true }, 1, range), null);
  // A range that starts below 1 counts its steps from there: 2 is the middle of 0.5 to 3.5.
  assert.equal(zoomByStep(1, 1, { min: 0.5, max: 8 }), 1.25);
  assert.equal(zoomByStep(0.5, -1, { min: 0.5, max: 8 }), 0.5);
  // Two fingers twice as far apart double the scale, inside the range.
  assert.equal(zoomByPinch(1, 100, 200, range), 2);
  assert.equal(zoomByPinch(3, 100, 400, range), 4);
  assert.equal(zoomByPinch(1, 0, 200, range), 1);
});

test("fit shows the whole content up to its natural width, and 1 when nothing was measured", () => {
  assert.equal(fitZoom({ width: 480, height: 270 }, { width: 480, height: 400 }, { min: 1, max: 4 }), 1);
  assert.equal(fitZoom({ width: 480, height: 800 }, { width: 480, height: 400 }, { min: 0.5, max: 4 }), 0.5);
  assert.equal(fitZoom({ width: 480, height: 800 }, { width: 480, height: 400 }, { min: 1, max: 4 }), 1, "a range that starts at 1 cannot fit below it");
  // Fit never enlarges past the natural layout, and the smallest scale catches a drawing that cannot fit.
  assert.equal(fitZoom({ width: 480, height: 270 }, { width: 480, height: 400 }, { min: 0.75, max: 4 }), 1);
  assert.equal(fitZoom({ width: 480, height: 600 }, { width: 480, height: 400 }, { min: 0.75, max: 4 }), 0.75);
  assert.equal(fitZoom({ width: 0, height: 0 }, { width: 300, height: 200 }, { min: 1, max: 4 }), 1);
});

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

test("the viewport is a named tab stop only while it is interactive", () => {
  const plain = renderToStaticMarkup(
    <ZoomPan interactive={false}>
      <p>Plan</p>
    </ZoomPan>,
  );
  assert.match(plain, /class="fui-zoom-pan"(?!.*data-interactive)/);
  assert.doesNotMatch(plain, /role="region"/);
  assert.doesNotMatch(plain, /tabindex="0"/);
  assert.doesNotMatch(plain, /fui-zoom-pan-controls/);
  const live = renderToStaticMarkup(
    <ZoomPan label="Floor plan, zoomable">
      <p>Plan</p>
    </ZoomPan>,
  );
  assert.match(live, /role="region"/);
  assert.match(live, /aria-label="Floor plan, zoomable"/);
  assert.match(live, /tabindex="0"/);
  assert.match(live, /aria-describedby="[^"]+"/);
  assert.match(live, /role="toolbar"[^>]*aria-label="Zoom"/);
  assert.match(live, /<button[^>]*aria-disabled="true"[^>]*>.*?fui-toolbar-label">Zoom out</);
  assert.match(live, /class="fui-zoom-pan-level"[^>]*>100%</);
  assert.match(live, />Fit</);
});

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

test("the zoom viewport takes a touch only where it can zoom, and its ring is drawn inside", () => {
  const live = ".fui-zoom-pan[data-interactive] > .fui-zoom-pan-viewport";
  assert.equal(declared(ui, live)["touch-action"], "pan-x pan-y");
  assert.equal(declared(ui, live).overflow, "auto");
  assert.equal(declared(ui, `${live}:focus-visible`)["outline-offset"], "-2px");
  assert.equal(ui.match(/touch-action: pan-x pan-y/g)?.length, 1);
  // Zoomed, the scaled box is placed inside the viewport, and the content's origin follows the direction.
  assert.equal(declared(ui, ".fui-zoom-pan[data-zoomed] > .fui-zoom-pan-viewport > .fui-zoom-pan-sizer").position, "absolute");
  assert.equal(declared(ui, ".fui-zoom-pan-content")["transform-origin"], "0 0");
  assert.equal(declared(ui, ".fui-zoom-pan-content:dir(rtl)")["transform-origin"], "100% 0");
  // Its keys are 32 px where a pointer is precise and the window is wider than a phone.
  const key = '.fui-zoom-pan-controls .fui-button:is([data-size], [class*="fui-button-size"])';
  assert.equal(declared(ui, key, "(hover: hover) and (pointer: fine) and (min-width: 768px)")["block-size"], "2rem");
  // No transition or animation of its own: a zoom shows at once, and reduced motion has nothing to turn off. The media family
  // has older pieces that move, so this is about its rules that name a zoom pan's classes.
  const zoom = styleRules(family("ui", "media")).filter((rule) => rule.selectors.some((selector) => selector.includes(".fui-zoom-pan")));
  assert.ok(zoom.length > 0, "the media family has no zoom pan");
  assert.deepEqual(zoom.flatMap((rule) => rule.declarations).filter(([property]) => /^(animation|transition)/.test(property)), []);
});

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
  assert.equal(well("(forced-colors: active)").outline, "1px solid CanvasText");
  assert.deepEqual([well("@media print")["max-block-size"], well("@media print").overflow], ["none", "visible"]);
  const carried = renderToStaticMarkup(<ToolCall defaultOpen input="ls docs" name="run_command" output="a.md" state="done" />);
  const folds = (part: string) => new RegExp(`data-part="${part}"(?:(?!<pre).)*<pre [^>]*data-wrap="true"`).test(carried);
  assert.deepEqual([folds("input"), folds("output")], [true, false]);
  assert.deepEqual(declared(ai, ".fui-tool-call-word"), { display: "inline-block", "max-inline-size": "100%" });
  // A neutral fill separates from the page and from a card; the ground of a code panel is a card's own.
  assert.equal(well().background, "var(--fui-fill)");
  // A failure is plain words: no plate and no edge of its own.
  assert.deepEqual(Object.keys(declared(ai, ".fui-tool-call-error")), ["margin", "color", "overflow-wrap"]);
});
