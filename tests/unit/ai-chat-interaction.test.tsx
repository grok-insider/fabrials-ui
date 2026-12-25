import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ActivityDisclosure,
  AttachmentChip,
  Attachments,
  ChatComposer,
  ChatMessage,
  CopyMessageAction,
  MessageAction,
  MessageActions,
  MessageTimestamp,
  ReasoningDisclosure,
  SearchStepsDisclosure,
  ToolCall,
  VoiceInputButton,
  attachmentCategory,
  attachmentDetail,
  countSearches,
  insertDictation,
  reasoningLabel,
  searchDoneLabel,
  searchLabel,
  searchPhase,
  searchStepLabel,
  SearchStepList,
} from "../../packages/ai-ui/src/index";
import { stillRecorder } from "../../stories/sound-fixtures";
import { aiStyles, declared, styleRules } from "./read-styles";

test("search labels and phases follow the turn", () => {
  assert.equal(searchDoneLabel(0), "Searched the web");
  assert.equal(searchDoneLabel(5), "Searched the web, 5 sources");
  assert.equal(searchDoneLabel(1), "Searched the web, 1 source");
  assert.equal(searchLabel("searching", 2), "Searching the web…");
  assert.equal(searchLabel("reading", 3), "Reading results…");
  assert.equal(searchPhase({ pending: true, streaming: true, isLast: true }), "searching");
  assert.equal(searchPhase({ pending: false, streaming: true, isLast: true }), "reading");
  assert.equal(searchPhase({ pending: false, streaming: true, isLast: false }), "done");
  assert.equal(searchPhase({ pending: true, streaming: false, isLast: true }), "done");
  assert.equal(
    countSearches([
      { type: "search", query: "a" },
      { type: "open_page", url: "https://x.ai" },
    ]),
    1,
  );
  assert.equal(searchStepLabel({ type: "open_page", url: "https://www.x.ai/news" }), "Opened x.ai");
});

test("reasoning labels", () => {
  assert.equal(reasoningLabel(true, undefined), "Thinking…");
  assert.equal(reasoningLabel(false, undefined), "Thought for a few seconds");
  assert.equal(reasoningLabel(false, 0), "Thought for a few seconds");
  assert.equal(reasoningLabel(false, 0.4), "Thought for 1s");
  assert.equal(reasoningLabel(false, 4), "Thought for 4s");
  assert.equal(reasoningLabel(false, 64), "Thought for 1m 04s");
  assert.equal(reasoningLabel(false, 4, { thoughtFor: (s) => `Pensó ${s} s` }), "Pensó 4 s");
});

test("activity without a body is a line, with the mark in the place of its icon while it is live", () => {
  const row = (live: boolean) => renderToStaticMarkup(<ActivityDisclosure icon={<svg />} label="Working it out…" live={live} />);
  assert.match(row(true), /data-status="running"[\s\S]*<div class="fui-activity-row"><span class="fui-activity-icon"><span aria-hidden="true" class="fui-agent-mark"/);
  assert.match(row(true), /<span class="fui-activity-label">Working it out…<\/span>/);
  assert.match(row(false), /data-status="done"[\s\S]*<span class="fui-activity-icon"><svg><\/svg><\/span>/);
  for (const html of [row(true), row(false)]) assert.doesNotMatch(html, /<button|fui-shimmer-text/);
});

test("no row that can hold a body is a live region: a screen reader is told its label, never what grows in it", () => {
  const rows = [
    <ReasoningDisclosure key="a" streaming>
      <p>One thought</p>
    </ReasoningDisclosure>,
    <SearchStepsDisclosure defaultOpen key="b" phase="searching" steps={[{ type: "search", query: "fabrials design" }]} />,
    <ToolCall input="bun test" key="c" name="run" state="approval" />,
    <ActivityDisclosure key="d" icon={<svg />} label="Running the tests" live />,
  ];
  for (const row of rows) assert.doesNotMatch(renderToStaticMarkup(row), /aria-live|role="(status|alert|log)"/);
});

test("activity with a body is a disclosure; finished label is plain text", () => {
  const html = renderToStaticMarkup(
    <SearchStepsDisclosure
      phase="done"
      sourceCount={2}
      steps={[
        { type: "search", query: "fabrials design" },
        { type: "open_page", url: "https://example.com/page" },
      ]}
    />,
  );
  assert.match(html, /<button[^>]+aria-label="Searched the web, 2 sources. Show search queries"/);
  assert.match(html, /aria-expanded="false"/);
  const open = renderToStaticMarkup(
    <SearchStepsDisclosure
      defaultOpen
      phase="searching"
      steps={[{ type: "open_page", url: "https://example.com/page" }]}
    />,
  );
  assert.match(open, /aria-label="Searching the web… Hide search queries"/);
  assert.match(open, /<a class="fui-activity-row fui-search-step-head" href="https:\/\/example.com\/page"/);
});

test("the steps of a search are rows of the same box, and only the row above them carries the light", () => {
  const list = renderToStaticMarkup(
    <SearchStepList
      live
      steps={[
        { type: "search", query: "moon phases", sources: ["https://a.example/one", "https://a.example/one", "https://b.example/two"] },
        { type: "search", query: "lunar eclipse", sources: [] },
      ]}
    />,
  );
  // What kind of step it is is drawn by its icon and said to a screen reader; the query is what is read on the screen.
  assert.match(list, /<span class="fui-sr-only">Searched web<\/span><span class="fui-activity-label" dir="auto">moon phases<\/span><span class="fui-activity-meta">2 sources<\/span>/);
  assert.match(list, /<button [^>]*aria-expanded="false"[^>]*class="fui-collapsible-trigger fui-activity-row fui-search-step-head"/);
  // A search that found nothing has nothing to open.
  assert.match(list, /<li [^>]*data-live="true"[^>]*><div class="fui-activity-row fui-search-step-head">/);
  assert.equal(list.match(/<button/g)?.length, 1);
  assert.doesNotMatch(list, /fui-agent-mark|fui-shimmer-text/);
  const page = renderToStaticMarkup(
    <SearchStepList
      steps={[{ type: "open_page", url: "https://en.wikipedia.org/wiki/Lunar_phase", sources: ["https://en.wikipedia.org/wiki/Lunar_phase"] }]}
      titleFor={() => "Lunar phase - Wikipedia"}
    />,
  );
  assert.match(page, /<a class="fui-activity-row fui-search-step-head" href="https:\/\/en.wikipedia.org\/wiki\/Lunar_phase"/);
  assert.match(page, /<span class="fui-sr-only">Read page<\/span><span class="fui-activity-label" dir="auto">Lunar phase - Wikipedia<\/span><span class="fui-activity-meta" dir="ltr">en.wikipedia.org</);
});

test("reasoning opens while streaming and reports duration when done", () => {
  const live = renderToStaticMarkup(
    <ReasoningDisclosure streaming>
      <p>step one</p>
    </ReasoningDisclosure>,
  );
  assert.match(live, /aria-expanded="true"/);
  assert.match(live, /Thinking…/);
  assert.match(live, /step one/);
  const done = renderToStaticMarkup(
    <ReasoningDisclosure durationSeconds={7}>
      <p>step one</p>
    </ReasoningDisclosure>,
  );
  assert.match(done, /Thought for 7s/);
  assert.match(done, /aria-expanded="false"/);
  assert.match(
    renderToStaticMarkup(
      <ReasoningDisclosure defaultOpen={false} streaming>
        <p>step one</p>
      </ReasoningDisclosure>,
    ),
    /aria-expanded="false"/,
    "a host can keep it closed while it streams",
  );
  const pending = renderToStaticMarkup(<ReasoningDisclosure defaultOpen={false} streaming />);
  assert.doesNotMatch(pending, /<button/);
});

test("attachment helpers", () => {
  assert.equal(attachmentCategory("image/png"), "image");
  assert.equal(attachmentCategory("application/pdf"), "document");
  assert.equal(attachmentCategory(""), "unknown");
  assert.equal(attachmentDetail({ id: "a", name: "r.pdf", mediaType: "application/pdf", size: 2048 }), "PDF 2 kB");
});

test("attachments render variants, states and named remove buttons", () => {
  const html = renderToStaticMarkup(
    <Attachments
      items={[
        { id: "1", name: "photo.png", mediaType: "image/png", url: "/p.png", size: 1024 },
        { id: "2", name: "notes.txt", mediaType: "text/plain", status: "uploading" },
        { id: "3", name: "clip.mov", mediaType: "video/quicktime", status: "error", error: "Too large" },
      ]}
      onRemove={() => {}}
    />,
  );
  assert.match(html, /<ul aria-label="Attachments" class="fui-attachments" data-variant="inline"/);
  assert.match(html, /aria-label="Remove photo.png"/);
  assert.match(html, /aria-busy="true"/);
  assert.match(html, />Uploading…</);
  assert.match(html, /data-status="error"/);
  assert.match(html, /role="alert">Too large</);
  assert.equal(renderToStaticMarkup(<Attachments items={[]} />), "");
  assert.match(renderToStaticMarkup(<Attachments empty="No files" items={[]} />), /No files/);
  const grid = renderToStaticMarkup(
    <AttachmentChip item={{ id: "1", name: "photo.png", mediaType: "image/png", url: "/p.png" }} variant="grid" />,
  );
  assert.match(grid, /<img alt="photo.png"/);
  assert.doesNotMatch(grid, /fui-attachment-remove/);
});

test("an upload whose progress is no number, as that of an empty file, is one that is not known", () => {
  const item = { id: "1", name: "empty.txt", mediaType: "text/plain", status: "uploading" as const };
  for (const variant of ["grid", "inline"] as const)
    assert.equal(
      renderToStaticMarkup(<AttachmentChip item={{ ...item, progress: 0 / 0 }} variant={variant} />),
      renderToStaticMarkup(<AttachmentChip item={item} variant={variant} />),
    );
});

test("dictated words go where the caret is, with the spaces they need", () => {
  assert.deepEqual(insertDictation("hello", 5, 5, "world"), { value: "hello world", caret: 11 });
  assert.deepEqual(insertDictation("ab", 1, 1, " x "), { value: "a x b", caret: 3 });
});

test("voice input: nothing on the server, and in each step one key with a name, the bars and what they need beside them", () => {
  const key = (props: Partial<Parameters<typeof VoiceInputButton>[0]> = {}) => renderToStaticMarkup(<VoiceInputButton onRecorded={async () => ""} onTranscript={() => {}} {...props} />);
  assert.equal(key({ unsupportedFallback: <span>No microphone here</span> }), "");
  const step = (html: string) => ({
    name: html.match(/<button[^>]*aria-label="([^"]*)"/)![1],
    text: html.match(/<span class="fui-voice-text">(.*?)<\/span>/)?.[1],
    meter: html.match(/class="fui-signal-meter" data-state="(\w+)"/)?.[1],
    busy: /aria-busy="true"/.test(html),
  });
  assert.deepEqual(step(key({ recorder: stillRecorder("idle") })), { name: "Dictate", text: undefined, meter: undefined, busy: false });
  assert.deepEqual(step(key({ recorder: stillRecorder("requesting") })), { name: "Waiting for the microphone", text: undefined, meter: "idle", busy: true });
  assert.deepEqual(step(key({ recorder: stillRecorder("recording", { elapsedMs: 4_000 }) })), { name: "Stop recording", text: "0:04", meter: "listening", busy: false });
  assert.deepEqual(step(key({ recorder: stillRecorder("recorded") })), { name: "Transcribing", text: "Transcribing", meter: "working", busy: true });
  const failed = key({ recorder: stillRecorder("no-microphone", { failure: { status: "no-microphone", during: "start", cause: null } }) });
  assert.deepEqual(step(failed), { name: "Dictate", text: undefined, meter: "failed", busy: false });
  assert.match(failed, /<span aria-hidden="true" class="fui-voice-said"><span>No microphone was found\.<\/span><\/span><span class="fui-sr-only" role="status">No microphone was found\.<\/span>/);
  // The name changes with the step, so the key is not a toggle; off, it stays in the tab order.
  const off = key({ disabled: true, recorder: stillRecorder("idle") });
  assert.match(off, /aria-disabled="true"/);
  assert.doesNotMatch(off + failed, /aria-pressed| disabled=""/);
  // Its ink steps back; the ring of the focus it can still take does not.
  const dim = ".fui-voice-button[aria-disabled]:not([aria-busy])";
  assert.deepEqual([declared(aiStyles(), dim).opacity, declared(aiStyles(), dim).color], [undefined, "color-mix(in oklab, var(--foreground) 45%, var(--background))"]);
  assert.equal(declared(aiStyles(), dim, "(forced-colors: active)").color, "GrayText");
  // Off or not, a microphone that listens can be stopped.
  assert.doesNotMatch(key({ disabled: true, recorder: stillRecorder("recording") }), /aria-disabled/);
  assert.equal(key({ recorder: stillRecorder("unsupported"), unsupportedFallback: <span>No microphone here</span> }), "<span>No microphone here</span>");
  // Its hover is for a pointer that hovers: a tap would leave the key lit after the words have come.
  const hovers = styleRules(aiStyles()).filter(({ selectors }) => selectors.some((selector) => /\.fui-voice[^ ]*:hover/.test(selector)));
  assert.deepEqual(hovers.map(({ at }) => at), [["@media (hover: hover)"], ["@media (hover: hover)"]]);
});

test("chat message separates the user bubble from the assistant column", () => {
  const user = renderToStaticMarkup(
    <ChatMessage
      actions={
        <MessageActions>
          <CopyMessageAction text="hi" />
          <MessageAction label="Edit">
            <svg />
          </MessageAction>
          <MessageTimestamp dateTime="2026-09-26T10:00:00Z" label="10:00" />
        </MessageActions>
      }
      from="user"
    >
      hi
    </ChatMessage>,
  );
  assert.match(user, /class="fui-chat-message" data-role="user"/);
  assert.match(user, /fui-chat-message-body">hi</);
  assert.match(user, /aria-label="Copy"/);
  assert.match(user, /aria-label="Edit"/);
  assert.match(user, /<time class="fui-message-time" datetime="2026-09-26T10:00:00Z">10:00<\/time>/i);
  const assistant = renderToStaticMarkup(
    <ChatMessage from="assistant" pinActions>
      answer
    </ChatMessage>,
  );
  assert.match(assistant, /data-pin-actions="true" data-role="assistant"/);
  const failed = renderToStaticMarkup(
    <ChatMessage actions={<MessageActions />} error="Not sent: the connection was lost." from="user">
      hi
    </ChatMessage>,
  );
  assert.match(failed, /">hi<\/div><p class="fui-message-failure" role="alert"><svg .*<span>Not sent: the connection was lost\.<\/span><\/p><div class="fui-message-actions">/, "between the words and their keys");
});

test("composer shell labels the textarea and switches send to stop while busy", () => {
  const ready = renderToStaticMarkup(<ChatComposer label="Message Puck" onSubmit={() => {}} value="" />);
  assert.match(ready, /<form[^>]+data-status="ready"/);
  assert.match(ready, /<textarea[^>]+aria-label="Message Puck"/);
  assert.match(ready, /aria-label="Send message"/);
  assert.match(ready, /disabled=""/);
  const filled = renderToStaticMarkup(<ChatComposer onSubmit={() => {}} value="Hi" />);
  assert.doesNotMatch(filled, /<button[^>]+disabled/);
  const streaming = renderToStaticMarkup(
    <ChatComposer onStop={() => {}} onSubmit={() => {}} status="streaming" value="" />,
  );
  assert.match(streaming, /aria-label="Stop"/);
  assert.doesNotMatch(streaming, /Send message/);
  const queue = renderToStaticMarkup(
    <ChatComposer onStop={() => {}} onSubmit={() => {}} queueWhileBusy status="streaming" value="next" />,
  );
  assert.match(queue, /aria-label="Queue message"/);
  const slots = renderToStaticMarkup(
    <ChatComposer attachments={<span>files</span>} footer="Hint" onSubmit={() => {}} tools={<span>tools</span>} trailing={<span>mic</span>} />,
  );
  assert.match(slots, /fui-composer-attachments"><span>files/);
  assert.match(slots, /fui-composer-tools"><span>tools/);
  assert.match(slots, /fui-composer-actions"><span>mic/);
  assert.match(slots, /fui-composer-footer">Hint/);
});
