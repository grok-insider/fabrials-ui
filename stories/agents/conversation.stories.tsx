import { useEffect, useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Checkbox, DescriptionDetails, DescriptionItem, DescriptionList, DescriptionTerm } from "@fabrials/ui";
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
  MessageActions,
  type ConversationProps,
} from "@fabrials/ai-ui";
import { Sample, SamplePage } from "../showcase";

// The conversation as a page: what the log does, the pieces around it, and a playground where a message sent makes it follow
// the end again.

const description =
  "The log a chat fills. It opens at the latest message, stays there while an answer streams and lets go the moment the reader scrolls. Earlier turns that load above them do not move what they read, and a rail lists their own messages.";

const QA: Array<[string, ReactNode]> = [
  [
    "Where does the rail come from?",
    <>
      From the reader's messages: it finds each <code>ChatMessage</code> with <code>from="user"</code>, and anything wrapped in a{" "}
      <code>ConversationCheckpoint</code>.
    </>,
  ],
  ["What is read out loud?", "Nothing by itself. Announce the answer from the host when it is finished: read word by word it cannot be followed."],
  ["Does the keyboard reach the log?", "While it overflows. It is one tab stop then, and Page Up, End and the arrows scroll it."],
  [
    "Where does a new question go?",
    <>
      To the end, and the log follows its answer. With <code>turnAnchor="start"</code> it goes near the top, its answer fills the screen
      under it, and nothing moves while it is read.
    </>,
  ],
];

const TURNS: Array<{ from: "user" | "assistant"; body: ReactNode }> = [
  { from: "user", body: "Which layers does the cascade use, and in what order?" },
  {
    from: "assistant",
    body: (
      <p>
        Three: base, then components, then utilities. A product adds its own sheet as a fourth layer above them, so its rules win.
      </p>
    ),
  },
  { from: "user", body: "Where do the tokens live?" },
  {
    from: "assistant",
    body: (
      <ul>
        <li>in the base layer, as custom properties on the root;</li>
        <li>a theme sets them on one element, and everything under it follows;</li>
        <li>components read them and never write a literal colour.</li>
      </ul>
    ),
  },
  { from: "user", body: "Show me the invoice table, and the query behind it." },
  {
    from: "assistant",
    body: (
      <>
        <table>
          <thead>
            <tr>
              <th scope="col">Invoice</th>
              <th scope="col">Account</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Q3-0148</td>
              <td>North quay</td>
              <td>1,240.00</td>
            </tr>
            <tr>
              <td>Q3-0150</td>
              <td>Quarry lake</td>
              <td>8,910.00</td>
            </tr>
          </tbody>
        </table>
        <pre>
          <code>{"select account, sum(amount) as billed\nfrom invoices\ngroup by account;"}</code>
        </pre>
      </>
    ),
  },
  { from: "user", body: "Which one is late?" },
  { from: "assistant", body: <p>Q3-0150, for Quarry lake. It was due on the 28th.</p> },
];

function PageBody() {
  return (
    <SamplePage description={description} title="Conversation">
      <Sample title="A thread" description="Four questions and their answers, a table and code, and a rail of the reader's own messages.">
        <div style={{ blockSize: "380px", inlineSize: "100%" }}>
          <Conversation>
            <ConversationContent>
              {TURNS.map((turn, index) => (
                <ChatMessage from={turn.from} key={index}>
                  {turn.from === "assistant" ? <div className="fui-markdown">{turn.body}</div> : turn.body}
                </ChatMessage>
              ))}
            </ConversationContent>
            <ConversationCheckpoints />
            <ConversationScrollButton />
          </Conversation>
        </div>
      </Sample>
      <Sample title="How it is put together" description="What a host asks first.">
        <DescriptionList layout="stacked">
          {QA.map(([question, answer]) => (
            <DescriptionItem key={question}>
              <DescriptionTerm>{question}</DescriptionTerm>
              <DescriptionDetails>{answer}</DescriptionDetails>
            </DescriptionItem>
          ))}
        </DescriptionList>
      </Sample>
      <Sample title="Nothing yet" description="Before its first message: a line about what to do, and the composer ready.">
        <div style={{ blockSize: "240px", inlineSize: "100%" }}>
          <Conversation>
            <ConversationEmpty description="Ask about the billing schema, or paste an invoice." />
            <ConversationFooter>
              <ChatComposer onSubmit={() => {}} placeholder="Ask anything" />
            </ConversationFooter>
          </Conversation>
        </div>
      </Sample>
    </SamplePage>
  );
}

const REPLY =
  "It watches its own content instead of a timer. Growth while it holds the end is followed at once, and a hand that scrolls up lets go. The key over the composer goes back to the latest message and says what arrived meanwhile. The rail on the side lists your own messages: press one and it comes to the top of the log, with a line of air above it.";
const WORDS = Array.from({ length: 4 }, () => REPLY).join(" ").split(" ");

type Said = { id: string; from: "user" | "assistant"; text: string };

const FIRST: Said[] = [
  { id: "q1", from: "user", text: "How does the log know that there is more?" },
  { id: "a1", from: "assistant", text: REPLY },
  { id: "q2", from: "user", text: "And where do the tokens live?" },
  { id: "a2", from: "assistant", text: "In the base layer, as custom properties on the root. A theme sets them on one element and everything under it follows." },
  { id: "q3", from: "user", text: "Does it move while I read something further up?" },
  { id: "a3", from: "assistant", text: "No. What arrives under you is counted on the key, and what loads above you leaves your line where it is. Send a message and it goes back to the end, to follow its answer." },
];

/** A message that is sent gets an answer, a word every 30 ms. */
function PlaygroundBody(args: ConversationProps) {
  const [measure, setMeasure] = useState(true);
  const [turns, setTurns] = useState(FIRST);
  const [words, setWords] = useState<number | null>(null);
  useEffect(() => {
    if (words === null) return;
    const timer = window.setTimeout(() => {
      setTurns((all) => [...all.slice(0, -1), { ...all[all.length - 1]!, text: WORDS.slice(0, words + 1).join(" ") }]);
      setWords(words + 1 < WORDS.length ? words + 1 : null);
    }, 30);
    return () => window.clearTimeout(timer);
  }, [words]);
  const send = (text: string) => {
    setTurns((all) => [...all, { id: `q${all.length}`, from: "user", text }, { id: `a${all.length}`, from: "assistant", text: "" }]);
    setWords(0);
  };
  return (
    <>
      <Checkbox checked={measure} label="The reading measure" onCheckedChange={setMeasure} />
      <div style={{ blockSize: "460px" }}>
        <Conversation stickKey={turns.length} {...args}>
          <ConversationContent measure={measure}>
            {turns.map((turn, index) => {
              const last = index === turns.length - 1;
              return (
                <ChatMessage
                  actions={
                    <MessageActions>
                      <CopyMessageAction text={turn.text} />
                    </MessageActions>
                  }
                  from={turn.from}
                  key={turn.id}
                  pinActions={last && words === null}
                  streaming={last && words !== null}
                >
                  {turn.from === "user" ? turn.text : <div className="fui-markdown">{turn.text ? <p>{turn.text}</p> : null}</div>}
                </ChatMessage>
              );
            })}
          </ConversationContent>
          <ConversationCheckpoints />
          <ConversationScrollButton />
          <ConversationFooter>
            <ChatComposer
              label="Message"
              onStop={() => setWords(null)}
              onSubmit={send}
              placeholder="Send a message"
              status={words === null ? "ready" : "streaming"}
            />
          </ConversationFooter>
        </Conversation>
      </div>
    </>
  );
}

const meta = {
  title: "Agents/Conversation",
  component: Conversation,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { anchor: "end", threshold: 48, turnAnchor: "end" },
  argTypes: {
    anchor: { control: "inline-radio", options: ["end", "start"] },
    turnAnchor: { control: "inline-radio", options: ["end", "start"] },
    threshold: { control: { type: "range", min: 0, max: 200, step: 8 } },
    stickKey: { control: false },
    actionsRef: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Conversation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <PageBody />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => <PlaygroundBody {...args} />,
};
