"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, RotateCcw } from "lucide-react";
import { ChatMessage, CopyMessageAction, MessageAction, MessageActions, MessageTimestamp } from "@fabrials/ai-ui";
import { useMediaQuery } from "@fabrials/ui";
import type { ExampleSet } from "./types";
import { ReplayButton } from "./replay";

const STYLES = {
  question: "How should a product import the shared styles?",
  answer:
    "Import the tokens, the fonts and the styles once, in that order, at the root of the app. Tailwind hosts add the bridge last, so their utilities can read the same tokens. A component never imports styles on its own.",
};
const TIDES = {
  question: "Why does the tide turn later every day?",
  answer:
    "The moon moves on along its orbit while the earth turns once, so the same shore needs some fifty minutes more to come round under it again. The two high tides of a day follow it, and each comes a little later than the one before.",
};

/** Streams `text` a word or two at a time, with a pause in the middle, as a model's answer arrives. */
function useStream(text: string, run: number) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    const words = text.split(" ");
    let index = 0;
    let timer = 0;
    setShown("");
    const next = () => {
      index += 1 + (index % 3 === 0 ? 1 : 0);
      setShown(words.slice(0, index).join(" "));
      if (index < words.length) timer = window.setTimeout(next, index === 14 ? 1400 : 90);
    };
    timer = window.setTimeout(next, 400);
    return () => window.clearTimeout(timer);
  }, [text, run]);
  return { shown, done: shown.length === text.length };
}

/** The words of `text`, each new one fading in as Streamdown does it with the numbers of the recipe below. */
function FadingWords({ text }: { text: string }) {
  const last = useRef(0);
  const arrive = useCallback((word: HTMLElement | null) => {
    if (!word) return;
    const now = performance.now();
    last.current = Math.min(Math.max(now, last.current + 24), now + 220);
    word.animate([{ opacity: 0 }, { opacity: 1 }], { delay: last.current - now, duration: 130, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" });
  }, []);
  return text.match(/\S+\s*/g)?.map((word, index) => (
    <span key={index} ref={arrive}>
      {word}
    </span>
  ));
}

function Answer({ question, answer, fading = false }: { question: string; answer: string; fading?: boolean }) {
  const [run, setRun] = useState(0);
  const { shown, done } = useStream(answer, run);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const fades = fading && !still;
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-5)", width: "min(100%, 36rem)" }}>
      <ChatMessage from="user">{question}</ChatMessage>
      <ChatMessage caret={!fades} from="assistant" streaming={!done}>
        <div className="fui-markdown" style={{ display: "grid" }}>
          <p aria-hidden="true" style={{ gridArea: "1 / 1", visibility: "hidden" }}>
            {answer}
          </p>
          <p style={{ gridArea: "1 / 1" }}>{fades ? <FadingWords key={run} text={shown} /> : shown}</p>
        </div>
      </ChatMessage>
      <ReplayButton label="Ask again" onClick={() => setRun((value) => value + 1)} />
    </div>
  );
}

function RetryKey({ label }: { label: string }) {
  return (
    <MessageActions>
      <MessageAction label={label}>
        <RotateCcw aria-hidden="true" />
      </MessageAction>
    </MessageActions>
  );
}

export const chatMessageExamples: ExampleSet = {
  preview: () => <Answer {...TIDES} />,
  previewCode: `import { ChatMessage } from "@fabrials/ai-ui";

// \`answer\` is the text received so far; \`done\` turns true when the stream ends.
export function Turn({
  question,
  answer,
  done,
}: {
  question: string;
  answer: string;
  done: boolean;
}) {
  return (
    <>
      <ChatMessage from="user">{question}</ChatMessage>
      <ChatMessage from="assistant" streaming={!done}>
        <div className="fui-markdown">
          <p>{answer}</p>
        </div>
      </ChatMessage>
    </>
  );
}`,
  examples: [
    {
      id: "words",
      title: "How words arrive",
      description:
        "Words that are already there never move, a new one fades in over 130 ms, and none waits more than 220 ms, however fast the model writes. Streamdown does it with these numbers from its version 2.6.0, the first with `maxBacklogMs`. The fade shows by itself where the answer is, so it goes without the caret. For somebody who asked for less motion Streamdown fades all the same: leave the fade out for them, and the caret comes back.",
      code: `import { Streamdown } from "streamdown";
import { ChatMessage } from "@fabrials/ai-ui";
import { useMediaQuery } from "@fabrials/ui";
import "streamdown/styles.css";

const WORDS = {
  animation: "fadeIn",
  duration: 130,
  stagger: 24,
  maxBacklogMs: 220,
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
} as const;

export function Answer({ text, done }: { text: string; done: boolean }) {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  return (
    <ChatMessage caret={still} from="assistant" streaming={!done}>
      <Streamdown
        animated={still ? false : WORDS}
        className="fui-markdown"
        isAnimating={!done}
      >
        {text}
      </Streamdown>
    </ChatMessage>
  );
}`,
      render: () => <Answer {...STYLES} fading />,
    },
    {
      id: "streaming",
      title: "While the answer arrives",
      description:
        "Without a fade, `streaming` puts a caret of the working light after the last word: solid while words arrive, blinking when none has for a while, still under reduced motion. The message is `aria-busy` until it ends, so a screen reader reads the answer once, whole. Turn it off when the stream ends.",
      code: `<ChatMessage from="assistant" streaming={!done}>
  <Markdown>{answer}</Markdown>
</ChatMessage>`,
      render: () => (
        <div style={{ width: "min(100%, 30rem)" }}>
          <ChatMessage from="assistant" streaming>
            <div className="fui-markdown">
              <p>Import the tokens, the fonts and the styles once, in that order</p>
            </div>
          </ChatMessage>
        </div>
      ),
    },
    {
      id: "actions",
      title: "A turn and its actions",
      description:
        "`actions` takes `MessageActions`: copy, edit and retry keys and the time. They come with a pointer over the message or the focus on one of them, and a touch screen always shows them; `pinActions` keeps them in view, for the last answer.",
      code: `<ChatMessage
  from="user"
  actions={
    <MessageActions>
      <CopyMessageAction text={question} />
      <MessageAction label="Edit"><Pencil /></MessageAction>
    </MessageActions>
  }
>
  {question}
</ChatMessage>
<ChatMessage
  from="assistant"
  pinActions
  actions={
    <MessageActions>
      <CopyMessageAction text={answer} />
      <MessageAction label="Retry"><RotateCcw /></MessageAction>
      <MessageTimestamp dateTime="2026-09-26T10:42:00Z" label="10:42" detail="Sep 26, 2026, 10:42" />
    </MessageActions>
  }
>
  <Markdown>{answer}</Markdown>
</ChatMessage>`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-6)", width: "min(100%, 34rem)" }}>
          <ChatMessage
            actions={
              <MessageActions>
                <CopyMessageAction text={STYLES.question} />
                <MessageAction label="Edit">
                  <Pencil aria-hidden="true" />
                </MessageAction>
              </MessageActions>
            }
            from="user"
          >
            {STYLES.question}
          </ChatMessage>
          <ChatMessage
            actions={
              <MessageActions>
                <CopyMessageAction text={STYLES.answer} />
                <MessageAction label="Retry">
                  <RotateCcw aria-hidden="true" />
                </MessageAction>
                <MessageTimestamp dateTime="2026-09-26T10:42:00Z" detail="Sep 26, 2026, 10:42" label="10:42" />
              </MessageActions>
            }
            from="assistant"
            pinActions
          >
            <div className="fui-markdown">
              <p>{STYLES.answer}</p>
            </div>
          </ChatMessage>
        </div>
      ),
    },
    {
      id: "failed",
      title: "What went wrong",
      description:
        "`error` is a line in ink under the message, beside the mark of a failure, and it is read out when it appears. Say what happened and leave the way out to a key: the draft or the half answer stays where it is.",
      code: `<ChatMessage
  from="user"
  error="Not sent: the connection was lost."
  pinActions
  actions={
    <MessageActions>
      <MessageAction label="Send again" onClick={sendAgain}><RotateCcw /></MessageAction>
    </MessageActions>
  }
>
  {question}
</ChatMessage>`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-6)", width: "min(100%, 34rem)" }}>
          <ChatMessage actions={<RetryKey label="Send again" />} error="Not sent: the connection was lost." from="user" pinActions>
            And where does the Tailwind bridge go?
          </ChatMessage>
          <ChatMessage actions={<RetryKey label="Try again" />} error="The answer stopped: the model took too long to reply." from="assistant" pinActions>
            <div className="fui-markdown">
              <p>The bridge goes after the styles, because it reads the tokens they</p>
            </div>
          </ChatMessage>
        </div>
      ),
    },
  ],
};
