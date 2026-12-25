"use client";

import { Fragment, type ReactNode, useState } from "react";
import {
  ChatComposer,
  ChatMessage,
  Conversation,
  ConversationCheckpoint,
  ConversationCheckpoints,
  ConversationContent,
  ConversationEmpty,
  ConversationFooter,
  type ConversationProps,
  ConversationScrollButton,
  SuggestionChips,
} from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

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
            <ChatMessage from="user">
              {turn === 0 ? "Which layers does the cascade use?" : "And what does each one hold?"}
            </ChatMessage>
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
              <ChatMessage from="assistant">
                Q3-0148 and Q3-0150 are overdue. The rest of the quarter is paid, as it was in the last one.
              </ChatMessage>
            </Fragment>
          ))
        ) : (
          <ConversationEmpty
            description="Ask about the invoices of this workspace, or paste one."
            title="What do you want to know?"
          >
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
        'With `turnAnchor="start"` the question that was just sent goes near the top and its answer fills the screen under it. Nothing moves while it is read, and the key to the end comes when there is more below. Send the question to see it.',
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
        '`anchor="start"` makes it an ordinary scroller for something read from its first line, as a transcript or an export is. The key to the end still works, and `align="end"` keeps it off the words.',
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
