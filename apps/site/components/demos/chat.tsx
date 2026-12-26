"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, Code2, Lightbulb, Paperclip, Search, Terminal } from "lucide-react";
import {
  Button,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  SuggestionCard,
  SuggestionGrid,
} from "@fabrials/ui";
import {
  Attachments,
  ChatComposer,
  ChatMessage,
  CitationChip,
  CitationProvider,
  type CitationSource,
  ComposerButton,
  ComposerMenu,
  ComposerSelect,
  Conversation,
  ConversationCheckpoints,
  ConversationContent,
  ConversationFooter,
  ConversationScrollButton,
  CopyMessageAction,
  EditableMessage,
  EditMessageAction,
  MarkdownCallout,
  MessageActions,
  MessageTimestamp,
  ReadAloudAction,
  Sources,
  SuggestionChips,
  useAttachments,
} from "@fabrials/ai-ui";
import { calloutOf, normalizeMath, textDirection, type CalloutKind } from "@fabrials/ai-ui/markdown";
import { Frame } from "@/components/demo-frame";

const SUGGESTIONS = [
  {
    icon: <BookOpen aria-hidden />,
    title: "Summarize a document",
    description: "Paste text or attach a file for a short summary.",
  },
  {
    icon: <Code2 aria-hidden />,
    title: "Explain this code",
    description: "Walk through what a snippet does, line by line.",
  },
  {
    icon: <Lightbulb aria-hidden />,
    title: "Brainstorm names",
    description: "Ten options with a one-line rationale each.",
  },
  {
    icon: <Search aria-hidden />,
    title: "Research a topic",
    description: "Find recent sources, compare their claims and list the open questions that remain.",
  },
];

function SuggestionDemo() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Frame>
      <SuggestionGrid aria-label="Suggestions">
        {SUGGESTIONS.map((item) => (
          <SuggestionCard
            key={item.title}
            description={item.description}
            icon={item.icon}
            onClick={() => setPicked(item.title)}
            title={item.title}
          />
        ))}
      </SuggestionGrid>
      <p className="text-sm text-muted-foreground" role="status">
        Picked: {picked ?? "none"}
      </p>
    </Frame>
  );
}

const SOURCES: CitationSource[] = [
  { url: "https://docs.example.org/guides/cascade-layers", title: "Cascade layers in practice" },
  { url: "https://www.example.com/blog/2026/tokens", title: "Design tokens across products" },
  { url: "https://reference.example.net/css/color-mix", title: "color-mix() reference" },
  { url: "https://notes.example.io/", title: "Composing design tokens without leaking product policy into the shared layer" },
  { url: "https://archive.example.dev/posts/field-sizing" },
];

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
      setTurns((list) =>
        list.map((turn, index) => (index === list.length - 1 ? { ...turn, body: `${turn.body} ${coming[0]}`.trim() } : turn)),
      );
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
      <div className="h-112">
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

type Upload = { finish: () => void; fail: () => void };

function UseAttachmentsDemo() {
  // The uploads wait for the keys under the composer: nothing leaves this page.
  const waiting = useRef<Upload[]>([]);
  const files = useAttachments<{ id: string }>({
    accept: "image/*,.txt",
    maxSize: 2_000_000,
    upload: (file, { onProgress }) =>
      new Promise((resolve, reject) => {
        onProgress(0.36);
        waiting.current.push({
          finish: () => resolve({ id: file.name }),
          fail: () => reject(new Error("The connection closed.")),
        });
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
        attachments={
          files.items.length > 0 ? <Attachments items={files.items} onRemove={files.remove} size="sm" variant="grid" /> : null
        }
        onPasteFiles={files.add}
        onRemoveLastAttachment={files.removeLast}
        onSubmit={files.clear}
        placeholder="Ask about these files"
        submitDisabled={files.uploading || failed.length > 0}
        tools={<ComposerButton icon={<Paperclip />} label="Attach files" onClick={files.openPicker} tooltip="Attach files" />}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() =>
            files.add([
              new File(["harbour"], "harbour.png", { type: "image/png" }),
              new File(["notes"], "release-notes.txt", { type: "text/plain" }),
            ])
          }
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
            <ComposerMenu icon={<Terminal aria-hidden size={16} />} label="More controls" menuLabel="Chat controls">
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
  for (let at = 0; at < count; at += 1)
    bytes[44 + at] = 128 + Math.round(Math.sin((2 * Math.PI * frequency * at) / sampleRate) * 20);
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
      <p className="text-sm text-muted-foreground">Here a tone made in the page stands for the voice.</p>
    </Frame>
  );
}

const CALLOUTS: { kind: CalloutKind; body: string }[] = [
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
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {CALLOUTS.map((callout) => (
          <MarkdownCallout className="my-0" key={callout.kind} kind={callout.kind}>
            <p>{callout.body}</p>
          </MarkdownCallout>
        ))}
      </div>
      <MarkdownCallout className="my-0" kind="tip" title="Start from the units">
        <p>A title of your own names the callout for a screen reader too, so nothing else is needed.</p>
      </MarkdownCallout>
    </Frame>
  );
}

const CALLS: [call: string, answer: unknown][] = [
  [String.raw`calloutOf("> [!TIP]\n> Start from the units.")`, calloutOf("> [!TIP]\n> Start from the units.")],
  [`calloutOf("> Just a quote.")`, calloutOf("> Just a quote.")],
  [`textDirection("مرحبا. هذه جملة عربية.")`, textDirection("مرحبا. هذه جملة عربية.")],
  [`textDirection("2026")`, textDirection("2026")],
  [String.raw`normalizeMath("\(a^2 + b^2\)")`, normalizeMath(String.raw`\(a^2 + b^2\)`)],
  [`normalizeMath("$5 and $10")`, normalizeMath("$5 and $10")],
];

function MarkdownHelpersDemo() {
  return (
    <Frame width="wide">
      <DescriptionList layout="stacked">
        {CALLS.map(([call, answer]) => (
          <DescriptionItem key={call}>
            <DescriptionTerm>
              <code>{call}</code>
            </DescriptionTerm>
            <DescriptionDetails>
              <code>{JSON.stringify(answer)}</code>
            </DescriptionDetails>
          </DescriptionItem>
        ))}
      </DescriptionList>
    </Frame>
  );
}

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

export const demos: Record<string, () => ReactNode> = {
  citations: () => (
    <Frame width="form">
      <CitationProvider sources={SOURCES}>
        <ChatMessage from="assistant">
          <div className="fui-markdown">
            <p>
              A layer is weighed before a selector is
              <CitationChip href={SOURCES[0]!.url} number={1} />, so one class of the product wins over three of the library.
              Colours belong in custom properties
              <CitationChip href={SOURCES[1]!.url} number={2} />
              <CitationChip href={SOURCES[3]!.url} number={4} />, and a mix of two of them in oklab
              <CitationChip href={SOURCES[2]!.url} number={3} />.
            </p>
          </div>
          <Sources defaultOpen sources={SOURCES} />
        </ChatMessage>
      </CitationProvider>
    </Frame>
  ),
  "composer-select": () => <ComposerSelectDemo />,
  conversation: () => <ConversationDemo />,
  "editable-message": () => <EditableMessageDemo />,
  "markdown-callout": () => <MarkdownCalloutDemo />,
  "markdown-helpers": () => <MarkdownHelpersDemo />,
  "read-aloud": () => <ReadAloudDemo />,
  "suggestion-card": () => <SuggestionDemo />,
  "suggestion-chips": () => <SuggestionChipsDemo />,
  "use-attachments": () => <UseAttachmentsDemo />,
};
