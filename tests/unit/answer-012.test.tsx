import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { formatLocalTime, LabelsProvider } from "@fabrials/ui";
import { EditableMessage, EditMessageAction, MarkdownCallout, MessageActions, MessageTimestamp } from "../../packages/ai-ui/src/index";
import { CALLOUT_KINDS } from "../../packages/ai-ui/src/markdown";
import { aiStyles, declared, styleRules } from "./read-styles";

const styles = aiStyles();
// The rules of the two pieces: a callout has a family of its own, the message edited in place shares the composer's plate.
const own = styleRules(styles).filter(({ selectors }) => /\.fui-(?:callout|editable-message)/.test(String(selectors)));

// --- MarkdownCallout -------------------------------------------------------------------------------------------------

test("a callout is a note, named by its title, and its body is the markdown around it", () => {
  const html = renderToStaticMarkup(
    <MarkdownCallout kind="tip">
      <p>Start from the units.</p>
    </MarkdownCallout>,
  );
  assert.match(html, /^<aside aria-labelledby="[^"]+" class="fui-callout" data-kind="tip" role="note">/);
  const id = /aria-labelledby="([^"]+)"/.exec(html)![1]!;
  // The name is the title the reader sees, not a second copy of it.
  assert.match(html, new RegExp(`<p class="fui-callout-title" id="${id}">`));
  assert.match(html, /<span>Tip<\/span><\/p>/);
  assert.match(html, /<div class="fui-callout-body"><p>Start from the units.<\/p><\/div><\/aside>$/);
  // The icon is decoration beside a word, never the word.
  assert.match(html, /<span aria-hidden="true" class="fui-callout-icon"><svg aria-hidden="true"/);
});

test("every kind has its own words and its own mark, and a title of your own replaces them", () => {
  const titles = ["Note", "Tip", "Important", "Warning", "Caution", "Example", "Definition", "Summary", "Question"];
  for (const [index, kind] of CALLOUT_KINDS.entries()) {
    const html = renderToStaticMarkup(<MarkdownCallout kind={kind}>x</MarkdownCallout>);
    assert.match(html, new RegExp(`data-kind="${kind}"`), kind);
    assert.match(html, new RegExp(`</span><span>${titles[index]}</span></p>`), kind);
  }
  const own = renderToStaticMarkup(
    <MarkdownCallout kind="warning" title="Mind the gap">
      x
    </MarkdownCallout>,
  );
  assert.match(own, /<\/span><span>Mind the gap<\/span><\/p>/);
  assert.doesNotMatch(own, /Warning/);
  const none = renderToStaticMarkup(
    <MarkdownCallout icon={false} kind="caution">
      x
    </MarkdownCallout>,
  );
  assert.doesNotMatch(none, /fui-callout-icon/);
  const mark = renderToStaticMarkup(
    <MarkdownCallout icon={<svg data-own="" />} kind="note">
      x
    </MarkdownCallout>,
  );
  assert.match(mark, /<span aria-hidden="true" class="fui-callout-icon"><svg data-own=""><\/svg><\/span>/);
});

test("the provider's words and the component's own labels reach the titles, and an alias still names a kind", () => {
  const html = renderToStaticMarkup(
    <LabelsProvider labels={{ markdownCallout: { tip: "Truco", warning: "Atención" } }}>
      <MarkdownCallout kind="tip">x</MarkdownCallout>
      <MarkdownCallout kind="warning">x</MarkdownCallout>
      <MarkdownCallout kind="note">x</MarkdownCallout>
    </LabelsProvider>,
  );
  for (const title of ["Truco", "Atención", "Note"]) assert.match(html, new RegExp(`<span>${title}</span></p>`));
  const own = renderToStaticMarkup(
    <LabelsProvider labels={{ markdownCallout: { tip: "Truco" } }}>
      <MarkdownCallout kind="tip" labels={{ tip: "Pista" }}>
        x
      </MarkdownCallout>
    </LabelsProvider>,
  );
  assert.match(own, /<span>Pista<\/span><\/p>/);
  // A document written for Radiant says "key-idea"; it still lands on a kind with a tone and a title.
  const alias = renderToStaticMarkup(
    <MarkdownCallout kind={"key-idea" as never}>x</MarkdownCallout>,
  );
  assert.match(alias, /data-kind="summary"/);
});

test("a callout is an aside, takes the caller's role and props, and has no body without children", () => {
  const html = renderToStaticMarkup(
    <MarkdownCallout aria-labelledby="own-title" className="extra" data-testid="t" id="plate" kind="example" role="region">
      {null}
    </MarkdownCallout>,
  );
  assert.match(html, /^<aside /);
  for (const attribute of ['aria-labelledby="own-title"', 'class="fui-callout extra"', 'data-kind="example"', 'data-testid="t"', 'id="plate"', 'role="region"']) assert.ok(html.slice(0, html.indexOf(">")) .includes(attribute), attribute);
  assert.doesNotMatch(html, /fui-callout-body/);
});

test("a title of its own decides the direction of its row, so the mark moves with it", () => {
  const html = renderToStaticMarkup(
    <MarkdownCallout kind="tip" title="نصيحة">
      x
    </MarkdownCallout>,
  );
  assert.match(html, /<p class="fui-callout-title" dir="auto"/);
});

// --- EditableMessage -------------------------------------------------------------------------------------------------

test("the editor is a form with a named field, the two keys and a hint that says why it cannot be sent yet", () => {
  const html = renderToStaticMarkup(<EditableMessage onCancel={() => {}} onSubmit={() => {}} value="Ship the invoice." />);
  assert.match(html, /^<form class="fui-editable-message" data-slot="editable-message">/);
  assert.match(html, /<textarea [^>]*aria-label="Edit message"[^>]*dir="auto"/);
  const describedBy = /aria-describedby="([^"]+)"/.exec(html)![1]!;
  assert.match(html, new RegExp(`<p class="fui-editable-message-hint" id="${describedBy}">Change the message to send it\\.</p>`));
  assert.match(html, /<button type="button"[^>]*class="fui-button">Cancel<\/button>/);
  // The key that cannot send is drawn off and is still a key: it can hold the focus, and the hint is the reason.
  const send = /<button type="submit"[^>]*>Save and send<\/button>/.exec(html)![0];
  assert.match(send, /aria-disabled="true"/);
  assert.match(send, /data-disabled=""/);
  assert.doesNotMatch(send, / disabled=""/);
});

test("an empty draft says so, a host's hint comes first, and pending says it is sending", () => {
  const empty = renderToStaticMarkup(
    <EditableMessage hint="Sending this replaces what came after it." onCancel={() => {}} onSubmit={() => {}} value="   " />,
  );
  assert.match(empty, />Sending this replaces what came after it\. Type a message to send\.<\/p>/);
  const pending = renderToStaticMarkup(<EditableMessage onCancel={() => {}} onSubmit={() => {}} pending value="Ship it." />);
  assert.match(pending, /aria-busy="true"/);
  assert.match(pending, /<textarea [^>]*readOnly=""/);
  assert.match(pending, />Sending your message\.<\/p>/);
  assert.match(pending, /<button type="submit"[^>]*data-loading="true"/);
});

test("no consequence sentence is written in by default, and every word is a prop", () => {
  const plain = renderToStaticMarkup(<EditableMessage onCancel={() => {}} onSubmit={() => {}} value="Ship it." />);
  assert.doesNotMatch(plain, /replaces what came after/i);
  const own = renderToStaticMarkup(
    <EditableMessage cancelLabel="Descartar" hint="Reemplaza lo que vino después." label="Mensaje" maxLength={280} onCancel={() => {}} onSubmit={() => {}} value="Ship it." submitLabel="Guardar y enviar" />,
  );
  assert.match(own, /aria-label="Mensaje"/);
  assert.match(own, /maxLength="280"/);
  assert.match(own, />Guardar y enviar<\/button>/);
  assert.match(own, />Descartar<\/button>/);
  assert.match(own, />Reemplaza lo que vino después\. Change the message to send it\.<\/p>/);
  const own2 = renderToStaticMarkup(
    <EditableMessage labels={{ unchanged: "Cambia el mensaje para enviarlo." }} onCancel={() => {}} onSubmit={() => {}} value="Ship it." />,
  );
  assert.match(own2, />Cambia el mensaje para enviarlo\.<\/p>/);
});

test("a hint can be more than a string, and every word of the editor can come from the provider", () => {
  const html = renderToStaticMarkup(
    <LabelsProvider labels={{ editableMessage: { label: "Editar", submit: "Enviar", cancel: "Dejarlo" }, messageActions: { edit: "Editar el mensaje" } }}>
      <EditableMessage hint={<a href="/plan">What it costs</a>} onCancel={() => {}} onSubmit={() => {}} value="Ship it." />
      <EditMessageAction />
    </LabelsProvider>,
  );
  assert.match(html, /<a href="\/plan">What it costs<\/a> Change the message to send it\.<\/p>/);
  assert.match(html, /<textarea [^>]*aria-label="Editar"/);
  assert.match(html, />Dejarlo<\/button>/);
  assert.match(html, />Enviar<\/button>/);
  assert.match(html, /<button[^>]*aria-label="Editar el mensaje"/);
});

test("a send that was refused says why beside a mark, on no plate", () => {
  const html = renderToStaticMarkup(<EditableMessage error="The thread is read only." onCancel={() => {}} onSubmit={() => {}} value="Ship it." />);
  assert.match(html, /<p class="fui-message-failure" role="alert"><svg aria-hidden="true"[^>]*>.*?<\/svg><span>The thread is read only\.<\/span><\/p>/);
});

test("the edit key of an action row is a message action with a pencil and a name", () => {
  const html = renderToStaticMarkup(
    <MessageActions>
      <EditMessageAction onClick={() => {}} />
    </MessageActions>,
  );
  assert.match(html, /class="fui-message-actions"/);
  assert.match(html, /aria-label="Edit"/);
  assert.match(html, /<svg aria-hidden="true"[^>]*><path d="M21\.174 6\.812a1 1 0 0 0-3\.986-3\.987L3\.842 16\.174/);
});

// --- MessageTimestamp -------------------------------------------------------------------------------------------------

test("the ready-made label renders exactly as it always has", () => {
  assert.equal(
    renderToStaticMarkup(<MessageTimestamp dateTime="2026-09-27T09:31:00Z" label="09:31" />),
    '<time class="fui-message-time" dateTime="2026-09-27T09:31:00Z">09:31</time>',
  );
  // With a tooltip, Base UI names the trigger with an id of its own: the rest of the markup is unchanged.
  const withDetail = renderToStaticMarkup(<MessageTimestamp className="stamp" dateTime="2026-09-27T09:31:00Z" detail="Sep 27, 2026, 9:31 AM" label="09:31" />);
  assert.match(withDetail, /^<time class="fui-message-time stamp" dateTime="2026-09-27T09:31:00Z" id="[^"]+" data-base-ui-tooltip-trigger="">09:31<\/time>$/);
});

test("a date renders through LocalTime in the reader's zone, with a hidden stand-in until the page has hydrated", () => {
  const date = "2026-09-27T09:31:00Z";
  const html = renderToStaticMarkup(<MessageTimestamp date={date} />);
  assert.match(html, /^<time data-slot="local-time" aria-hidden="true" class="fui-local-time fui-message-time" dateTime="2026-09-27T09:31:00.000Z" style="visibility:hidden">/);
  // The stand-in is the instant in UTC in English, so neither the server's zone nor its language is ever what a reader sees.
  assert.equal(html.slice(html.indexOf(">") + 1, html.lastIndexOf("</time>")), formatLocalTime(date, "message", { locale: "en", timeZone: "UTC" }));
  assert.doesNotMatch(html, /title=/);
  // A zone fixed by the host is the same text on both sides, so it is shown at once and carries the full date and time.
  const fixed = renderToStaticMarkup(<MessageTimestamp date={date} timeZone="Europe/Madrid" />);
  assert.doesNotMatch(fixed, /visibility:hidden/);
  assert.doesNotMatch(fixed, /aria-hidden/);
  assert.equal(fixed.slice(fixed.indexOf(">") + 1, fixed.lastIndexOf("</time>")), formatLocalTime(date, "message", { locale: "en", timeZone: "Europe/Madrid" }));
  assert.match(fixed, /title="[^"]*11:31[^"]*"/);
  assert.match(fixed, /sep|sept/i);
  // A format of its own, and a locale of the reader's.
  const shown = (html: string) => html.slice(html.indexOf(">") + 1, html.lastIndexOf("</time>"));
  assert.equal(shown(renderToStaticMarkup(<MessageTimestamp date={date} format="time" timeZone="Europe/Madrid" />)), formatLocalTime(date, "time", { locale: "en", timeZone: "Europe/Madrid" }));
  assert.equal(shown(renderToStaticMarkup(<MessageTimestamp date={date} format="dateTime" timeZone="Europe/Madrid" />)), formatLocalTime(date, "dateTime", { locale: "en", timeZone: "Europe/Madrid" }));
  assert.match(renderToStaticMarkup(<MessageTimestamp date={date} format="time" locale="ja-JP" timeZone="Asia/Tokyo" />), />18:31<\/time>$/);
});

test("date wins over the ready-made strings, and a value that is no date renders nothing", () => {
  const both = renderToStaticMarkup(<MessageTimestamp date="2026-09-27T09:31:00Z" dateTime="1999-01-01T00:00:00Z" format="dateTime" label="99:99" timeZone="Europe/Madrid" />);
  assert.match(both, /^{?<time data-slot="local-time" class="fui-local-time fui-message-time" dateTime="2026-09-27T09:31:00.000Z"/);
  assert.match(both, /11:31[^<]*<\/time>$/);
  assert.doesNotMatch(both, /99:99/);
  assert.equal(renderToStaticMarkup(<MessageTimestamp date="not a date" />), "");
  assert.equal(renderToStaticMarkup(<MessageTimestamp date={null} />), "");
  assert.equal(renderToStaticMarkup(<MessageTimestamp dateTime="2026-09-27T09:31:00Z" />), "");
});

// --- the stylesheet --------------------------------------------------------------------------------------------------

test("a callout is a neutral plate with its words in ink, and only its mark has a tone", () => {
  const callout = declared(styles, ".fui-callout");
  assert.equal(callout.background, "var(--fui-fill)");
  assert.equal(callout["border-radius"], "var(--fui-radius-plate)");
  assert.equal(callout.color, "var(--foreground)");
  for (const { selectors, declarations } of own)
    if (String(selectors).includes("callout")) for (const [property] of declarations) assert.doesNotMatch(property, /^border(?!-radius)/, `a callout has no edge and no side bar: ${selectors}`);
  assert.equal(declared(styles, ".fui-callout-icon").color, "var(--fui-callout-ink)");
  assert.equal(declared(styles, ".fui-callout-title").color, undefined);
});

test("the nine kinds share five tones, and a note, an example and a question stay muted", () => {
  const tones = { warning: "warning", caution: "danger", tip: "success", summary: "success", important: "info", definition: "info" };
  for (const [kind, tone] of Object.entries(tones)) assert.deepEqual(declared(styles, `.fui-callout[data-kind="${kind}"]`), { "--fui-callout-ink": `var(--fui-${tone}-ink)` }, kind);
  for (const kind of ["note", "example", "question"]) assert.ok(!own.some(({ selectors }) => String(selectors).includes(`data-kind="${kind}"`)), kind);
  assert.equal(declared(styles, ".fui-callout")["--fui-callout-ink"], "var(--muted-foreground)");
});

test("the words inside a callout keep the answer's type, and its rhythm is a quote's in an answer too", () => {
  assert.deepEqual(declared(styles, ".fui-callout-body > * + *"), { "margin-block-start": "var(--fui-space-2)" });
  // In an answer the paragraph rule of the utilities layer would undo it, so the answer says it again there.
  assert.equal(declared(styles, ".fui-markdown :is(blockquote, .fui-callout-body) > :nth-child(n + 2)")["margin-top"], "var(--fui-space-2)");
  assert.doesNotMatch(String(Object.keys(declared(styles, ".fui-callout-body"))), /list-style|font|color/);
});

test("the editor is the composer's plate where the bubble was, with the first word where it was", () => {
  const editor = declared(styles, ".fui-editable-message");
  assert.equal(editor["inline-size"], "min(100%, 36rem)");
  assert.equal(editor["margin-inline-start"], "auto");
  const composer = declared(styles, ".fui-composer");
  for (const property of ["border", "border-radius", "background", "transition"]) assert.equal(editor[property], composer[property], property);
  // Its padding and its edge together are the bubble's padding.
  const bubble = declared(styles, '.fui-chat-message[data-role="user"] > .fui-chat-message-body');
  assert.equal(bubble.padding, "var(--fui-space-2) var(--fui-space-4)");
  assert.equal(bubble["max-inline-size"], "min(85%, 36rem)");
  assert.equal(declared(styles, ".fui-editable-message > .fui-composer-input").padding, "calc(var(--fui-space-2) - 1px) calc(var(--fui-space-4) - 1px) var(--fui-space-2)");
  // As in the composer, only the edge answers the focus.
  const focus = ":has(> .fui-composer-input:focus-visible)";
  assert.deepEqual(declared(styles, `.fui-editable-message${focus}`), { "border-color": "var(--fui-focus)" });
  assert.deepEqual(declared(styles, `.fui-editable-message${focus}`, "(forced-colors: active)"), { outline: "2px solid Highlight", "outline-offset": "2px" });
});

test("in forced colors a callout has an edge and its mark is ink; on paper an editor keeps its words and loses its keys", () => {
  const forced = (selector: string) => declared(styles, selector, "(forced-colors: active)");
  assert.deepEqual(forced(".fui-callout"), { outline: "1px solid", "outline-offset": "-1px" });
  assert.deepEqual(forced(".fui-callout-icon"), { color: "inherit" });
  const print = (selector: string) => declared(styles, selector, "@media print");
  assert.equal(print(".fui-callout")["break-inside"], "avoid");
  assert.equal(print(".fui-callout").background, "none");
  assert.equal(print(".fui-editable-message-bar").display, "none");
});

test("both pieces are logical, on the grid, and move only through the motion tokens", () => {
  for (const { selectors, declarations } of own) {
    for (const [property, value] of declarations) {
      assert.doesNotMatch(`${property}: ${value}`, /^(?:(?:padding|margin|border)-)?(?:left|right):|^text-align: (?:left|right)$/, String(selectors));
      if (property === "transition") for (const part of value.split(",")) assert.match(part, /var\(--fui-duration(?:-fast|-slow)?\)/, String(selectors));
    }
  }
  // The field does not zoom under a thumb.
  assert.equal(declared(styles, ".fui-composer-input", "(max-width: 767px), (pointer: coarse)")["font-size"], "1rem");
});
