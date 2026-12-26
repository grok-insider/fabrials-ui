import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ChatComposer,
  ChatMessage,
  Conversation,
  ConversationCheckpoints,
  ConversationContent,
  ConversationEmpty,
  ConversationFooter,
  ConversationScrollButton,
  CopyMessageAction,
  EditMessageAction,
  MessageActions,
  MessageTimestamp,
  SuggestionChips,
  useConversation,
} from "@fabrials/ai-ui";
import { DirectionProvider } from "@fabrials/ui";
import { Block, Page } from "./story-frame";
import { PHOTOS } from "./media-fixtures";

// A conversation in fixed states, for the visual suite: no timers, no network, and a thread long enough to scroll. The
// streaming states are in `Tests/Conversation › Streaming`, where a test drives the growth.

type Turn = { id: string; from: "user" | "assistant"; body: ReactNode; wide?: boolean };

const Markdown = ({ children }: { children: ReactNode }) => <div className="fui-markdown">{children}</div>;

const TABLE = (
  <table>
    <thead>
      <tr>
        <th scope="col">Invoice</th>
        <th scope="col">Account</th>
        <th scope="col">Due</th>
        <th scope="col">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Q3-0148</td>
        <td>North quay</td>
        <td>14 Nov</td>
        <td>1,240.00</td>
      </tr>
      <tr>
        <td>Q3-0149</td>
        <td>Orchard terrace</td>
        <td>21 Nov</td>
        <td>392.50</td>
      </tr>
      <tr>
        <td>Q3-0150</td>
        <td>Quarry lake</td>
        <td>28 Nov</td>
        <td>8,910.00</td>
      </tr>
    </tbody>
  </table>
);

const QUERY = `select account, sum(amount)
from invoices
group by account;`;

const ARABIC_ANSWER = (
  <Markdown>
    <p>
      نعم. تستخدم الواجهة خصائص منطقية، فينقلب العمود إلى الجهة الأخرى وحده. أما الشيفرة والأرقام وعناوين المواقع فتبقى من
      اليسار إلى اليمين، لأنها ليست جملة.
    </p>
    <ul>
      <li>الهوامش والحشو تتبع بداية السطر لا يساره.</li>
      <li>الشريط الجانبي يقف عند الحافة اليمنى في هذه الصفحة.</li>
      <li>الاقتباس يبقى في اتجاهه الأصلي داخل الفقرة.</li>
    </ul>
  </Markdown>
);

const ENGLISH: Turn[] = [
  { id: "turn-1", from: "user", body: "Which layers does the cascade use, and in what order?" },
  {
    id: "turn-2",
    from: "assistant",
    body: (
      <Markdown>
        <p>
          Three, and the order is the point: base, then components, then utilities. A product adds its own sheet as a fourth
          layer above them, so nothing the system ships is overridden by accident.
        </p>
      </Markdown>
    ),
  },
  { id: "turn-3", from: "user", body: "Where do the tokens live?" },
  {
    id: "turn-4",
    from: "assistant",
    body: (
      <Markdown>
        <p>In the base layer, as custom properties on the root:</p>
        <ul>
          <li>a theme overrides them on an element, and everything under it follows;</li>
          <li>components read them and never write a literal colour;</li>
          <li>a product that retints one token moves every piece at once.</li>
        </ul>
      </Markdown>
    ),
  },
  { id: "turn-5", from: "user", body: "Show me the invoice table and the query behind it." },
  {
    id: "turn-6",
    from: "assistant",
    body: (
      <Markdown>
        <p>November, by account, highest first. The table takes the whole column; prose does not.</p>
        {TABLE}
        <p>The query that fills it:</p>
        <pre>
          <code>{QUERY}</code>
        </pre>
      </Markdown>
    ),
    wide: true,
  },
  { id: "turn-7", from: "user", body: <span lang="ar">وهل يعمل ذلك في صفحة من اليمين إلى اليسار؟</span> },
  {
    id: "turn-8",
    from: "assistant",
    body: (
      <div dir="rtl" lang="ar">
        {ARABIC_ANSWER}
      </div>
    ),
  },
  { id: "turn-9", from: "user", body: "One more thing: what about the reading measure?" },
  {
    id: "turn-10",
    from: "assistant",
    body: (
      <Markdown>
        <p>
          Prose stops at 52rem, and a table, code or a figure takes the whole column. A reader asked for prose, not for a
          wall.
        </p>
        <figure data-wide>
          <img
            alt="A harbour at dusk under a pale sun"
            height={1500}
            src={PHOTOS[0]!.src}
            style={{ aspectRatio: "3 / 2", blockSize: "auto", inlineSize: "100%", maxInlineSize: "32rem", objectFit: "cover" }}
            width={2400}
          />
          <figcaption>A harbour at dusk. A figure takes the measure away.</figcaption>
        </figure>
      </Markdown>
    ),
    wide: true,
  },
  { id: "turn-11", from: "user", body: "Thanks, that clears it up." },
  {
    id: "turn-12",
    from: "assistant",
    body: (
      <Markdown>
        <p>Any time. The migration note lists what a product can delete once it adopts this.</p>
      </Markdown>
    ),
  },
];

/** A question and its answer: prose, which keeps its measure, and a table and code, which take the column. */
const MEASURE: Turn[] = [
  { id: "m-1", from: "user", body: "Which layers does the cascade use, and what did November cost?" },
  {
    id: "m-2",
    from: "assistant",
    body: (
      <Markdown>
        <p>
          Three, and the order is the point: base, then components, then utilities. A product adds its own sheet as a fourth
          layer above them, so nothing the system ships is overridden by accident, and a token that is set on an element is
          followed by everything under it.
        </p>
        {TABLE}
        <pre>
          <code>{QUERY}</code>
        </pre>
      </Markdown>
    ),
  },
];

const ARABIC: Turn[] = [
  { id: "ar-1", from: "user", body: <span lang="ar">ما ترتيب الطبقات في مكتبة المكوّنات؟</span> },
  {
    id: "ar-2",
    from: "assistant",
    body: (
      <div dir="rtl" lang="ar">
        {ARABIC_ANSWER}
      </div>
    ),
  },
  { id: "ar-3", from: "user", body: <span lang="ar">وهل تنقلب الأيقونات أيضًا؟</span> },
  {
    id: "ar-4",
    from: "assistant",
    body: (
      <div dir="rtl" lang="ar">
        <Markdown>
          <p>تنقلب التي لها اتجاه، مثل أسهم التالي والسابق، وتبقى التي لها معنى ثابت مثل علامة التشغيل.</p>
        </Markdown>
      </div>
    ),
  },
  { id: "ar-5", from: "user", body: <span lang="ar">شكرًا، هذا واضح.</span> },
  {
    id: "ar-6",
    from: "assistant",
    body: (
      <div dir="rtl" lang="ar">
        <Markdown>
          <p>العفو. الجدول أدناه يحفظ الاتجاه الأصلي داخل جملة عربية.</p>
        </Markdown>
      </div>
    ),
  },
];

/** The keys under a message, as a product has them: they wait in the gap for a pointer, and the last answer keeps its own. */
function Keys({ from }: { from: Turn["from"] }) {
  return (
    <MessageActions>
      <CopyMessageAction text="The words of the message." />
      {from === "user" ? <EditMessageAction /> : null}
      <MessageTimestamp dateTime="2026-11-10T09:31:00Z" label="09:31" />
    </MessageActions>
  );
}

function Thread({ turns, dir, idPrefix = "" }: { turns: Turn[]; dir?: "rtl"; idPrefix?: string }) {
  return (
    <>
      {turns.map((turn, index) => (
        <ChatMessage
          actions={<Keys from={turn.from} />}
          from={turn.from}
          id={`${idPrefix}${turn.id}`}
          key={turn.id}
          pinActions={index === turns.length - 1}
        >
          {dir === "rtl" ? <div dir="rtl">{turn.body}</div> : turn.body}
        </ChatMessage>
      ))}
    </>
  );
}

/** The page a conversation fills, cut to `width` and `height`. */
function Stage({ width, height, dir, children }: { width?: number; height: number; dir?: "rtl"; children: ReactNode }) {
  return (
    <div
      dir={dir}
      style={{
        blockSize: `${height}px`,
        maxInlineSize: width ? `${width}px` : undefined,
        overflow: "hidden",
        border: "1px solid var(--border)",
        borderRadius: "var(--fui-radius-lg)",
        background: "var(--background)",
      }}
    >
      <DirectionProvider direction={dir ?? "ltr"}>{children}</DirectionProvider>
    </div>
  );
}

/** A thread that fills its page, with the composer docked at its end. */
function Board({
  turns,
  height = 420,
  width,
  measure = false,
  align,
  dir,
  unread,
  scrollTo,
  idPrefix = "",
}: {
  turns: Turn[];
  height?: number;
  width?: number;
  measure?: boolean;
  align?: "start" | "center";
  dir?: "rtl";
  unread?: number;
  scrollTo?: string;
  idPrefix?: string;
}) {
  return (
    <Stage dir={dir} height={height} width={width}>
      <Conversation>
        <ConversationContent align={align} measure={measure}>
          <Thread dir={dir} idPrefix={idPrefix} turns={turns} />
        </ConversationContent>
        {scrollTo ? <ScrolledAway to={scrollTo} /> : null}
        {turns.length > 2 ? <ConversationCheckpoints /> : null}
        <ConversationScrollButton unread={unread} />
        <ConversationFooter>
          <ChatComposer onSubmit={() => {}} placeholder={dir === "rtl" ? "اكتب رسالة" : "Message"} />
        </ConversationFooter>
      </Conversation>
    </Stage>
  );
}

/** A conversation before and after its first message, typed or pressed. */
function First() {
  const [asked, setAsked] = useState<string[]>([]);
  const ask = (text: string) => setAsked((questions) => [...questions, text]);
  return (
    <Stage height={400}>
      <Conversation stickKey={asked.length}>
        <ConversationContent align="center" measure>
          {asked.length ? (
            asked.map((question, index) => (
              <Fragment key={index}>
                <ChatMessage from="user">{question}</ChatMessage>
                <ChatMessage from="assistant">Two invoices are due this week, both of North quay, and none is late.</ChatMessage>
              </Fragment>
            ))
          ) : (
            <ConversationEmpty description="It reads your invoices and changes nothing." title="Ask about November">
              <SuggestionChips
                items={[
                  { id: "due", label: "What is due this week?" },
                  { id: "late", label: "Who pays late?" },
                  { id: "sum", label: "Sum November by account" },
                ]}
                label="Suggestions"
                onSelect={(item) => ask(item.label)}
              />
            </ConversationEmpty>
          )}
        </ConversationContent>
        <ConversationFooter>
          <ChatComposer onSubmit={ask} placeholder="Ask anything" />
        </ConversationFooter>
      </Conversation>
    </Stage>
  );
}

/** Opens scrolled away from the end, through the public API, so the key that goes back is in the picture. */
function ScrolledAway({ to }: { to: string }) {
  const { scrollToMessage } = useConversation();
  useEffect(() => {
    scrollToMessage(to, { behavior: "instant" });
  }, [scrollToMessage, to]);
  return null;
}

function Bench() {
  return (
    <Page
      description="A log that follows the end while an answer arrives, lets go when the reader scrolls away, keeps a rail of their messages and the measure for prose."
      title="Conversation"
    >
      <Block
        title="Twelve turns"
        description="Opens at the latest message. A question is nearer to its answer than one turn is to the next, the rail on the end side lists the reader's own messages, and the composer keeps the edges of the words."
      >
        <Board height={560} turns={ENGLISH} />
      </Block>
      <Block
        title="The way back"
        description="The reader went up: the key over the composer counts what arrived meanwhile, and the rail says which message they are on."
      >
        <Board idPrefix="away-" scrollTo="away-turn-9" turns={ENGLISH} unread={3} />
      </Block>
      <Block title="The measure on" description="Prose keeps to 52rem, and a table and code take the column.">
        <Board height={480} measure turns={MEASURE} width={1100} />
      </Block>
      <Block title="The measure off" description="The default: an answer is as wide as its column.">
        <Board height={480} idPrefix="off-" turns={MEASURE} width={1100} />
      </Block>
      <Block title="A thread that fits" description="Two turns in a short frame: nothing overflows, so the log is not a tab stop and there is no rail.">
        <Stage height={220} width={520}>
          <Conversation>
            <ConversationContent>
              <ChatMessage from="user" id="fit-1">
                Just one question.
              </ChatMessage>
              <ChatMessage from="assistant" id="fit-2">
                <Markdown>
                  <p>And one answer, short enough to stay in view.</p>
                </Markdown>
              </ChatMessage>
            </ConversationContent>
            <ConversationCheckpoints />
          </Conversation>
        </Stage>
      </Block>
      <Block title="Nothing yet" description="What a conversation shows before its first message, with the composer ready.">
        <Stage height={280} width={520}>
          <Conversation>
            <ConversationEmpty description="Ask about the billing schema, or paste an invoice." />
            <ConversationFooter>
              <ChatComposer onSubmit={() => {}} placeholder="Ask anything" />
            </ConversationFooter>
          </Conversation>
        </Stage>
      </Block>
      <Block title="Right to left" description="The rail moves to the left edge, the composer runs the other way, and code inside an answer keeps its own direction.">
        <Board dir="rtl" height={380} idPrefix="ar-" turns={ARABIC} width={700} />
      </Block>
      <Block title="Centred" description="For a product that centres its chat: the column and the composer keep the same 52rem.">
        <Board align="center" height={420} idPrefix="centre-" measure turns={ENGLISH.slice(0, 4)} />
      </Block>
      <Block
        title="Nothing yet, with suggestions"
        description="A first question to press. It stands in the log, so the composer has its place before the first message."
      >
        <First />
      </Block>
    </Page>
  );
}

const meta = {
  title: "Tests/Conversation",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pieces: Story = { name: "Conversation", render: () => <Bench /> };

const STREAM_CHUNKS = [
  "The table is written by the migration, ",
  "and the answer arrives a few words at a time. ",
  "Each arrival is growth in the same message, ",
  "so the view stays at the end without being told to. ",
  "When it stops, the caret stops with it and the composer goes quiet.",
];

const STREAM_START = (
  <>
    <p>Here is the shape of it:</p>
    <ul>
      <li>the log follows the end;</li>
      <li>it lets go the moment you scroll away;</li>
      <li>and it comes back when you ask.</li>
    </ul>
    <p>
      A long answer follows, to have something to scroll past. The end of it is written a chunk at a time by the buttons
      beside this frame.
    </p>
  </>
);

function LateImage({ src, alt }: { src: string; alt: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 150);
    return () => window.clearTimeout(timer);
  }, []);
  if (!ready) return null;
  return <img alt={alt} src={src} style={{ inlineSize: "100%", blockSize: "auto", borderRadius: "var(--fui-radius-md)" }} />;
}

/** The pieces a test drives: text appended every 50 ms, a picture that loads late, and a message sent. */
function StreamingBench() {
  const [chunks, setChunks] = useState(0);
  const [repeat, setRepeat] = useState(0);
  const [lateImage, setLateImage] = useState(false);
  const [sent, setSent] = useState(0);
  const [stick, setStick] = useState(0);
  const timer = useRef<number | null>(null);
  const streaming = chunks > 0;

  useEffect(() => {
    if (chunks === 0) return;
    if (chunks >= STREAM_CHUNKS.length) return;
    timer.current = window.setTimeout(() => setChunks((count) => count + 1), 50);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [chunks]);

  const text = STREAM_CHUNKS.slice(0, chunks).join("");

  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--fui-space-2)" }}>
        <button
          data-testid="stream-replay"
          onClick={() => {
            setRepeat((count) => count + 1);
            setChunks(1);
          }}
          type="button"
        >
          Stream an answer
        </button>
        <button data-testid="late-image" onClick={() => setLateImage(true)} type="button">
          Load an image above
        </button>
        <button
          data-testid="send"
          onClick={() => {
            setSent((count) => count + 1);
            setStick((count) => count + 1);
          }}
          type="button"
        >
          Send a message
        </button>
      </div>
      <Stage height={440}>
        <Conversation stickKey={stick}>
          <ConversationContent>
            <ChatMessage from="user" id="stream-question">
              How does the lock work?
            </ChatMessage>
            <ChatMessage from="assistant" id="stream-answer-above">
              <Markdown>
                <p>It watches its own content instead of a timer: any growth while it holds the end is followed.</p>
                <div data-testid="late-slot">{lateImage ? <LateImage alt="Orchard terraces on the north side" src={PHOTOS[1]!.src} /> : null}</div>
              </Markdown>
            </ChatMessage>
            <ChatMessage from="user" id="stream-question-2">
              And when I scroll up?
            </ChatMessage>
            <ChatMessage from="assistant" id="stream-answer">
              <Markdown>
                {STREAM_START}
                {chunks > 0 ? (
                  <>
                    <p data-testid="stream-text">{text}</p>
                    <p>
                      A further paragraph, so that what arrives pushes the end far enough to be measured, not just a line
                      inside the same box.
                    </p>
                  </>
                ) : null}
              </Markdown>
            </ChatMessage>
            {Array.from({ length: sent }, (_, index) => (
              <ChatMessage from="user" id={`sent-${index + 1}`} key={`sent-${index + 1}`}>
                Sent message {index + 1}
              </ChatMessage>
            ))}
            <ChatMessage from="assistant" id="stream-tail">
              <Markdown>
                <p>
                  The tail of the thread, so that the end is a sentence rather than a picture, and the last turn of the
                  frame is an answer.
                </p>
              </Markdown>
            </ChatMessage>
          </ConversationContent>
          <ConversationCheckpoints />
          <ConversationScrollButton />
          <ConversationFooter>
            <ChatComposer onSubmit={() => {}} placeholder="Message" />
          </ConversationFooter>
        </Conversation>
      </Stage>
      <p data-testid="stream-state" style={{ color: "var(--muted-foreground)", font: "inherit" }}>
        {streaming ? `streaming ${chunks} of ${STREAM_CHUNKS.length}` : "idle"}, {repeat} runs, {sent} sent, late image{" "}
        {lateImage ? "in" : "out"}
      </p>
    </div>
  );
}

const EARLIER = 20;
const REPLY = Array.from(
  { length: 24 },
  (_, line) => `Line ${line + 1} of an answer that grows down the screen, a sentence at a time, while its question stays where it is.`,
);

/** Earlier turns that load above the reader, and a question whose answer fills the screen under it. */
function TurnsBench() {
  const [first, setFirst] = useState(EARLIER);
  const [asked, setAsked] = useState(0);
  const [lines, setLines] = useState(0);
  useEffect(() => {
    if (!asked || lines >= REPLY.length) return;
    const timer = window.setTimeout(() => setLines((count) => count + 1), 50);
    return () => window.clearTimeout(timer);
  }, [asked, lines]);
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-6)" }}>
      <div style={{ display: "grid", gap: "var(--fui-space-3)" }}>
        <button data-testid="load-earlier" onClick={() => setFirst(0)} style={{ justifySelf: "start" }} type="button">
          Load twenty earlier turns
        </button>
        <Stage height={400} width={720}>
          <Conversation>
            <ConversationContent>
              {Array.from({ length: 40 - first }, (_, index) => first + index).map((turn) => (
                <ChatMessage from={turn % 2 ? "assistant" : "user"} id={`earlier-${turn}`} key={turn}>
                  Turn {turn + 1}. The words of a turn that is long enough to take a line or two of the column it is read in.
                </ChatMessage>
              ))}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>
        </Stage>
      </div>
      <div style={{ display: "grid", gap: "var(--fui-space-3)" }}>
        <button
          data-testid="ask"
          onClick={() => {
            setAsked((count) => count + 1);
            setLines(0);
          }}
          style={{ justifySelf: "start" }}
          type="button"
        >
          Ask a question
        </button>
        <Stage height={440} width={720}>
          <Conversation stickKey={asked} turnAnchor="start">
            <ConversationContent>
              <Thread idPrefix="before-" turns={ENGLISH.slice(0, 4)} />
              {asked ? (
                <>
                  {/* Drawn at once, and again under the key that its server gives it. */}
                  <ChatMessage from="user" id={`asked-${asked}`} key={lines < 6 ? "sending" : `asked-${asked}`}>
                    Question {asked}: how does a long answer read?
                  </ChatMessage>
                  <ChatMessage from="assistant" key={`answer-${asked}`} streaming={lines < REPLY.length}>
                    <Markdown>
                      {REPLY.slice(0, lines).map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </Markdown>
                  </ChatMessage>
                </>
              ) : null}
            </ConversationContent>
            <ConversationScrollButton />
            <ConversationFooter>
              <ChatComposer onSubmit={() => {}} placeholder="Message" />
            </ConversationFooter>
          </Conversation>
        </Stage>
        <p data-testid="reply" style={{ color: "var(--muted-foreground)", font: "inherit" }}>
          {lines} of {REPLY.length} lines
        </p>
      </div>
    </div>
  );
}

export const Turns: Story = {
  name: "Turns",
  render: () => (
    <Page description="Where the reader is when turns are added above them, and where a question goes with turnAnchor." title="Conversation, turns">
      <Block
        title="A test drives it"
        description="Scroll the first log to the top and load twenty turns: nothing moves. Ask in the second: the question goes near the top and its answer fills the screen under it."
      >
        <TurnsBench />
      </Block>
    </Page>
  ),
};

export const Streaming: Story = {
  name: "Streaming",
  render: () => (
    <Page description="Content that keeps arriving, a picture that loads late, and a message sent while the reader is away." title="Conversation, streaming">
      <Block title="A test drives it" description="Buttons append a chunk every 50 ms, add a picture above the fold, and send a message that locks the end again.">
        <StreamingBench />
      </Block>
    </Page>
  ),
};
