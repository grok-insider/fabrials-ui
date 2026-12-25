"use client";

// Previews of the conversation, the follow-ups, the files a composer uploads, its keys that pick a value and open a menu, reading an
// answer aloud, callouts, the pure markdown helpers, a message edited where it stands, and the accounts and usage family.
// Synthetic data only, every date fixed, and nothing runs until a person presses something. The page shows the source of a preview as
// its code, so each has only what a reader would copy.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Paperclip, Terminal } from "lucide-react";
import {
  Attachments,
  ApiKeyFields,
  BalanceCard,
  ChatComposer,
  ChatMessage,
  ComposerButton,
  ComposerMenu,
  ComposerSelect,
  ConsumptionView,
  Conversation,
  ConversationCheckpoints,
  ConversationContent,
  ConversationFooter,
  ConversationScrollButton,
  CopyMessageAction,
  EditableMessage,
  EditMessageAction,
  HostedMigration,
  LinkedAccountUsage,
  MarkdownCallout,
  MessageActions,
  MessageTimestamp,
  MigrationReviewDetails,
  PrivateHistoryView,
  ProviderCard,
  ReadAloudAction,
  RoutingExplanation,
  RoutingPolicyForm,
  SuggestionChips,
  SynchronizedAccounts,
  useAttachments,
  type ConsumptionReport,
  type CreditBalance,
  type HostedMigrationApi,
  type MigrationReview,
  type MigrationSessionView,
  type Observation,
  type PrivateRecentPage,
  type PrivateStoredObservation,
  type ProviderOutput,
  type ResetCredits,
  type SynchronizedAccount,
} from "@fabrials/ai-ui";
import { CALLOUT_KINDS, calloutOf, normalizeMath, textDirection } from "@fabrials/ai-ui/markdown";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  useReducedMotion,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

const rows = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--fui-space-2)",
} as const;
const note = { margin: 0, color: "var(--muted-foreground)" } as const;
const mono = {
  margin: 0,
  fontFamily: "var(--fui-font-label)",
  fontSize: "var(--fui-text-label)",
  color: "var(--muted-foreground)",
} as const;
const plate = {
  display: "grid",
  gap: "var(--fui-space-3)",
  padding: "var(--fui-space-4)",
  border: "1px solid var(--border)",
  borderRadius: "var(--fui-radius-lg)",
  background: "var(--card)",
} as const;

/* ---------------------------------------------------------------- the conversation */

type Turn = { id: string; from: "user" | "assistant"; body: string };

const THREAD: Turn[] = [
  { id: "t1", from: "user", body: "Which layers does the cascade use, and in what order?" },
  {
    id: "t2",
    from: "assistant",
    body: "Three: base, then components, then utilities. A product adds its own sheet above them, so nothing the system ships is overridden by accident.",
  },
  { id: "t3", from: "user", body: "Where do the tokens live?" },
  {
    id: "t4",
    from: "assistant",
    body: "In the base layer, as custom properties on the root. A theme overrides them on one element and everything under it follows.",
  },
  { id: "t5", from: "user", body: "And a table inside an answer?" },
  {
    id: "t6",
    from: "assistant",
    body: "It takes the whole column while prose keeps the reading measure, so a wide row is never squeezed into a column of words.",
  },
  { id: "t7", from: "user", body: "What happens to the rail on a phone?" },
  {
    id: "t8",
    from: "assistant",
    body: "It steps aside: below a 40rem container, and on a coarse pointer, the rail is not drawn, because its marks are too small for a finger.",
  },
];

function Answer({ children }: { children: ReactNode }) {
  return (
    <div className="fui-markdown">
      <p>{children}</p>
    </div>
  );
}

const REPLY =
  "It arrives a few words at a time, and the log stays at its end while it does. Scroll up and it lets go: a key takes you back, and says what came in meanwhile.";

function ConversationDemo() {
  const [turns, setTurns] = useState(THREAD);
  const [draft, setDraft] = useState("");
  // The words of the answer that have not arrived yet.
  const [coming, setComing] = useState<string[]>([]);

  useEffect(() => {
    if (coming.length === 0) return;
    const timer = window.setTimeout(() => {
      setTurns((list) => list.map((turn, index) => (index === list.length - 1 ? { ...turn, body: `${turn.body} ${coming[0]}`.trim() } : turn)));
      setComing(coming.slice(1));
    }, 50);
    return () => window.clearTimeout(timer);
  }, [coming]);

  const send = (body: string) => {
    const next = turns.length + 1;
    setTurns([...turns, { id: `t${next}`, from: "user", body }, { id: `t${next + 1}`, from: "assistant", body: "" }]);
    setComing(REPLY.split(" "));
    setDraft("");
  };

  return (
    <Frame width="wide">
      <div style={{ blockSize: "28rem" }}>
        <Conversation stickKey={turns.length}>
          <ConversationContent measure>
            {turns.map((turn, index) => {
              const last = index === turns.length - 1;
              const arriving = last && coming.length > 0;
              return (
                <ChatMessage
                  actions={
                    <MessageActions>
                      <CopyMessageAction text={turn.body} />
                    </MessageActions>
                  }
                  from={turn.from}
                  key={turn.id}
                  pinActions={last && !arriving}
                  streaming={arriving}
                >
                  {turn.from === "user" ? turn.body : <Answer>{turn.body}</Answer>}
                </ChatMessage>
              );
            })}
          </ConversationContent>
          <ConversationCheckpoints />
          <ConversationScrollButton />
          <ConversationFooter>
            <ChatComposer
              onStop={() => setComing([])}
              onSubmit={send}
              onValueChange={setDraft}
              placeholder="Ask a follow-up"
              status={coming.length > 0 ? "streaming" : "ready"}
              value={draft}
            />
          </ConversationFooter>
        </Conversation>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- the follow-ups */

const FOLLOW_UPS = [
  { id: "quiz", label: "Quiz me", value: "Ask me five questions about this answer." },
  { id: "simpler", label: "Say it in simpler words" },
  { id: "table", label: "Put the four tides of tomorrow in a table, with the height of each" },
];

function SuggestionChipsDemo() {
  const [sent, setSent] = useState("");
  return (
    <Frame width="form">
      <ChatMessage from="assistant">
        <Answer>The tide turns about four times a day, because the earth goes round under the pull of the moon.</Answer>
      </ChatMessage>
      <SuggestionChips items={FOLLOW_UPS} onSelect={(item) => setSent(item.value ?? item.label)} />
      {sent ? <ChatMessage from="user">{sent}</ChatMessage> : null}
    </Frame>
  );
}

/* ---------------------------------------------------------------- the files of a composer */

type Upload = { finish: () => void; fail: () => void };

function UseAttachmentsDemo() {
  // The uploads that wait for the keys under the composer. Nothing leaves this page.
  const waiting = useRef<Upload[]>([]);
  const files = useAttachments<{ id: string }>({
    accept: "image/*,.txt",
    maxSize: 2_000_000,
    upload: (file, { onProgress }) =>
      new Promise((resolve, reject) => {
        onProgress(0.36);
        waiting.current.push({ finish: () => resolve({ id: file.name }), fail: () => reject(new Error("The connection closed.")) });
      }),
  });
  const failed = files.items.filter((item) => item.status === "error");
  const settle = (how: keyof Upload) => {
    for (const upload of waiting.current.splice(0)) upload[how]();
  };
  return (
    <Frame width="form">
      <input {...files.inputProps} />
      <ChatComposer
        allowEmptySubmit={files.items.length > 0}
        attachments={files.items.length > 0 ? <Attachments items={files.items} onRemove={files.remove} size="sm" variant="grid" /> : null}
        onPasteFiles={files.add}
        onRemoveLastAttachment={files.removeLast}
        onSubmit={files.clear}
        placeholder="Ask about these files"
        submitDisabled={files.uploading || failed.length > 0}
        tools={<ComposerButton icon={<Paperclip />} label="Attach files" onClick={files.openPicker} tooltip="Attach files" />}
      />
      <div style={rows}>
        <Button
          onClick={() => files.add([new File(["harbour"], "harbour.png", { type: "image/png" }), new File(["notes"], "release-notes.txt", { type: "text/plain" })])}
          size="sm"
          variant="outline"
        >
          Add two files
        </Button>
        <Button disabled={!files.uploading} onClick={() => settle("finish")} size="sm" variant="outline">
          Finish them
        </Button>
        <Button disabled={!files.uploading} onClick={() => settle("fail")} size="sm" variant="outline">
          Make them fail
        </Button>
        <Button
          disabled={failed.length === 0}
          onClick={() => {
            for (const item of failed) files.retry(item.id);
          }}
          size="sm"
          variant="outline"
        >
          Try again
        </Button>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- the keys of a composer that open */

const EFFORTS = [
  { value: "low", label: "Low", hint: "Fastest replies" },
  { value: "medium", label: "Medium", hint: "Balanced" },
  { value: "high", label: "High", hint: "Deeper reasoning, slower" },
];

const MODES = [
  { value: "assist", label: "Assist", hint: "Answers questions" },
  { value: "tutor", label: "Tutor", hint: "Teaches step by step" },
  { value: "practice", label: "Practice", hint: "Asks you instead" },
];

function ComposerSelectDemo() {
  const [effort, setEffort] = useState("low");
  const [mode, setMode] = useState("tutor");
  const [web, setWeb] = useState(true);
  const [sources, setSources] = useState(false);
  return (
    <Frame width="form">
      <ChatComposer
        onSubmit={() => undefined}
        tools={
          <>
            <ComposerSelect label="Reasoning effort" onValueChange={setEffort} options={EFFORTS} value={effort} />
            <ComposerSelect defaultValue="assist" label="Mode" onValueChange={setMode} options={MODES} value={mode} />
            <ComposerMenu icon={<Terminal aria-hidden="true" size={16} />} label="More controls" menuLabel="Chat controls">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Workspace</DropdownMenuLabel>
                <DropdownMenuCheckboxItem checked={web} onCheckedChange={setWeb}>
                  Search the web
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem checked={sources} onCheckedChange={setSources}>
                  Quote the sources
                </DropdownMenuCheckboxItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Clear the conversation</DropdownMenuItem>
            </ComposerMenu>
          </>
        }
      />
    </Frame>
  );
}

/* ---------------------------------------------------------------- reading an answer aloud */

/** A second of a low tone, built here: no voice, no file and no network. */
function toneDataUri(frequency = 220, seconds = 1, sampleRate = 4000): string {
  const count = Math.round(seconds * sampleRate);
  const bytes = new Uint8Array(44 + count);
  const view = new DataView(bytes.buffer);
  const write = (offset: number, text: string) => {
    for (let at = 0; at < text.length; at += 1) bytes[offset + at] = text.charCodeAt(at);
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + count, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  write(36, "data");
  view.setUint32(40, count, true);
  for (let at = 0; at < count; at += 1) bytes[44 + at] = 128 + Math.round(Math.sin((2 * Math.PI * frequency * at) / sampleRate) * 20);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:audio/wav;base64,${btoa(binary)}`;
}

const ANSWER = "The harbour opens at nine. Bring the list and the two keys.";

function ReadAloudDemo() {
  return (
    <Frame width="wide">
      <ChatMessage from="user">When does the harbour open?</ChatMessage>
      <ChatMessage
        actions={
          <MessageActions>
            <CopyMessageAction text={ANSWER} />
            <ReadAloudAction id="demo-read-aloud" lang="en" loadClip={async () => toneDataUri(220, 6)} text={ANSWER} />
          </MessageActions>
        }
        from="assistant"
        pinActions
      >
        <Answer>{ANSWER}</Answer>
      </ChatMessage>
      <p style={note}>What sounds is a tone made in this page: no voice, no file and no network.</p>
    </Frame>
  );
}

/* ---------------------------------------------------------------- notes, tips and warnings */

const CALLED_OUT: { kind: string; body: string }[] = [
  { kind: "note", body: "The column keeps its measure while a table inside it takes the whole width." },
  { kind: "tip", body: "Start from the units, then the numbers." },
  { kind: "important", body: "A message with no text cannot be sent, whatever else it carries." },
  { kind: "warning", body: "Check the deployment first: the migration moves data." },
  { kind: "caution", body: "This stops the running work and cannot be undone." },
  { kind: "example", body: "An answer of three lines takes the measure, not the page." },
  { kind: "definition", body: "The measure is the width prose is read at." },
  { kind: "summary", body: "Three layers, one order, and nothing overrides by accident." },
  { kind: "question", body: "Which of these applies to a transcript read from the top?" },
];

function MarkdownCalloutDemo() {
  return (
    <Frame width="wide">
      <div
        style={{
          display: "grid",
          gap: "var(--fui-space-3)",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 17rem), 1fr))",
          alignItems: "start",
        }}
      >
        {CALLED_OUT.map((callout) => (
          <MarkdownCallout key={callout.kind} kind={callout.kind as "note"}>
            <p>{callout.body}</p>
          </MarkdownCallout>
        ))}
      </div>
      <MarkdownCallout kind="tip" title="Start from the units">
        <p>A title of your own names the callout for a screen reader too, so nothing else is needed.</p>
      </MarkdownCallout>
    </Frame>
  );
}

/* ---------------------------------------------------------------- the markdown helpers */

const MARKDOWN_SAMPLES: { input: string; note: string }[] = [
  { input: "> [!TIP]\n> Start from the units.", note: "a kind without a title" },
  { input: "> [!warning] Check the deployment first\n> Three steps.", note: "a kind and a title" },
  { input: "> Just a quote.", note: "not a callout" },
];

function MarkdownHelpersDemo() {
  const mine = "مرحبا. هذه جملة عربية.";
  return (
    <Frame width="wide">
      <div className="fui-markdown" style={{ display: "grid", gap: "var(--fui-space-4)" }}>
        <div>
          <h3>calloutOf</h3>
          <ul>
            {MARKDOWN_SAMPLES.map((sample) => {
              const parsed = calloutOf(sample.input);
              return (
                <li key={sample.input}>
                  <code>{JSON.stringify(sample.input)}</code> gives{" "}
                  <code>
                    {parsed
                      ? `{ kind: "${parsed.kind}", title: ${parsed.title === null ? "null" : `"${parsed.title}"`}, rest: "${parsed.rest}" }`
                      : "null"}
                  </code>
                  : {sample.note}.
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h3>textDirection</h3>
          <ul>
            <li>
              <code>&quot;{mine}&quot;</code> is <code>{JSON.stringify(textDirection(mine))}</code>.
            </li>
            <li>
              <code>&quot;2026 release notes&quot;</code> is <code>{JSON.stringify(textDirection("2026 release notes"))}</code>.
            </li>
            <li>
              <code>&quot;`const a = 1` is code&quot;</code> is <code>{JSON.stringify(textDirection("`const a = 1` is code"))}</code>, because a
              code span is not a sentence.
            </li>
          </ul>
        </div>
        <div>
          <h3>normalizeMath</h3>
          <ul>
            <li>
              <code>{String.raw`\(a^2 + b^2\)`}</code> becomes <code>{normalizeMath(String.raw`\(a^2 + b^2\)`)}</code>.
            </li>
            <li>
              <code>{String.raw`$5 and $10`}</code> stays <code>{normalizeMath("$5 and $10")}</code>: a price is not mathematics.
            </li>
            <li>
              <code>{String.raw`\[3\]`}</code> stays <code>{normalizeMath(String.raw`\[3\]`)}</code>: an escaped bracket is a citation.
            </li>
          </ul>
        </div>
        <p style={note}>
          CALLOUT_KINDS: <code>{CALLOUT_KINDS.join(", ")}</code>. The three functions import nothing, so a Node renderer can
          call them without React.
        </p>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- a message edited where it stands */

function EditableMessageDemo() {
  const [text, setText] = useState("Ship the reading measure with the release.");
  const [editing, setEditing] = useState(false);
  const pencil = useRef<HTMLButtonElement>(null);
  return (
    <Frame width="wide">
      {editing ? (
        <EditableMessage
          hint="Sending it again replaces the answer."
          onCancel={() => setEditing(false)}
          onSubmit={(next) => {
            setText(next);
            setEditing(false);
          }}
          returnFocusRef={pencil}
          value={text}
        />
      ) : (
        <ChatMessage
          actions={
            <MessageActions>
              <MessageTimestamp date="2026-03-12T09:31:00Z" locale="en" timeZone="UTC" />
              <CopyMessageAction text={text} />
              <EditMessageAction onClick={() => setEditing(true)} ref={pencil} />
            </MessageActions>
          }
          from="user"
          pinActions
        >
          {text}
        </ChatMessage>
      )}
      <ChatMessage from="assistant">
        <Answer>It goes out on Friday, with the note that says how a product turns it on.</Answer>
      </ChatMessage>
    </Frame>
  );
}

/* ---------------------------------------------------------------- the accounts and usage family */

const HOUR = 3_600_000;
const NOW = Date.parse("2026-03-12T09:00:00Z");
/** One language, one clock and one zone, so that a server, a browser and a picture write the same. A product leaves them out. */
const FIXED = { locale: "en", now: NOW, timeZone: "UTC" } as const;

const GROK: ProviderOutput = {
  providerId: "grok",
  displayName: "Grok",
  plan: "SuperGrok",
  lines: [
    { type: "progress", kind: "quota", label: "Weekly limit", used: 42, limit: 100, format: { kind: "percent" }, resetsAt: "2026-03-14T09:00:00Z" },
    { type: "text", kind: "plan", label: "Plan renews", value: "Mar 31" },
  ],
};

const COPILOT: ProviderOutput = {
  providerId: "copilot",
  displayName: "Copilot",
  plan: "Business",
  lines: [
    { type: "progress", kind: "quota", label: "Premium requests", used: 460, limit: 500, format: { kind: "count", suffix: "requests" }, resetsAt: "2026-04-01T00:00:00Z" },
  ],
};

const CREDITS: Observation<ResetCredits> = {
  availability: "available",
  freshness: "fresh",
  observedAtMs: NOW - 2 * 60_000,
  source: "gateway",
  error: null,
  value: {
    available: 2,
    detailsComplete: true,
    credits: [
      { validFromMs: null, expiresAtMs: NOW + 3 * HOUR },
      { validFromMs: null, expiresAtMs: NOW + 30 * HOUR },
    ],
  },
};

const BALANCE: Observation<CreditBalance> = {
  availability: "available",
  freshness: "fresh",
  observedAtMs: NOW - 5 * 60_000,
  source: "gateway",
  error: null,
  value: { remainingUsd: 12.34, subscriptionRemainingUsd: 7.5, subscriptionLimitUsd: 20, purchasedRemainingUsd: 4.84, paidAccess: true },
};

function ProviderCardDemo() {
  return (
    <Frame width="wide">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 18rem), 1fr))", gap: "var(--fui-space-4)", alignItems: "start" }}>
        <ProviderCard {...FIXED} provider={{ ...GROK, resetInventory: CREDITS }} />
        <div style={{ display: "grid", gap: "var(--fui-space-4)" }}>
          <ProviderCard {...FIXED} provider={COPILOT} />
          <Card>
            <CardHeader>
              <CardTitle>Nous</CardTitle>
            </CardHeader>
            <CardContent>
              <BalanceCard {...FIXED} observation={BALANCE} />
            </CardContent>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function RoutingPolicyDemo() {
  const [policy, setPolicy] = useState({ enabled: false, threshold: 80 });
  return (
    <Frame width="form">
      <RoutingPolicyForm {...policy} onSave={async (enabled, threshold) => setPolicy({ enabled, threshold })} pending={false} provider="Grok" />
      <RoutingExplanation />
    </Frame>
  );
}

const ACCOUNTS: SynchronizedAccount[] = [
  {
    linked_account_id: "account-ada",
    device: "4f2a9c1e6b0d4c7f",
    source: "grok-cli",
    observed_at_ms: NOW - 4 * 60_000,
    output: GROK,
    local_usage: {
      device: "4f2a9c1e6b0d4c7f",
      source: "grok-cli",
      observed_at_ms: NOW - 4 * 60_000,
      partial: false,
      days: [
        { date: "2026-03-10", tokens: 184_320, estimated_usd: 1.42 },
        { date: "2026-03-11", tokens: 96_140, estimated_usd: 0.78 },
      ],
    },
  },
  { linked_account_id: null, device: "b81d03a27e5f4a90", source: "copilot-cli", observed_at_ms: NOW - 12 * 60_000, output: COPILOT, local_usage: null },
  {
    linked_account_id: null,
    device: "9c6e21f4a0b84d35",
    source: "codex-cli",
    observed_at_ms: NOW - 26 * HOUR,
    output: {
      providerId: "codex",
      displayName: "Codex",
      plan: "Team",
      lines: [{ type: "progress", kind: "cost", label: "Monthly spend", used: 96, limit: 120, format: { kind: "dollars" }, resetsAt: "2026-04-01T00:00:00Z" }],
    },
    local_usage: null,
  },
];

function SynchronizedAccountsDemo() {
  return (
    <Frame width="wide">
      <SynchronizedAccounts {...FIXED} accounts={ACCOUNTS} />
      <Card>
        <CardHeader>
          <CardTitle>ada@example.com</CardTitle>
          <CardDescription>An account of the host&apos;s own, with what its machines say under it.</CardDescription>
        </CardHeader>
        <CardContent>
          <LinkedAccountUsage {...FIXED} accounts={ACCOUNTS.filter((account) => account.linked_account_id === "account-ada")} />
        </CardContent>
      </Card>
    </Frame>
  );
}

const REPORT: ConsumptionReport = {
  revision: 12,
  sources: [
    { source: "grok-cli", client: "Grok CLI", state: "ready", last_success_ms: NOW, revision: 12, records: 47, detail: null },
    { source: "codex-cli", client: "Codex CLI", state: "partial", last_success_ms: NOW, revision: 4, records: 12, detail: "One day could not be read." },
    { source: "copilot-cli", client: "Copilot CLI", state: "needs_connection", last_success_ms: null, revision: 0, records: 0, detail: null },
  ],
  total: { key: "total", tokens: 322_560, unknown_token_records: 1, known_usd: 2.56, partial: true, records: 59 },
  daily: [
    { key: "2026-03-10", tokens: 184_320, unknown_token_records: 0, known_usd: 1.42, partial: false, records: 41 },
    { key: "2026-03-11", tokens: 138_240, unknown_token_records: 1, known_usd: 1.14, partial: true, records: 18 },
  ],
  period_totals: [],
  clients: [
    { key: "Grok CLI", tokens: 280_460, unknown_token_records: 0, known_usd: 2.2, partial: false, records: 47 },
    { key: "Codex CLI", tokens: 42_100, unknown_token_records: 1, known_usd: 0.36, partial: true, records: 12 },
  ],
  models: [
    { key: "grok-4.7-fast", tokens: 280_460, unknown_token_records: 0, known_usd: 2.2, partial: false, records: 47 },
    { key: "gpt-6-sol", tokens: 42_100, unknown_token_records: 1, known_usd: 0.36, partial: true, records: 12 },
  ],
  sessions: [
    { key: "Rate limits", tokens: 226_420, unknown_token_records: 0, known_usd: 1.78, partial: false, records: 38 },
    { key: "Invoice export", tokens: 96_140, unknown_token_records: 1, known_usd: 0.78, partial: true, records: 21 },
  ],
  projects: [{ key: "ledger", tokens: 322_560, unknown_token_records: 1, known_usd: 2.56, partial: true, records: 59 }],
};

function ConsumptionViewDemo() {
  return (
    <Frame width="wide">
      <ConsumptionView locale="en" report={REPORT} />
    </Frame>
  );
}

const HISTORY: PrivateStoredObservation[] = [
  { cursor: 5, device: "4f2a9c1e6b0d4c7f", observation: { source: "grok-cli", event: { kind: "quota", at_ms: NOW - 4 * 60_000, output: GROK } } },
  {
    cursor: 4,
    device: "b81d03a27e5f4a90",
    observation: {
      source: "codex-cli",
      event: { kind: "history", sample: { ts_ms: NOW - 40 * 60_000, provider: "codex", label: "Weekly limit", used: 42, limit: 100, resets_at: "2026-03-14T09:00:00Z", kind: "quota" } },
    },
  },
  ...[3, 2, 1].map((cursor): PrivateStoredObservation => ({
    cursor,
    device: "4f2a9c1e6b0d4c7f",
    observation: {
      source: "grok-cli",
      event: {
        kind: "request",
        record: {
          ts_ms: NOW - (6 - cursor) * HOUR,
          model: "grok-4.7-fast",
          input_tokens: 4_160 * cursor,
          output_tokens: 940,
          cached_input_tokens: 0,
          reasoning_tokens: 0,
          total_tokens: 4_160 * cursor + 940,
          cost_usd_ticks: 0,
          route: "grok",
          kind: "chat",
        },
      },
    },
  })),
];

/** Three at a time, newest first: `before` is the last one that the reader has. */
async function fetchPage(before: number | null): Promise<PrivateRecentPage> {
  const older = HISTORY.filter(({ cursor }) => before === null || cursor < before);
  const observations = older.slice(0, 3);
  return { observations, before: observations.at(-1)?.cursor ?? null, has_more: older.length > 3 };
}

function PrivateHistoryDemo() {
  return (
    <Frame width="wide">
      <PrivateHistoryView {...FIXED} description="Readings your installations shared with this relay, newest first." fetchPage={fetchPage} />
    </Frame>
  );
}

function ApiKeyFormDemo() {
  const [account, setAccount] = useState({ provider: "openai", alias: "", secret: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const edit = (part: Partial<typeof account>) => {
    setAccount({ ...account, ...part });
    setError("");
    setSaved("");
  };
  return (
    <Frame width="form">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!account.secret.startsWith("key_example_")) return setError("The provider refused this key. Here, one that starts with key_example_ works.");
          setSaved(`${account.provider}/${account.alias} is connected.`);
          setAccount({ ...account, secret: "" });
        }}
        style={{ display: "grid", gap: "var(--fui-space-4)" }}
      >
        <ApiKeyFields
          {...account}
          error={error}
          onAliasChange={(alias) => edit({ alias })}
          onProviderChange={(provider) => edit({ provider, secret: "" })}
          onSecretChange={(secret) => edit({ secret })}
        />
        <div className="fui-actions">
          <Button type="submit">Connect</Button>
          <span role="status" style={note}>
            {saved}
          </span>
        </div>
      </form>
    </Frame>
  );
}

const REVIEW: MigrationReview = {
  sourceEnvironment: "https://relay.example.com",
  destinationEnvironment: "spanreed@workstation-ada",
  items: [
    { sourceId: "openai/work", sourceGeneration: "3", provider: "openai", targetAlias: "ada-work", action: "copyApiKey" },
    { sourceId: "codex/team", sourceGeneration: "7", provider: "codex", targetAlias: "ada-codex", action: "authorizeOAuth" },
  ],
};

const SESSION: MigrationSessionView = {
  id: "migration-ada-01",
  ownerId: "ada",
  direction: "hostedToLocal",
  hostedEnvironment: "https://relay.example.com",
  localEnvironment: "spanreed@workstation-ada",
  phase: "reviewing",
  review: REVIEW,
  revision: "1",
  expiresAtMs: NOW + 6 * HOUR,
};

/** A relay that lives in this page: what is approved or cancelled here is so until the page is closed. */
const sessions = new Map([[SESSION.id, SESSION]]);
const MIGRATIONS: HostedMigrationApi = {
  sessions: async () => ({ sessions: [...sessions.values()] }),
  create: async ({ direction }) => {
    const id = `migration-ada-0${sessions.size + 1}`;
    sessions.set(id, { ...SESSION, id, direction, localEnvironment: null, phase: "pairing", review: null, revision: null });
    return { id, secret: "secret-example-0000", expiresAtMs: NOW + HOUR };
  },
  status: async ({ id }) => sessions.get(id)!,
  approve: async ({ id }) => sessions.set(id, { ...sessions.get(id)!, phase: "approved" }),
  authorizations: async () => [],
  forget: async ({ id }) => sessions.delete(id),
  cancel: async ({ id }) => sessions.delete(id),
};

function HostedMigrationDemo() {
  return (
    <Frame width="form">
      <HostedMigration
        {...FIXED}
        api={MIGRATIONS}
        authorize={({ provider, alias }) => <Button size="sm" variant="outline">{`Authorize ${provider}/${alias}`}</Button>}
        headingLevel={2}
        origin="https://relay.example.com"
      />
      <Card>
        <CardHeader>
          <CardTitle>What Spanreed shows</CardTitle>
          <CardDescription>The review on its own, at the other end of the migration.</CardDescription>
        </CardHeader>
        <CardContent>
          <MigrationReviewDetails review={REVIEW} />
        </CardContent>
      </Card>
    </Frame>
  );
}

/* ---------------------------------------------------------------- motion, and the clock behind it */

function MotionDemo() {
  const reduced = useReducedMotion();
  return (
    <Frame width="form">
      <div style={plate}>
        <p style={mono}>prefers-reduced-motion</p>
        <p style={{ margin: 0 }}>
          The reader asked for {reduced ? "less motion" : "the usual motion"}. Everything in the library holds still under the
          first answer, and every state still shows at once.
        </p>
        <p style={note}>
          Read it where a piece has to decide in JavaScript (a canvas, a scroll, a drawing): <code>prefersReducedMotion()</code>{" "}
          once, or <code>useReducedMotion()</code> in a component, which is what these two answer.
        </p>
      </div>
      <div style={plate}>
        <p style={mono}>subscribeTick</p>
        <p style={{ margin: 0 }}>
          One interval for every piece that counts: 50 ms at the least, one timer per period however many listeners asked for
          it, and the timers stop while the page is hidden.
        </p>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- the map */

export const demos012c: Record<string, () => ReactNode> = {
  conversation: () => <ConversationDemo />,
  "suggestion-chips": () => <SuggestionChipsDemo />,
  "use-attachments": () => <UseAttachmentsDemo />,
  "composer-select": () => <ComposerSelectDemo />,
  "read-aloud": () => <ReadAloudDemo />,
  "markdown-callout": () => <MarkdownCalloutDemo />,
  "markdown-helpers": () => <MarkdownHelpersDemo />,
  "editable-message": () => <EditableMessageDemo />,
  "provider-card": () => <ProviderCardDemo />,
  "routing-policy": () => <RoutingPolicyDemo />,
  "synchronized-accounts": () => <SynchronizedAccountsDemo />,
  "consumption-view": () => <ConsumptionViewDemo />,
  "private-history": () => <PrivateHistoryDemo />,
  "api-key-form": () => <ApiKeyFormDemo />,
  "hosted-migration": () => <HostedMigrationDemo />,
  "motion-and-time": () => <MotionDemo />,
};
