"use client";

// Ways of using the log, the files of a composer, the callouts, the keys of a composer that open, and the message edited in place.
// Synthetic data, fixed dates, and nothing runs until a person presses.
import { Fragment, useRef, useState, type ReactNode } from "react";
import { Paperclip, Terminal } from "lucide-react";
import {
  Attachments,
  ChatComposer,
  ChatMessage,
  ComposerButton,
  ComposerMenu,
  ComposerSelect,
  Conversation,
  ConversationCheckpoint,
  ConversationCheckpoints,
  ConversationContent,
  ConversationEmpty,
  ConversationFooter,
  ConversationScrollButton,
  EditableMessage,
  EditMessageAction,
  MarkdownCallout,
  MessageActions,
  SuggestionChips,
  useAttachments,
  type ConversationProps,
} from "@fabrials/ai-ui";
import {
  Button,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const note = { margin: 0, color: "var(--muted-foreground)" } as const;
const rows = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-2)" } as const;

/** An answer in six paragraphs. The first, the second and the fourth answer a question on their own. */
const LAYERS = [
  "Three, and their order is the point: base, then components, then utilities. A product adds its own sheet after them, so nothing it says is lost.",
  "The tokens live in the base layer. A theme sets them on an element, and everything under it follows.",
  "The components read those tokens and write no colour of their own, so a product that changes one of them changes every piece at once.",
  "What one page needs, a width or a margin, is a utility: that layer comes last, so it wins without a longer selector.",
  "Inside a layer the usual rules hold: the more exact selector wins, and between two that are equal, the later one.",
  "A rule outside every layer wins over all of them, so a reset of your own belongs in the base layer.",
];

function Markdown({ children }: { children: ReactNode }) {
  return <div className="fui-markdown">{children}</div>;
}

const TABLE = (
  <table>
    <thead>
      <tr>
        <th scope="col">Layer</th>
        <th scope="col">What lives in it</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>base</td>
        <td>the tokens</td>
      </tr>
      <tr>
        <td>components</td>
        <td>the pieces that read them</td>
      </tr>
    </tbody>
  </table>
);

/* ---------------------------------------------------------------- conversation */

function Board({ height = 300, ...props }: ConversationProps & { height?: number }) {
  return (
    <div style={{ blockSize: `${height}px`, inlineSize: "100%" }}>
      <Conversation {...props} />
    </div>
  );
}

function MeasureExample() {
  return (
    <Board height={460}>
      <ConversationContent measure>
        <ChatMessage from="user">Which layers does the cascade use?</ChatMessage>
        <ChatMessage from="assistant">
          <Markdown>
            <p>{LAYERS[0]}</p>
            {TABLE}
          </Markdown>
        </ChatMessage>
      </ConversationContent>
      <ConversationFooter>
        <ChatComposer onSubmit={() => undefined} placeholder="Ask a follow-up" />
      </ConversationFooter>
    </Board>
  );
}

/** A question that was just sent, and the answer that fills the screen under it. */
function TurnExample() {
  const [asked, setAsked] = useState(0);
  return (
    <Board height={420} stickKey={asked} turnAnchor="start">
      <ConversationContent measure>
        {Array.from({ length: asked + 1 }, (_, turn) => (
          <Fragment key={turn}>
            <ChatMessage from="user">{turn === 0 ? "Which layers does the cascade use?" : "And what does each one hold?"}</ChatMessage>
            <ChatMessage from="assistant">
              <Markdown>
                {LAYERS.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </Markdown>
            </ChatMessage>
          </Fragment>
        ))}
      </ConversationContent>
      <ConversationScrollButton />
      <ConversationFooter>
        <ChatComposer defaultValue="And what does each one hold?" onSubmit={() => setAsked((count) => count + 1)} />
      </ConversationFooter>
    </Board>
  );
}

const STARTERS = [
  { id: "overdue", label: "Which invoices are overdue?" },
  { id: "compare", label: "Compare this quarter with the last" },
];

function EmptyExample() {
  const [asked, setAsked] = useState<string[]>([]);
  const ask = (text: string) => setAsked((questions) => [...questions, text]);
  return (
    <Board height={420} stickKey={asked.length}>
      <ConversationContent align="center" measure>
        {asked.length ? (
          asked.map((question, index) => (
            <Fragment key={index}>
              <ChatMessage from="user">{question}</ChatMessage>
              <ChatMessage from="assistant">Q3-0148 and Q3-0150 are overdue. The rest of the quarter is paid, as it was in the last one.</ChatMessage>
            </Fragment>
          ))
        ) : (
          <ConversationEmpty description="Ask about the invoices of this workspace, or paste one." title="What do you want to know?">
            <SuggestionChips items={STARTERS} label="Questions to start with" onSelect={(item) => ask(item.label)} />
          </ConversationEmpty>
        )}
      </ConversationContent>
      <ConversationFooter>
        <ChatComposer onSubmit={ask} placeholder="Ask anything" />
      </ConversationFooter>
    </Board>
  );
}

function StartExample() {
  return (
    <Board anchor="start">
      <ConversationContent label="Transcript">
        {[
          ["Which layers does the cascade use?", LAYERS[0]],
          ["And where do the tokens live?", LAYERS[1]],
          ["And a margin that one page needs?", LAYERS[3]],
        ].map(([question, answer]) => (
          <Fragment key={question}>
            <ChatMessage from="user">{question}</ChatMessage>
            <ChatMessage from="assistant">
              <Markdown>
                <p>{answer}</p>
              </Markdown>
            </ChatMessage>
          </Fragment>
        ))}
      </ConversationContent>
      <ConversationScrollButton align="end" />
    </Board>
  );
}

function RailExample() {
  return (
    <Board>
      <ConversationContent>
        {[
          ["The layers of the cascade", LAYERS[0]],
          ["Where the tokens live", LAYERS[1]],
          ["What the components read", LAYERS[2]],
          ["What one page needs", LAYERS[3]],
        ].map(([chapter, text]) => (
          <ConversationCheckpoint key={chapter} label={chapter}>
            <ChatMessage from="assistant">
              <Markdown>
                <h3>{chapter}</h3>
                <p>{text}</p>
              </Markdown>
            </ChatMessage>
          </ConversationCheckpoint>
        ))}
      </ConversationContent>
      <ConversationCheckpoints labels={{ rail: "Chapters" }} selector={null} />
    </Board>
  );
}

export const conversationExamples: ExampleSet = {
  examples: [
    {
      id: "measure",
      title: "The reading measure",
      description:
        "With `measure` what is read keeps to 52rem, and a table, code or a figure takes the whole column. The composer keeps the edges of the words. The conversation fills any parent that has a height.",
      code: `import { ChatComposer, ChatMessage, Conversation, ConversationContent, ConversationFooter } from "@fabrials/ai-ui";

export function Thread({ messages, onSend }: { messages: Message[]; onSend: (text: string) => void }) {
  return (
    <div style={{ blockSize: "32rem" }}>
      <Conversation stickKey={messages.length}>
        <ConversationContent measure>
          {messages.map((message) => (
            <ChatMessage from={message.role} key={message.id}>
              {message.body}
            </ChatMessage>
          ))}
        </ConversationContent>
        <ConversationFooter>
          <ChatComposer onSubmit={onSend} />
        </ConversationFooter>
      </Conversation>
    </div>
  );
}`,
      render: () => <MeasureExample />,
      align: "start",
    },
    {
      id: "turn",
      title: "A question at the top of the screen",
      description:
        "With `turnAnchor=\"start\"` the question that was just sent goes near the top and its answer fills the screen under it. Nothing moves while it is read, and the key to the end comes when there is more below. Send the question to see it.",
      code: `<Conversation stickKey={sent} turnAnchor="start">
  <ConversationContent>…</ConversationContent>
  <ConversationScrollButton />
  <ConversationFooter>
    <ChatComposer onSubmit={send} />
  </ConversationFooter>
</Conversation>`,
      render: () => <TurnExample />,
      align: "start",
    },
    {
      id: "empty",
      title: "An empty conversation",
      description:
        "What a thread shows before its first message: a line, what can be asked here, and `SuggestionChips` as children for a first question. It stands in the log, where the messages will be, so the composer does not move when the first one comes.",
      code: `import {
  ChatComposer,
  ChatMessage,
  Conversation,
  ConversationContent,
  ConversationEmpty,
  ConversationFooter,
  SuggestionChips,
  type SuggestionItem,
} from "@fabrials/ai-ui";

type Turn = { id: string; from: "user" | "assistant"; text: string };

export function Chat({ turns, questions, onSend }: { turns: Turn[]; questions: SuggestionItem[]; onSend: (text: string) => void }) {
  return (
    <Conversation stickKey={turns.length}>
      <ConversationContent align="center" measure>
        {turns.length ? (
          turns.map((turn) => (
            <ChatMessage from={turn.from} key={turn.id}>
              {turn.text}
            </ChatMessage>
          ))
        ) : (
          <ConversationEmpty description="Ask about the invoices of this workspace, or paste one." title="What do you want to know?">
            <SuggestionChips items={questions} label="Questions to start with" onSelect={(item) => onSend(item.label)} />
          </ConversationEmpty>
        )}
      </ConversationContent>
      <ConversationFooter>
        <ChatComposer onSubmit={onSend} placeholder="Ask anything" />
      </ConversationFooter>
    </Conversation>
  );
}`,
      render: () => <EmptyExample />,
      align: "start",
    },
    {
      id: "from-the-start",
      title: "A transcript read from the start",
      description:
        "`anchor=\"start\"` makes it an ordinary scroller for something read from its first line, as a transcript or an export is. The key to the end still works, and `align=\"end\"` keeps it off the words.",
      code: `import { ChatMessage, Conversation, ConversationContent, ConversationScrollButton } from "@fabrials/ai-ui";

export function Transcript({ turns }: { turns: Turn[] }) {
  return (
    <Conversation anchor="start">
      <ConversationContent label="Transcript">
        {turns.map((turn) => (
          <ChatMessage from={turn.role} key={turn.id}>
            {turn.body}
          </ChatMessage>
        ))}
      </ConversationContent>
      <ConversationScrollButton align="end" />
    </Conversation>
  );
}`,
      render: () => <StartExample />,
      align: "start",
    },
    {
      id: "rail",
      title: "A rail of your own marks",
      description:
        "The rail lists the reader's messages. With `selector={null}` it lists only what registers itself: `ConversationCheckpoint` wraps a turn, and `useConversationCheckpoint` gives a ref for an element of your own.",
      code: `import { ChatMessage, ConversationCheckpoint, ConversationCheckpoints, ConversationContent } from "@fabrials/ai-ui";

export function Chapters({ chapters }: { chapters: Chapter[] }) {
  return (
    <>
      <ConversationContent>
        {chapters.map((chapter) => (
          <ConversationCheckpoint key={chapter.id} label={chapter.title}>
            <ChatMessage from="assistant">{chapter.body}</ChatMessage>
          </ConversationCheckpoint>
        ))}
      </ConversationContent>
      <ConversationCheckpoints labels={{ rail: "Chapters" }} selector={null} />
    </>
  );
}`,
      render: () => <RailExample />,
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- the files of a composer */

type Waiting = { finish: () => void; fail: () => void };

const picture = () => new File(["harbour"], "harbour.png", { type: "image/png" });
const paper = () => new File(["notes"], "notes.pdf", { type: "application/pdf" });

/** A composer whose uploads wait for a key of the demo. */
function Uploads({ mode }: { mode: "add" | "send" | "fail" }) {
  const waiting = useRef<Waiting[]>([]);
  const [said, setSaid] = useState("");
  const files = useAttachments<{ id: string }>({
    accept: "image/*",
    onReject: ({ file }) => setSaid(`${file.name} was not added: only pictures are.`),
    upload: (file) =>
      new Promise((resolve, reject) => {
        waiting.current.push({ finish: () => resolve({ id: file.name }), fail: () => reject(new Error("The connection closed.")) });
      }),
  });
  const failed = files.items.filter((item) => item.status === "error");
  const settle = (how: keyof Waiting) => {
    for (const upload of waiting.current.splice(0)) upload[how]();
  };
  const send = async () => {
    setSaid("Waiting for the files.");
    const { ids, items } = await files.waitForUploads();
    setSaid(`Sent with ${items.map((item) => item.name).join(", ")}.`);
    for (const id of ids) files.remove(id);
  };
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "100%" }}>
      <ChatComposer
        allowEmptySubmit={files.items.length > 0}
        attachments={files.items.length > 0 ? <Attachments items={files.items} onRemove={files.remove} size="sm" variant="grid" /> : undefined}
        onRemoveLastAttachment={files.removeLast}
        onSubmit={() => void send()}
        placeholder="Ask about this file"
        submitDisabled={failed.length > 0}
        tools={
          <ComposerButton
            icon={<Paperclip />}
            label="Attach a file"
            onClick={() => files.add(mode === "fail" ? [picture(), paper()] : [picture()])}
          />
        }
      />
      <div style={rows}>
        <Button disabled={!files.uploading} onClick={() => settle(mode === "fail" ? "fail" : "finish")} size="sm" variant="outline">
          {mode === "fail" ? "Let the upload fail" : "Finish the upload"}
        </Button>
        {mode === "fail" ? (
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
        ) : null}
        <span role="status" style={note}>
          {said}
        </span>
      </div>
    </div>
  );
}

export const useAttachmentsExamples: ExampleSet = {
  examples: [
    {
      id: "adding",
      title: "A file goes up as it is added",
      description:
        "The picker, a drop and a paste add a file the same way, and its upload starts at once; three go at a time. Backspace in the empty field takes the last one away.",
      code: `const files = useAttachments({
  upload: (file, { signal, onProgress }) => api.upload(file, { signal, onProgress }),
  accept: "image/*",
  maxSize: 1_000_000,
});

<input {...files.inputProps} />
<ChatComposer
  attachments={<Attachments items={files.items} onRemove={files.remove} size="sm" variant="grid" />}
  onPasteFiles={files.add}
  onRemoveLastAttachment={files.removeLast}
  onSubmit={send}
  tools={<ComposerButton icon={<Paperclip />} label="Attach a file" onClick={files.openPicker} />}
/>`,
      render: () => <Uploads mode="add" />,
      align: "start",
    },
    {
      id: "send",
      title: "Sending waits for the files",
      description:
        "`waitForUploads` takes the files there are at that moment, and the message goes with all of them or not at all. Attach one, send, and then finish its upload.",
      code: `const send = async (text: string) => {
  const { ids, results } = await files.waitForUploads();
  await api.send(text, results);
  for (const id of ids) files.remove(id);
};`,
      render: () => <Uploads mode="send" />,
      align: "start",
    },
    {
      id: "refused-failed",
      title: "A file that is refused, and one that fails",
      description:
        "`onReject` says why a file was not added: its type, its size or how many there are. One that failed says why in its place, and `retry` sends it again.",
      code: `const files = useAttachments({
  upload,
  accept: "image/*",
  onReject: ({ file, reason }) => say(reasonOf(file, reason)),
});
const failed = files.items.filter((item) => item.status === "error");

<Button onClick={() => failed.forEach((item) => files.retry(item.id))}>Try again</Button>`,
      render: () => <Uploads mode="fail" />,
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- the callouts */

const KINDS = [
  { kind: "note", body: "The column keeps its measure while a table takes the width." },
  { kind: "tip", body: "Start from the units, then the numbers." },
  { kind: "important", body: "A message with no text cannot be sent." },
  { kind: "warning", body: "Check the deployment first: the migration moves data." },
  { kind: "caution", body: "This stops the running work and cannot be undone." },
  { kind: "example", body: "Three lines take the measure, not the page." },
  { kind: "definition", body: "The measure is the width prose is read at." },
  { kind: "summary", body: "Three layers, one order, nothing overrides by accident." },
  { kind: "question", body: "Which of these applies to a transcript?" },
] as const;

const HOST_MARKUP = `<aside class="fui-callout" data-kind="warning" role="note" aria-label="Warning">
  <p class="fui-callout-title">
    <span class="fui-callout-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </svg>
    </span>
    Warning
  </p>
  <div class="fui-callout-body">
    <p>Check the deployment first: the migration moves data.</p>
  </div>
</aside>`;

export const markdownCalloutExamples: ExampleSet = {
  examples: [
    {
      id: "every-kind",
      title: "Every kind",
      description:
        "Nine kinds on one neutral plate, and only the mark has the ink of its tone. A note, an example and a question stay muted, so that a warning is seen.",
      code: `import { MarkdownCallout } from "@fabrials/ai-ui";

export function Notes() {
  return (
    <>
      <MarkdownCallout kind="tip">
        <p>Start from the units, then the numbers.</p>
      </MarkdownCallout>
      <MarkdownCallout kind="warning">
        <p>Check the deployment first: the migration moves data.</p>
      </MarkdownCallout>
    </>
  );
}`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-2)", inlineSize: "100%" }}>
          {KINDS.map((callout) => (
            <MarkdownCallout key={callout.kind} kind={callout.kind}>
              <p>{callout.body}</p>
            </MarkdownCallout>
          ))}
        </div>
      ),
      align: "start",
    },
    {
      id: "title",
      title: "A title, and what goes inside",
      description:
        "A title of your own names the callout for a screen reader too. What is inside keeps the typography of the answer: a list, a command, a block of code.",
      code: `<MarkdownCallout kind="warning" title="Check the deployment first">
  <p>Two steps, in this order:</p>
  <ol>
    <li>Drain the queue.</li>
    <li>Run the migration.</li>
  </ol>
</MarkdownCallout>`,
      render: () => (
        <div className="fui-markdown" style={{ inlineSize: "100%" }}>
          <MarkdownCallout kind="warning" title="Check the deployment first">
            <p>Two steps, in this order:</p>
            <ol>
              <li>Drain the queue.</li>
              <li>Run the migration.</li>
            </ol>
          </MarkdownCallout>
        </div>
      ),
      align: "start",
    },
    {
      id: "host-markup",
      title: "Written by a host's own renderer",
      description:
        "No React needed: the classes and data-kind are the whole contract, and aria-label is how that markup names itself when the title is not an id on the page.",
      code: HOST_MARKUP,
      render: () => <div dangerouslySetInnerHTML={{ __html: HOST_MARKUP }} />,
      align: "start",
    },
  ],
};

/* ---------------------------------------------------------------- the keys that open */

const EFFORTS = [
  { value: "low", label: "Low", hint: "Fastest replies" },
  { value: "medium", label: "Medium", hint: "Balanced" },
  { value: "high", label: "High", hint: "Deeper reasoning, slower" },
];

function PickKey() {
  const [effort, setEffort] = useState("low");
  return <ComposerSelect label="Reasoning effort" onValueChange={setEffort} options={EFFORTS} value={effort} />;
}

function MenuKey() {
  const [web, setWeb] = useState(true);
  return (
    <ComposerMenu icon={<Terminal aria-hidden="true" />} label="More controls" menuLabel="Chat controls">
      <DropdownMenuGroup>
        <DropdownMenuLabel>Workspace</DropdownMenuLabel>
        <DropdownMenuCheckboxItem checked={web} onCheckedChange={setWeb}>
          Search the web
        </DropdownMenuCheckboxItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem>Clear the conversation</DropdownMenuItem>
    </ComposerMenu>
  );
}

export const composerSelectExamples: ExampleSet = {
  examples: [
    {
      id: "value",
      title: "A key that picks a value",
      description:
        "The key says what is chosen, and is filled away from the usual value. The list has a line and a hint for each option, and a tick on the one in use. The arrows, Home, End and typeahead come from Select.",
      code: `const [effort, setEffort] = useState("low");

<ComposerSelect
  label="Reasoning effort"
  onValueChange={setEffort}
  options={[
    { value: "low", label: "Low", hint: "Fastest replies" },
    { value: "high", label: "High", hint: "Deeper reasoning, slower" },
  ]}
  value={effort}
/>`,
      render: () => <PickKey />,
      align: "center",
    },
    {
      id: "menu",
      title: "A key that opens a menu",
      description:
        "For settings that stay and actions that happen once: a checkbox item keeps the menu open, and an item closes it and runs.",
      code: `<ComposerMenu label="More controls" menuLabel="Chat controls" icon={<Terminal />}>
  <DropdownMenuGroup>
    <DropdownMenuLabel>Workspace</DropdownMenuLabel>
    <DropdownMenuCheckboxItem checked={web} onCheckedChange={setWeb}>
      Search the web
    </DropdownMenuCheckboxItem>
  </DropdownMenuGroup>
  <DropdownMenuSeparator />
  <DropdownMenuItem>Clear the conversation</DropdownMenuItem>
</ComposerMenu>`,
      render: () => <MenuKey />,
      align: "center",
    },
  ],
};

/* ---------------------------------------------------------------- a message edited in place */

const SENT = "Ship the reading measure with the release.";

function Editor({ fail = false }: { fail?: boolean }) {
  const [text, setText] = useState(SENT);
  // Open from the start, without taking the focus of the page; the pencil opens it again, and then it does.
  const [editing, setEditing] = useState<"at first" | "again" | null>("at first");
  const pencil = useRef<HTMLButtonElement>(null);
  if (!editing)
    return (
      <ChatMessage actions={<MessageActions><EditMessageAction onClick={() => setEditing("again")} ref={pencil} /></MessageActions>} from="user" pinActions>
        {text}
      </ChatMessage>
    );
  return (
    <EditableMessage
      autoFocus={editing === "again"}
      hint="Sending it again replaces the answers after it."
      onCancel={() => setEditing(null)}
      onSubmit={async (next) => {
        if (fail) throw new Error("The message could not be sent. Check the connection and try again.");
        setText(next);
        setEditing(null);
      }}
      returnFocusRef={pencil}
      value={text}
    />
  );
}

export const editableMessageExamples: ExampleSet = {
  examples: [
    {
      id: "in-place",
      title: "Edited where it stands",
      description:
        "The editor stands where the bubble stood, with its first word where the first word was. Ctrl or Command with Enter sends, Escape leaves the message as it was, and the focus goes back to the pencil.",
      code: `{editing ? (
  <EditableMessage
    hint="Sending it again replaces the answers after it."
    onCancel={() => setEditing(false)}
    onSubmit={async (next) => {
      await api.edit(message.id, next);
      setEditing(false);
    }}
    returnFocusRef={pencil}
    value={message.text}
  />
) : (
  <ChatMessage from="user" actions={<MessageActions><EditMessageAction onClick={() => setEditing(true)} ref={pencil} /></MessageActions>}>
    {message.text}
  </ChatMessage>
)}`,
      render: () => <Editor />,
      align: "start",
    },
    {
      id: "refused",
      title: "A send that fails",
      description:
        "A promise that is rejected keeps the draft and the editor open, and its reason is said under the field. Change the message and send it to see one.",
      code: `onSubmit={async (next) => {
  const answer = await api.edit(message.id, next);
  if (!answer.ok) throw new Error(answer.reason);
}}`,
      render: () => <Editor fail />,
      align: "start",
    },
  ],
};
