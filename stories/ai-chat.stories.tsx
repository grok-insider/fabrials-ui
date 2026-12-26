import { useState, type CSSProperties, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ActivityDisclosure,
  AttachmentChip,
  Attachments,
  ChatComposer,
  ChatMessage,
  CitationChip,
  CitationProvider,
  CodeBlock,
  ComposerButton,
  ComposerToggle,
  CopyMessageAction,
  MessageAction,
  MessageActions,
  MessageTimestamp,
  ReasoningDisclosure,
  SearchStepsDisclosure,
  Sources,
  VoiceInputButton,
  type AttachmentItem,
  type CitationSource,
  type LinkPreviewLoader,
  type SearchStep,
} from "@fabrials/ai-ui";
import "@fabrials/ai-ui/styles.css";
import { stillRecorder } from "./sound-fixtures";

const meta = { title: "Tests/AI chat", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden fill="none" height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="16">
      <path d={d} />
    </svg>
  );
}

const pencil = "M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z";
const retry = "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5";
const terminal = "m4 17 6-6-6-6M12 19h8";
const globe = "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20";
const clip = "m21 12-9 9a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8";

const picture =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%23304a7a'/%3E%3Ccircle cx='3' cy='1' r='.6' fill='%23dfe8ff'/%3E%3C/svg%3E";

const sources: CitationSource[] = [
  { url: "https://docs.example.org/guides/cascade-layers", title: "Cascade layers in practice" },
  { url: "https://www.example.com/blog/2026/tokens", title: "2" },
  { url: "https://reference.example.net/css/color-mix", title: "color-mix() reference" },
  { url: "https://notes.example.io/", title: "A very long title about composing design tokens across products without leaking product policy into the shared layer" },
  { url: "https://archive.example.dev/posts/field-sizing" },
];

const steps: SearchStep[] = [
  {
    type: "search",
    query: "css cascade layers component libraries",
    sources: [
      "https://developer.example.org/docs/css/cascade-layers",
      "https://blog.example.com/2026/layers-in-design-systems",
      "https://www.example.net/articles/tailwind-v4-layer-order",
    ],
  },
  {
    type: "search",
    query: "color-mix oklab browser support 2026",
    sources: ["https://caniuse.example.com/css-color-mix", "https://developer.example.org/docs/css/color-mix"],
  },
  { type: "open_page", url: "https://docs.example.org/guides/cascade-layers" },
];

const tsCode = `type Theme = "light" | "dark";

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  return { theme, appliedAt: Date.now() };
}`;

const longLine = `const endpoint = "https://api.example.test/v1/really/long/path/segment/that/keeps/going/and/going/until/it/scrolls/horizontally?with=query&and=more";`;

const syncCode = `export async function syncMailbox(id: string) {
  const response = await fetch(url);
  const response = await withRetry(() => fetch(url), { attempts: 5 });
  if (!response.ok) throw new SyncError(response.status); // keep the status
  return response.json() as Promise<Headers[]>;
}`;

const pythonCode = `@retry(attempts=5)
def sync_mailbox(mailbox_id: str) -> int:
    # Headers only: bodies arrive when a message is opened.
    return len(fetch_headers(mailbox_id, since=None))`;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="catalogue-stack" style={{ marginBottom: "2.5rem" }}>
      <h2 style={{ margin: 0, fontSize: "var(--fui-text-md)" }}>{title}</h2>
      {children}
    </section>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return <main className="catalogue" style={{ maxWidth: "48rem" }}>{children}</main>;
}

function MarkdownDemo() {
  return (
    <div className="fui-markdown">
      <h2>Layered styles</h2>
      <p>
        Shared components live in the <code>components</code> layer
        <CitationChip href={sources[0]!.url} number={1} /> and hosts override after them
        <CitationChip href={sources[2]!.url} number={3} />. Read the <a href="https://example.com">design notes</a>.
      </p>
      <ol>
        <li>Import tokens once.</li>
        <li>
          Import component styles.
          <ul>
            <li>Nested items keep their own markers.</li>
          </ul>
        </li>
      </ol>
      <blockquote>
        <p>Color always has a text or symbol companion.</p>
      </blockquote>
      <CodeBlock
        addedLines={[3]}
        code={syncCode}
        download
        filename="sync.ts"
        highlightLines={[4]}
        highlightWords={["response"]}
        language="ts"
        lineNumbers
        removedLines={[2]}
      />
      <ul>
        <li>
          <label>
            <input checked disabled readOnly type="checkbox" /> Retry on 429 and 503
          </label>
        </li>
        <li>
          <label>
            <input disabled readOnly type="checkbox" /> Log the attempt count
          </label>
        </li>
      </ul>
      <p>
        Press <kbd>Ctrl</kbd> <kbd>Enter</kbd> to sync again; search the logs for <mark>retry</mark>. The <del>--legacy</del> flag is
        gone
        <sup>
          <a aria-describedby="markdown-notes-label" data-footnote-ref href="#markdown-note-1" id="markdown-ref-1">
            1
          </a>
        </sup>
        .
      </p>
      <CodeBlock code={pythonCode} language="py" />
      <details>
        <summary>Why bodies are lazy</summary>
        <p>Headers are enough to list and sort a mailbox; a body is fetched when a message is opened.</p>
      </details>
      <CodeBlock code={tsCode} download language="ts" lineNumbers>
        <span><span className="fui-token-keyword">type</span> <span className="fui-token-type">Theme</span> <span className="fui-token-punctuation">=</span> <span className="fui-token-string">&quot;light&quot;</span> <span className="fui-token-punctuation">|</span> <span className="fui-token-string">&quot;dark&quot;</span><span className="fui-token-punctuation">;</span></span>
        <span />
        <span><span className="fui-token-keyword">export function</span> <span className="fui-token-function">applyTheme</span><span className="fui-token-punctuation">(</span>theme<span className="fui-token-punctuation">:</span> <span className="fui-token-type">Theme</span><span className="fui-token-punctuation">) {"{"}</span></span>
        <span>  <span className="fui-token-comment">{"// toggles the root class"}</span></span>
        <span>  document.documentElement.classList.<span className="fui-token-function">toggle</span>(<span className="fui-token-string">&quot;dark&quot;</span>, theme <span className="fui-token-punctuation">===</span> <span className="fui-token-string">&quot;dark&quot;</span>);</span>
        <span>  <span className="fui-token-keyword">return</span> {"{"} theme, appliedAt: <span className="fui-token-number">0</span> {"}"};</span>
        <span>{"}"}</span>
      </CodeBlock>
      <h3>Numbers</h3>
      <table>
        <thead>
          <tr><th>Surface</th><th>Width</th><th>Controls</th><th>Notes</th></tr>
        </thead>
        <tbody>
          <tr><td>Phone</td><td>390</td><td>44px</td><td>Coarse pointer targets stay large.</td></tr>
          <tr><td>Desktop</td><td>1440</td><td>40px</td><td>Actions reveal on hover and focus.</td></tr>
        </tbody>
      </table>
      <CodeBlock code={longLine} language="js" lineNumbers />
      <CodeBlock code={longLine} language="js" lineNumbers wrap />
      <pre><code>plain fenced block without a header</code></pre>
      <section data-footnotes>
        <h2 className="sr-only" id="markdown-notes-label">
          Footnotes
        </h2>
        <ol>
          <li id="markdown-note-1">
            <p>
              Removed in 0.4.{" "}
              <a aria-label="Back to reference 1" data-footnote-backref href="#markdown-ref-1">
                ↩
              </a>
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}

export const MarkdownAndCode: Story = {
  render: () => (
    <Frame>
      <CitationProvider sources={sources}>
        <MarkdownDemo />
      </CitationProvider>
    </Frame>
  ),
};

function StreamdownFixture() {
  const token = (text: string, light: string, dark: string) => (
    <span style={{ "--sdm-c": light, "--shiki-dark": dark } as CSSProperties}>{text}</span>
  );
  return (
    <div className="fui-markdown">
      <p>
        Streamdown output with <span data-streamdown="strong">data attributes</span> and{" "}
        <code data-streamdown="inline-code">inline code</code>.
      </p>
      <div data-language="py" data-streamdown="code-block">
        <div data-language="py" data-streamdown="code-block-header"><span>py</span></div>
        <div>
          <div data-streamdown="code-block-actions">
            <button aria-label="Download code" type="button"><Icon d="M12 15V3M7 10l5 5 5-5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /></button>
            <button aria-label="Copy code" type="button"><Icon d="M8 8h14v14H8zM4 16V4h12" /></button>
          </div>
        </div>
        <div data-streamdown="code-block-body">
          <pre><code>
            <span>{token("def", "#8a3ffc", "#c9a2ff")} {token("greet", "#0f62fe", "#78a9ff")}(name): </span>
            <span>    {token("return", "#8a3ffc", "#c9a2ff")} {token('f"hello {name}"', "#198038", "#6fdc8c")}</span>
          </code></pre>
        </div>
      </div>
      <div data-streamdown="table-wrapper">
        <div>
          <button aria-label="Copy table" type="button"><Icon d="M8 8h14v14H8zM4 16V4h12" /></button>
        </div>
        <div>
          <table data-streamdown="table">
            <thead data-streamdown="table-header"><tr data-streamdown="table-row"><th data-streamdown="table-header-cell">Model</th><th data-streamdown="table-header-cell">Latency</th></tr></thead>
            <tbody data-streamdown="table-body"><tr data-streamdown="table-row"><td data-streamdown="table-cell">Example A</td><td data-streamdown="table-cell">120 ms</td></tr><tr data-streamdown="table-row"><td data-streamdown="table-cell">Example B</td><td data-streamdown="table-cell">95 ms</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export const StreamdownOutput: Story = { render: () => <Frame><StreamdownFixture /></Frame> };

/** What two of the pages say of themselves; the third cannot be read. */
const readPage: LinkPreviewLoader = async (url) => {
  if (url === sources[3]!.url) throw new Error("The page did not answer");
  return url === sources[0]!.url
    ? { title: "Cascade layers in practice", description: "How a library, a bridge and a host share one cascade without a single important.", image: picture, siteName: "Example Docs" }
    : null;
};

export const CitationsAndSources: Story = {
  render: () => (
    <Frame>
      <Section title="Linked chips and cards">
        <CitationProvider sources={sources}>
          <div className="fui-markdown">
            <p>
              Hover a number to preview its source and highlight the matching card
              <CitationChip href={sources[0]!.url} number={1} />
              <CitationChip href={sources[1]!.url} number={2} />
              <CitationChip href={sources[3]!.url} number={4} />.
            </p>
          </div>
          <Sources defaultOpen sources={sources} />
        </CitationProvider>
      </Section>
      <Section title="A page that says what it is">
        <CitationProvider previewLoader={readPage} sources={sources}>
          <div className="fui-markdown">
            <p>
              The layer order decides which rule wins
              <CitationChip href={sources[0]!.url} number={1} />, and a mix is computed in its own space
              <CitationChip href={sources[2]!.url} number={3} />
              <CitationChip href={sources[3]!.url} number={4} />.
            </p>
          </div>
        </CitationProvider>
      </Section>
      <Section title="Collapsed, single source">
        <Sources sources={[sources[2]!]} />
      </Section>
      <Section title="Host favicon resolver">
        <Sources faviconUrl={() => "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%234f7cc9'/%3E%3C/svg%3E"} sources={sources.slice(0, 3)} />
      </Section>
    </Frame>
  ),
};

export const Activity: Story = {
  render: () => (
    <Frame>
      <Section title="Reasoning">
        <ReasoningDisclosure streaming>
          <div className="fui-markdown">
            <p>Comparing the two layer orders before choosing one.</p>
          </div>
        </ReasoningDisclosure>
        <ReasoningDisclosure durationSeconds={4}>
          <div className="fui-markdown">
            <p>The host imports tokens first, then shared components, then overrides.</p>
          </div>
        </ReasoningDisclosure>
        <ReasoningDisclosure defaultOpen={false} streaming />
      </Section>
      <Section title="Search">
        <SearchStepsDisclosure phase="searching" steps={steps.slice(0, 1)} />
        <SearchStepsDisclosure phase="reading" sourceCount={5} steps={steps} />
        <SearchStepsDisclosure defaultOpen phase="done" sourceCount={5} steps={steps} />
        <SearchStepsDisclosure phase="done" sourceCount={0} />
      </Section>
      <Section title="Generic">
        <ActivityDisclosure icon={<Icon d={terminal} />} label="Working it out…" live />
        <ActivityDisclosure icon={<Icon d={terminal} />} label="Ran a calculation" live={false} />
      </Section>
    </Frame>
  ),
};

const files: AttachmentItem[] = [
  { id: "1", name: "moonlight.png", mediaType: "image/png", size: 248_000, url: picture },
  { id: "2", name: "quarterly-report-with-a-very-long-filename-final-v3.pdf", mediaType: "application/pdf", size: 3_400_000 },
  { id: "3", name: "notes.md", mediaType: "text/markdown", size: 1_200, status: "uploading" },
  { id: "4", name: "interview.mov", mediaType: "video/quicktime", status: "error", error: "Larger than 50 MB" },
];

const uploads: AttachmentItem[] = [
  { id: "5", name: "budget.xlsx", mediaType: "application/vnd.ms-excel", status: "uploading", progress: 0.36 },
  { id: "6", name: "harbour.png", mediaType: "image/png", status: "uploading", progress: 0.72, url: picture },
  { id: "7", name: "orchard.png", mediaType: "image/png", status: "uploading", url: picture },
  { id: "8", name: "minutes.txt", mediaType: "text/plain", status: "uploading" },
];

function AttachmentsDemo() {
  const [items, setItems] = useState(files);
  const remove = (id: string) => setItems((current) => current.filter((item) => item.id !== id));
  return (
    <Frame>
      <Section title="Inline">
        <Attachments empty="No attachments" items={items} onRemove={remove} />
      </Section>
      <Section title="Grid">
        <Attachments items={items} onRemove={remove} variant="grid" />
      </Section>
      <Section title="List">
        <Attachments items={items} onRemove={remove} variant="list" />
      </Section>
      <Section title="On their way">
        <Attachments items={uploads} onRemove={() => {}} />
        <Attachments items={uploads} onRemove={() => {}} variant="grid" />
        <Attachments items={uploads} onRemove={() => {}} size="sm" variant="grid" />
      </Section>
      <Section title="Read-only chip">
        <AttachmentChip item={files[1]!} />
      </Section>
    </Frame>
  );
}

export const AttachmentStates: Story = { render: () => <AttachmentsDemo /> };

const VOICE_STATES = [
  stillRecorder("idle"),
  stillRecorder("requesting"),
  stillRecorder("recording"),
  stillRecorder("recorded"),
  stillRecorder("denied", { failure: { status: "denied", during: "start", cause: null } }),
];

export const VoiceInput: Story = {
  render: () => (
    <Frame>
      <Section title="States">
        <div className="catalogue-row" style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          {VOICE_STATES.map((recorder) => (
            <VoiceInputButton key={recorder.status} onRecorded={async () => ""} onTranscript={() => {}} recorder={recorder} />
          ))}
          <VoiceInputButton disabled onRecorded={async () => ""} onTranscript={() => {}} />
        </div>
      </Section>
      <Section title="Live (uses the browser microphone; the transcript is synthetic)">
        <VoiceInputButton
          maxDurationMs={10_000}
          onRecorded={async (blob) => `Recorded ${Math.round(blob.size / 1024)} KB of audio.`}
          onTranscript={() => {}}
        />
      </Section>
    </Frame>
  ),
};

function Actions({ user, latest, copy }: { user?: boolean; latest?: boolean; copy: string }) {
  return (
    <MessageActions>
      <CopyMessageAction text={copy} />
      {user ? (
        <MessageAction label="Edit">
          <Icon d={pencil} />
        </MessageAction>
      ) : null}
      {latest ? (
        <MessageAction label="Retry">
          <Icon d={retry} />
        </MessageAction>
      ) : null}
      <MessageTimestamp dateTime="2026-09-26T10:42:00Z" detail="Sep 26, 2026, 10:42" label="10:42" />
    </MessageActions>
  );
}

function Transcript() {
  return (
    <CitationProvider sources={sources.slice(0, 2)}>
      <div className="catalogue-stack" style={{ gap: "1.5rem" }}>
        <ChatMessage actions={<Actions copy="How should hosts import the shared styles?" user />} from="user">
          How should hosts import the shared styles?
        </ChatMessage>
        <ChatMessage actions={<Actions copy="Import tokens, fonts and styles once." latest />} from="assistant" pinActions>
          <SearchStepsDisclosure phase="done" sourceCount={2} steps={steps.slice(0, 2)} />
          <ReasoningDisclosure durationSeconds={3}>
            <p>Check the migration notes first.</p>
          </ReasoningDisclosure>
          <div className="fui-markdown">
            <p>
              Import tokens, fonts and styles once, in that order
              <CitationChip href={sources[0]!.url} number={1} />. Tailwind hosts add the bridge last
              <CitationChip href={sources[1]!.url} number={2} />.
            </p>
          </div>
          <Sources sources={sources.slice(0, 2)} />
        </ChatMessage>
        <ChatMessage from="user">
          {"A much longer message that wraps across several lines to show that the bubble caps its width and keeps long unbroken strings like https://example.com/a/really/long/path/that/should/wrap inside."}
        </ChatMessage>
      </div>
    </CitationProvider>
  );
}

/** An answer that arrives, before its first word and after some; one whose words fade in, so it has no caret; and what went wrong. */
function MessageStates() {
  const retryKey = (label: string) => (
    <MessageActions>
      <MessageAction label={label}>
        <Icon d={retry} />
      </MessageAction>
    </MessageActions>
  );
  return (
    <div className="catalogue-stack" style={{ gap: "1.5rem" }}>
      <ChatMessage from="assistant" streaming>
        <div className="fui-markdown" />
      </ChatMessage>
      <ChatMessage from="assistant" streaming>
        <div className="fui-markdown">
          <p>Import the tokens, the fonts and the styles once, in that order</p>
        </div>
      </ChatMessage>
      <ChatMessage caret={false} from="assistant" streaming>
        <div className="fui-markdown">
          <p>Tailwind hosts add the bridge last, so their utilities</p>
        </div>
      </ChatMessage>
      <ChatMessage actions={retryKey("Send again")} error="Not sent: the connection was lost." from="user" pinActions>
        And where does the bridge go?
      </ChatMessage>
      <ChatMessage actions={retryKey("Try again")} error="The answer stopped: the model took too long to reply." from="assistant" pinActions>
        <div className="fui-markdown">
          <p>The bridge goes after the styles, because it reads the tokens they</p>
        </div>
      </ChatMessage>
      <ChatMessage from="system">The conversation continues with another model.</ChatMessage>
    </div>
  );
}

export const Messages: Story = {
  render: () => (
    <Frame>
      <Section title="A turn">
        <Transcript />
      </Section>
      <Section title="Arriving, and what went wrong">
        <MessageStates />
      </Section>
    </Frame>
  ),
};

function ComposerDemo({ initialStatus = "ready" as const, queueWhileBusy }: { initialStatus?: "ready" | "submitting" | "streaming"; queueWhileBusy?: boolean }) {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"ready" | "submitting" | "streaming">(initialStatus);
  const [search, setSearch] = useState(true);
  const [items, setItems] = useState(files.slice(0, 2));
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="catalogue-stack">
      <ChatComposer
        attachments={items.length ? <Attachments items={items} onRemove={(id) => setItems((c) => c.filter((f) => f.id !== id))} /> : undefined}
        label="Message the assistant"
        onRemoveLastAttachment={() => setItems((c) => c.slice(0, -1))}
        onStop={() => setStatus("ready")}
        onSubmit={(text) => {
          setSent((c) => [...c, text]);
          setValue("");
          setStatus("streaming");
        }}
        onValueChange={setValue}
        placeholder="Ask anything"
        queueWhileBusy={queueWhileBusy}
        status={status}
        tools={
          <>
            <ComposerButton icon={<Icon d={clip} />} label="Attach files" onClick={() => {}} tooltip="Attach files" />
            <ComposerToggle icon={<Icon d={globe} />} label="Web search" onPressedChange={setSearch} pressed={search} tooltip={search ? "Web search on" : "Web search off"}>
              Search
            </ComposerToggle>
            <VoiceInputButton onRecorded={async () => "A dictated line."} onTranscript={setValue} />
          </>
        }
        value={value}
      />
      {sent.length ? <p className="fb-muted">Sent: {sent.join(", ")}</p> : null}
    </div>
  );
}

export const Composer: Story = {
  render: () => (
    <Frame>
      <Section title="Ready">
        <ComposerDemo />
      </Section>
      <Section title="While an answer arrives">
        <ComposerDemo initialStatus="streaming" queueWhileBusy />
        <ChatComposer label="A message that waits its turn" onStop={() => {}} onSubmit={() => {}} queueWhileBusy status="streaming" value="And the fourth quarter?" />
      </Section>
      <Section title="Being sent, and off">
        <ChatComposer label="A message on its way" onSubmit={() => {}} status="submitting" value="Compare these with last quarter" />
        <ChatComposer
          disabled
          footer="This conversation was shared with you to read."
          label="A conversation to read"
          onSubmit={() => {}}
          placeholder="You cannot write here"
          tools={
            <>
              <ComposerButton disabled icon={<Icon d={clip} />} label="Attach files" />
              <ComposerToggle disabled icon={<Icon d={globe} />} label="Web search" onPressedChange={() => {}} pressed>
                Search
              </ComposerToggle>
            </>
          }
        />
      </Section>
      <Section title="Long, with a line under it">
        <ChatComposer
          footer="What it reads goes to the model you chose."
          label="A long message"
          onSubmit={() => {}}
          tools={<ComposerButton icon={<Icon d={clip} />} label="Attach files" />}
          value={"The invoices of the last quarter are in three folders.\nCompare each one with the ledger, and list what does not match:\n\n1. the number of the invoice,\n2. the amount in both places,\n3. who approved it."}
        />
      </Section>
    </Frame>
  ),
};
