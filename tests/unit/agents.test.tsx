import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { formatDuration, ShimmerText, WorkingLight } from "../../packages/ui/src";
import {
  AgentMark,
  AgentThinking,
  agentActivities,
  AttachmentChip,
  Attachments,
  ChatComposer,
  ContextMeter,
  GenerationFrame,
  TaskList,
  formatTokens,
} from "../../packages/ai-ui/src/index";
import { aiStyles, declared, styleRules } from "./read-styles";

const styles = aiStyles();

/** True when the animation runs, and only for people who allow motion. */
function movesOnlyWithMotion(name: string) {
  const running = styleRules(styles).filter((rule) => rule.declarations.some(([property, value]) => property === "animation" && value.startsWith(`${name} `)));
  return running.length > 0 && running.every((rule) => rule.at.includes("@media (prefers-reduced-motion: no-preference)"));
}

test("work time reads short: tenths under ten seconds, then seconds, minutes and hours", () => {
  const short = (ms: number) => formatDuration(ms, { style: "short" });
  assert.deepEqual([0, 2_849, 12_400, 64_000, 3_720_000, -5].map(short), ["0.0s", "2.8s", "12s", "1m 04s", "1h 02m", "0.0s"]);
});

test("tokens read compact, by the old name until 0.15", () => {
  assert.equal(formatTokens(812), "812");
  assert.equal(formatTokens(42_100), "42.1k");
  assert.equal(formatTokens(200_000), "200k");
  assert.equal(formatTokens(1_250_000), "1.3M");
});

test("the working light is decorative, and the light on a label is opt-in", () => {
  assert.equal(
    renderToStaticMarkup(<WorkingLight />),
    '<span aria-hidden="true" data-slot="working-light" class="fui-working-light"></span>',
  );
  assert.match(renderToStaticMarkup(<ShimmerText tone="light">Reading</ShimmerText>), /data-tone="light"/);
  assert.doesNotMatch(renderToStaticMarkup(<ShimmerText>Loading</ShimmerText>), /data-tone/);
});

test("an agent that thinks is a polite status: its mark moves, its words are still and its time is not read", () => {
  const html = renderToStaticMarkup(<AgentThinking label="Reading the schema" variant="orbit" />);
  assert.match(html, /^<div [^>]*data-status="running" role="status"[^>]*class="fui-collapsible fui-activity fui-agent-thinking">/);
  assert.match(html, /<span aria-hidden="true" class="fui-agent-mark" data-tone="light" data-variant="orbit"/);
  assert.match(html, /<span class="fui-activity-label">Reading the schema<\/span><span aria-hidden="true" class="fui-activity-time"><\/span>/);
  // It holds nothing, so it is a line and not a key.
  assert.doesNotMatch(html, /<button|fui-shimmer-text/);
  assert.doesNotMatch(renderToStaticMarkup(<AgentThinking timer={false} />), /fui-activity-time/);
});

test("a mark is one element that the sheet draws: a light under a still grid of cells", () => {
  assert.equal(renderToStaticMarkup(<AgentMark />), '<span aria-hidden="true" class="fui-agent-mark" data-tone="light" data-variant="wave"></span>');
  for (const variant of ["wave", "orbit"]) {
    const grid = declared(styles, variant === "wave" ? '.fui-agent-mark:is([data-variant="wave"], [data-variant="orbit"])' : '.fui-agent-mark[data-variant="orbit"]').mask;
    assert.match(grid, /conic-gradient\(transparent 75%, var\(--foreground\) 0\) 0 0 \/ 40% 40% content-box/, variant);
    // The light moves under the grid by itself, and only in the properties the compositor moves without painting.
    const light = `.fui-agent-mark[data-variant="${variant}"]::before`;
    assert.equal(declared(styles, light, "(prefers-reduced-motion: no-preference)").animation, `fui-agent-${variant} var(--fui-duration-loop) linear infinite`);
    assert.equal(declared(styles, light).animation, undefined);
    const frames = new RegExp(`@keyframes fui-agent-${variant} \\{(?:[^{}]*\\{[^{}]*\\})+`).exec(styles)![0];
    assert.deepEqual([...new Set(frames.match(/^\s+([\w-]+):/gm)!.map((property) => property.trim()))], [variant === "wave" ? "translate:" : "rotate:"]);
  }
  // Read from the right, it crosses from the other corner.
  assert.equal(declared(styles, '.fui-agent-mark:is([data-variant="wave"], [data-variant="scan"], [data-variant="lines"], [data-variant="type"]):dir(rtl)').scale, "-1 1");
});

test("the older marks are sixteen square cells", () => {
  const count = (variant: Parameters<typeof AgentMark>[0]["variant"]) => (renderToStaticMarkup(<AgentMark variant={variant} />).match(/<rect /g) ?? []).length;
  for (const variant of ["dither", "scan", "lines", "type", "raster", "fill"] as const) assert.equal(count(variant), 16, variant);
  // Every cell of a scan holds a still frame; a filling mark's cells carry their place in the order.
  assert.equal((renderToStaticMarkup(<AgentMark variant="scan" />).match(/--fui-agent-still:1"/g) ?? []).length, 4);
  assert.match(renderToStaticMarkup(<AgentMark variant="fill" />), /<rect data-band="1" height="2" style="--fui-agent-step:3"/);
  assert.match(renderToStaticMarkup(<AgentMark variant="lines" />), /--fui-agent-step:5;--fui-agent-row:1/);
  for (const animation of ["fui-agent-dither", "fui-agent-hop", "fui-agent-lines", "fui-agent-cells", "fui-agent-rows"]) assert.ok(movesOnlyWithMotion(animation), animation);
});

test("each kind of work has its mark and its words, and a step that runs shows its kind", () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(agentActivities).map(([activity, kind]) => [activity, kind.variant])),
    { thinking: "wave", searching: "scan", reading: "lines", writing: "type", running: "orbit", rendering: "raster", uploading: "fill" },
  );
  const searching = renderToStaticMarkup(<AgentThinking activity="searching" />);
  assert.match(searching, /data-variant="scan"/);
  assert.match(searching, />Searching</);
  assert.match(renderToStaticMarkup(<AgentThinking activity="reading" label="Reading 14 files" variant="orbit" />), /data-variant="orbit"[\s\S]*Reading 14 files/);
  const running = (task: object) => renderToStaticMarkup(<TaskList label="Plan" tasks={[{ id: "a", title: "Copy", status: "running", ...task }]} />);
  assert.match(running({ activity: "searching" }), /class="fui-agent-mark"[^>]*data-variant="scan"/);
  assert.match(running({}), /data-variant="orbit"/);
});

test("a line that ended puts the light out and holds a tick or a cross with the time it took", () => {
  const ended = (props: object) => renderToStaticMarkup(<AgentThinking activity="searching" label="Searched 12 sources" status="done" {...props} />);
  const done = ended({ endedAt: Date.UTC(2026, 10, 8, 9, 0, 12), startedAt: Date.UTC(2026, 10, 8, 9, 0, 0) });
  assert.match(done, /data-status="done" role="status"/);
  assert.doesNotMatch(done, /fui-agent-mark/);
  assert.match(done, /<span class="fui-activity-icon"><svg [^>]*><path d="M20 6 9 17l-5-5"><\/path><\/svg><\/span><span class="fui-activity-label">Searched 12 sources</);
  assert.match(done, /<span aria-hidden="true" class="fui-activity-time">12s<\/span>/);
  assert.match(ended({ status: "failed" }), /data-status="failed"[\s\S]*<path d="M18 6 6 18">/);
  // It was over before it was shown, and nobody says when it ended: no time is made up.
  assert.match(ended({ startedAt: Date.UTC(2020, 0, 1) }), /class="fui-activity-time"><\/span>/);
});

test("a row is quiet when it is over and in ink while it works, waits, asks or has failed, and only the sign of a failure has a colour", () => {
  assert.equal(declared(styles, ".fui-activity").color, "var(--muted-foreground)");
  assert.equal(declared(styles, '.fui-activity:not([data-status="done"]) > .fui-activity-row').color, "var(--foreground)");
  assert.equal(declared(styles, '.fui-activity[data-status="failed"] > .fui-activity-row > .fui-activity-icon').color, "var(--fui-danger-ink)");
  assert.equal(declared(styles, '.fui-activity:is([data-status="pending"], [data-status="denied"]) > .fui-activity-row > .fui-activity-icon').color, "var(--muted-foreground)");
  assert.equal(declared(styles, '.fui-task:is([data-status="running"], [data-status="pending"], [data-status="failed"])').color, "var(--foreground)");
  assert.equal(declared(styles, '.fui-task[data-status="failed"] > .fui-task-mark').color, "var(--fui-danger-ink)");
  // One box for a line, a key and a link: 32 px, 44 where a finger presses it.
  assert.equal(declared(styles, ".fui-activity-row")["min-block-size"], "2rem");
  assert.equal(declared(styles, ".fui-activity-row", "(max-width: 767px), (pointer: coarse)")["min-block-size"], "2.75rem");
  // In an answer the rows that follow one another have no gap between them: what one takes back is what the message puts there.
  const gap = declared(styles, ".fui-chat-message-body").gap;
  assert.equal(declared(styles, ".fui-chat-message-body > .fui-activity + .fui-activity")["margin-block-start"], `calc(-1 * ${gap})`);
  // What a model thinks is quieter than what it says: the markdown sheet is in a later layer, and so is this.
  assert.match(styles, /@layer utilities \{\s*\.fui-reasoning \.fui-markdown \{\s*color: inherit;/);
});

test("a task list says each state in words, marks the running step and announces it", () => {
  const html = renderToStaticMarkup(
    <TaskList
      tasks={[
        { id: "a", title: "Read", status: "done", meta: "0.9s" },
        { id: "b", title: "Copy", status: "running", detail: "Batch 7 of 12" },
        { id: "c", title: "Verify", status: "pending" },
      ]}
      title="Plan"
    />,
  );
  assert.match(html, /<section aria-labelledby="[^"]+" class="fui-task-list">/);
  assert.match(html, /<span class="fui-task-mark"><svg [^>]*>.*?<\/svg><span class="fui-sr-only">Done<\/span><\/span><span class="fui-task-body"><span class="fui-task-title">Read</);
  assert.match(html, /<li aria-current="step" class="fui-task" data-status="running">/);
  assert.match(html, /<span class="fui-task-list-count">1 of 3<\/span>/);
  assert.match(html, /<p class="fui-sr-only" role="status">In progress: Copy<\/p>/);
  assert.match(html, /<span class="fui-task-detail">Batch 7 of 12<\/span>/);
  // The step that runs has the one mark that moves.
  assert.equal((html.match(/fui-agent-mark/g) ?? []).length, 1);
  assert.doesNotMatch(html, /fui-shimmer-text/);
  const settled = renderToStaticMarkup(<TaskList label="Steps" tasks={[{ id: "a", title: "Read", status: "done" }]} />);
  assert.match(settled, /aria-label="Steps"/);
  assert.match(settled, /data-settled="true"/);
  assert.match(settled, /role="status">All 1 task settled</);
  const failed = renderToStaticMarkup(<TaskList tasks={[{ id: "a", title: "Upload", status: "failed" }, { id: "b", title: "Tag", status: "pending" }]} />);
  assert.match(failed, /role="status">Failed: Upload</);
});

test("the bar over a plan has a part for each step", () => {
  const bar = /<span aria-hidden="true" class="fui-task-list-bar"><span data-status="done"><\/span><span data-status="running"><\/span><\/span>/;
  assert.match(renderToStaticMarkup(<TaskList tasks={[{ id: "a", title: "Read", status: "done" }, { id: "b", title: "Copy", status: "running" }]} title="Plan" />), bar);
  assert.ok(movesOnlyWithMotion("fui-task-running"));
});

test("the context meter is one meter that reads in full and turns at its thresholds", () => {
  const html = renderToStaticMarkup(<ContextMeter limit={200_000} parts={[{ label: "Files", value: 30_000 }, { label: "Chat", value: 12_100 }]} />);
  assert.match(html, /role="meter"/);
  assert.match(html, /aria-valuetext="42,100 of 200,000 tokens, 21%"/);
  assert.match(html, />42\.1K of 200K<span class="fui-context-meter-percent">21%</);
  assert.match(html, /Free<\/span><span class="fui-context-meter-value">157\.9K/);
  assert.match(renderToStaticMarkup(<ContextMeter format={(value) => `${value} t`} limit={100} parts={[{ label: "a", value: 9 }]} />), />9 t of 100 t</);
  assert.doesNotMatch(html, /data-tone=/);
  assert.match(renderToStaticMarkup(<ContextMeter limit={100} parts={[{ label: "a", value: 85 }]} />), /data-tone="warning"/);
  assert.match(renderToStaticMarkup(<ContextMeter limit={100} parts={[{ label: "a", value: 99 }]} />), /data-tone="danger"/);
  // A part and its row in the legend have the colour a chart gives its series; the room left has the track's.
  assert.equal((html.match(/background:var\(--chart-2\)/g) ?? []).length, 2);
  // Where colours are forced the parts keep theirs, which is all that tells them apart, with an edge that shows on any page.
  for (const part of [".fui-context-meter-part", ".fui-context-meter-swatch"]) {
    const forced = declared(styles, part, "(forced-colors: active)");
    assert.deepEqual([forced["forced-color-adjust"], forced.outline], ["none", "1px solid CanvasText"], part);
  }
});

test("a picture being made says what it does and how far it got, a failure says why, and the finished one is the picture", () => {
  const frame = (props: object) => renderToStaticMarkup(<GenerationFrame alt="Harbour" status="generating" {...props} />);
  const known = frame({ progress: 0.42 });
  // One bar with a name and a value. Nothing in a live region changes with the percentage.
  assert.match(known, /aria-valuenow="42" aria-valuetext="42%" role="progressbar"/);
  assert.match(known, /class="fui-progress-label">Making the image</);
  assert.doesNotMatch(known, /role="status"|aria-live/);
  assert.match(known, /fui-working-light/);
  // Without a progress it counts its time, which is not read.
  assert.match(frame({}), /<span class="fui-activity-label">Making the image<\/span><span aria-hidden="true" class="fui-activity-time"><\/span>/);
  assert.doesNotMatch(frame({}), /progressbar/);
  // What waits is not at work: no light, and no clock.
  assert.match(frame({ status: "queued" }), /Waiting to start/);
  assert.doesNotMatch(frame({ status: "queued" }), /fui-working-light|fui-activity-time/);
  // The light goes out only where it was seen: a failure that is part of a page's past has none.
  const failed = frame({ error: "Edit the prompt", status: "failed" });
  assert.match(failed, /class="fui-generation-status" role="alert"><span class="fui-activity-icon">.*The image could not be made<\/span><div class="fui-generation-error">Edit the prompt</);
  assert.doesNotMatch(failed, /fui-working-light/);
  const done = frame({ src: "/harbour.png", status: "done" });
  // The server's markup never hides the image: only the client marks one still on its way.
  assert.match(done, /<img alt="Harbour" class="fui-generation-picture" decoding="async" src="\/harbour\.png"\/>/);
  assert.doesNotMatch(done, /fui-working-light|fui-generation-status/);
});

test("the field of a picture can ripple, refine or scan, and a known progress places it", () => {
  const frame = (props: object) => renderToStaticMarkup(<GenerationFrame alt="A harbour" status="generating" {...props} />);
  assert.doesNotMatch(frame({}), /fui-generation-(field|ripple|refine|scan)/);
  assert.match(frame({ effect: "ripple" }), /<span aria-hidden="true" class="fui-generation-ripple">/);
  assert.match(frame({ effect: "refine" }), /<span aria-hidden="true" class="fui-generation-refine"><span data-layer="coarse"><\/span><span data-layer="fine"><\/span><span class="fui-generation-band"><\/span><\/span>/);
  assert.match(frame({ effect: "scan", progress: 0.5 }), /<span aria-hidden="true" class="fui-generation-scan" data-progress="true" style="[^"]*--fui-scan-band:50%/);
  for (const name of ["fui-generation-ripple", "fui-refine-pass", "fui-scan-band"]) assert.ok(movesOnlyWithMotion(name), name);
  for (const drawn of ["ripple", "refine", "scan"]) assert.equal(declared(styles, `.fui-generation-${drawn}`, "(forced-colors: active)").display, "none", drawn);
});

test("an upload with a progress is a progressbar with a ring; a finished one fades its count", () => {
  const uploading = renderToStaticMarkup(
    <AttachmentChip item={{ id: "a", name: "q3.xlsx", mediaType: "application/vnd.ms-excel", status: "uploading", progress: 0.64 }} variant="grid" />,
  );
  assert.match(uploading, /role="progressbar"/);
  assert.match(uploading, /aria-valuenow="64"/);
  assert.match(uploading, /fui-attachment-ring/);
  assert.match(uploading, /stroke-dashoffset:36/);
  const done = renderToStaticMarkup(<AttachmentChip item={{ id: "a", name: "q3.xlsx", mediaType: "application/pdf", status: "ready", progress: 1 }} variant="grid" />);
  assert.match(done, /<span aria-hidden="true" class="fui-attachment-percent" data-done="true">100%<\/span>/);
  assert.doesNotMatch(done, /fui-attachment-ring/);
  const chip = renderToStaticMarkup(<AttachmentChip item={{ id: "a", name: "q3.xlsx", mediaType: "application/pdf", status: "uploading", progress: 0.5 }} />);
  assert.match(chip, /Uploading 50%/);
  assert.match(renderToStaticMarkup(<Attachments items={[{ id: "a", name: "a.pdf", mediaType: "application/pdf" }]} size="sm" variant="grid" />), /data-size="sm"/);
});

test("a document is written row by row, and when it is done it is in the frame", () => {
  const page = renderToStaticMarkup(<GenerationFrame alt="Release notes" kind="document" progress={0.5} status="generating" />);
  assert.equal((page.match(/--length:/g) ?? []).length, 17);
  assert.match(page, /class="fui-generation-page" data-progress="true" style="--fui-page-t:8.5"/);
  assert.match(page, /Writing the document/);
  const done = renderToStaticMarkup(
    <GenerationFrame alt="Release notes" kind="document" status="done">
      <p>Release notes</p>
    </GenerationFrame>,
  );
  assert.match(done, /<div class="fui-generation-content"><p>Release notes<\/p><\/div>/);
  assert.ok(movesOnlyWithMotion("fui-page-write"));
  assert.equal(declared(styles, ".fui-generation-page", "(forced-colors: active)").display, "none");
});

test("the composer carries the working light while busy, unless told not to", () => {
  const busy = renderToStaticMarkup(<ChatComposer onSubmit={() => {}} status="streaming" />);
  assert.match(busy, /data-working="true"/);
  assert.match(busy, /fui-working-light/);
  assert.doesNotMatch(renderToStaticMarkup(<ChatComposer onSubmit={() => {}} status="streaming" working={false} />), /fui-working-light/);
  assert.doesNotMatch(renderToStaticMarkup(<ChatComposer onSubmit={() => {}} />), /fui-working-light/);
});

test("a gradient in this sheet draws a light or a mask, never a surface", () => {
  const drawings = [
    /^\.fui-generation-(field|ripple|refine|band|scan)\b/,
    /^\.fui-agent-mark[:[]/,
    /^\.fui-generation-page\b/,
    // The edge of the conversation, which lets the last lines fade into the dock without painting anything.
    /^\.fui-conversation:has\(> \.fui-conversation-footer\[data-fade\]\) > \.fui-conversation-content$/,
  ];
  const shaded = styleRules(styles).filter((rule) => rule.declarations.some(([, value]) => value.includes("gradient(")));
  assert.ok(shaded.length > 0, "the marks are drawn with gradients");
  for (const selector of shaded.flatMap((rule) => rule.selectors)) assert.ok(drawings.some((drawing) => drawing.test(selector)), selector);
  const forced = declared(styles, '.fui-agent-mark:is([data-variant="wave"], [data-variant="orbit"])', "(forced-colors: active)");
  assert.deepEqual([forced.background, forced["--fui-light-1"], forced["forced-color-adjust"]], ["color-mix(in srgb, CanvasText 24%, transparent)", "CanvasText", "none"]);
});
