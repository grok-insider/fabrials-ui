"use client";

import { useEffect, useRef, useState } from "react";
import { Square } from "lucide-react";
import { Button, IconButton, Kbd, KbdGroup, LivePill, LiveText, SignalMeter, Textarea, createSignal, useAnnounce, useHotkeys } from "@fabrials/ui";
import type { ExampleSet } from "./types";

type Hear = { level: (loud: number) => void; text: (soFar: string) => void };
type Dictation = { finish: () => Promise<string>; cancel: () => void };

// All the text so far, each time. The third version is corrected by the fourth.
const HEARD = [
  "Move the review",
  "Move the review to Thursday",
  "Move the review to Thursday at 10",
  "Move the review to Thursday at ten and ask Marta",
  "Move the review to Thursday at ten and ask Marta for the two invoices",
  "Move the review to Thursday at ten and ask Marta for the two invoices that are missing.",
];

/** Stands in for a microphone and a transcriber, so nothing listens and nobody's voice is used. */
function dictate(hear: Hear): Dictation {
  let heard = 0;
  let frame = requestAnimationFrame(function speak(now) {
    const speaking = heard < HEARD.length;
    hear.level(speaking ? Math.abs(Math.sin(now / 140)) * (0.55 + 0.3 * Math.sin(now / 430)) : 0);
    if (speaking) frame = requestAnimationFrame(speak);
  });
  const words = window.setInterval(() => {
    hear.text(HEARD[heard]!);
    heard += 1;
    if (heard === HEARD.length) window.clearInterval(words);
  }, 520);
  const cancel = () => {
    window.clearInterval(words);
    cancelAnimationFrame(frame);
    hear.level(0);
  };
  return {
    cancel,
    finish: () => {
      cancel();
      return new Promise((resolve) => window.setTimeout(() => resolve(HEARD[Math.max(0, heard - 1)]!), 1100));
    },
  };
}

function Note() {
  const [level] = useState(() => createSignal());
  const [state, setState] = useState<"listening" | "working" | null>(null);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const voice = useRef<Dictation | null>(null);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const announce = useAnnounce();

  const listen = () => {
    setText("");
    setState("listening");
    voice.current = dictate({ level: level.set, text: setText });
  };
  const press = async () => {
    if (state === "working") return;
    if (!state) return listen();
    setState("working");
    const said = await voice.current!.finish();
    setNote((before) => `${before} ${said}`.trim());
    announce(said);
    setState(null);
  };
  useHotkeys({
    "alt+d": { handler: press, whenTyping: true },
    Escape: state === "listening" && {
      handler: () => {
        voice.current?.cancel();
        setState(null);
      },
      whenTyping: true,
    },
  });

  // The page opens on somebody dictating, once.
  useEffect(() => {
    voice.current = dictate({ level: level.set, text: setText });
    setState("listening");
    return () => voice.current?.cancel();
  }, [level]);

  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "100%" }}>
      <div style={{ position: "relative" }}>
        <Textarea aria-label="Note" onChange={(event) => setNote(event.target.value)} placeholder="Write, or dictate" ref={field} rows={8} value={note} />
        {state ? (
          <LivePill
            action={
              state === "listening" ? (
                <IconButton
                  label="Stop and write it"
                  onClick={() => {
                    void press();
                    field.current?.focus();
                  }}
                  shortcut={["Alt", "D"]}
                  size="icon-sm"
                  variant="secondary"
                >
                  <Square aria-hidden fill="currentColor" strokeWidth={0} />
                </IconButton>
              ) : null
            }
            label={state === "listening" ? "Listening" : "Transcribing"}
            level={level}
            state={state}
            style={{ position: "absolute", insetInline: "1rem", insetBlockEnd: "1rem", marginInline: "auto", inlineSize: "fit-content" }}
            text={text}
          />
        ) : null}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
        <Button disabled={state === "working"} focusableWhenDisabled onClick={press} size="sm" variant="outline">
          {state === "listening" ? "Stop" : "Dictate"}
        </Button>
        <KbdGroup>
          <Kbd>Alt</Kbd>
          <Kbd>D</Kbd>
        </KbdGroup>
      </div>
    </div>
  );
}

/** The versions one after another, then again: a transcript that is always being said. */
function Transcript() {
  const [heard, setHeard] = useState(HEARD.length - 1);
  useEffect(() => {
    const timer = window.setInterval(() => setHeard((last) => (last + 1) % (HEARD.length + 4)), 600);
    return () => window.clearInterval(timer);
  }, []);
  const last = Math.min(heard, HEARD.length - 1);
  return (
    <p style={{ margin: 0, minBlockSize: "4.5rem", inlineSize: "100%", maxInlineSize: "22rem" }}>
      <LiveText done={heard >= HEARD.length - 1} text={HEARD[last]!} />
    </p>
  );
}

const column = { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--fui-space-4)", justifyItems: "start" } as const;
const meterRow = { display: "flex", alignItems: "center", gap: "var(--fui-space-2)" } as const;

export const livePillExamples: ExampleSet = {
  preview: () => <Note />,
  previewCode: `import { useRef, useState } from "react";
import { Square } from "lucide-react";
import {
  IconButton,
  LivePill,
  Textarea,
  createSignal,
  useAnnounce,
  useHotkeys,
} from "@fabrials/ui";

type Dictation = { finish: () => Promise<string>; cancel: () => void };

// \`dictate\` is yours: it opens the microphone, says how loud it is
// and all the text so far, and ends with the final text.
export function Note({
  dictate,
}: {
  dictate: (hear: {
    level: (loud: number) => void;
    text: (soFar: string) => void;
  }) => Dictation;
}) {
  const [level] = useState(() => createSignal());
  const [state, setState] = useState<"listening" | "working" | null>(null);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const voice = useRef<Dictation | null>(null);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const announce = useAnnounce();

  const press = async () => {
    if (state === "working") return;
    if (!state) {
      setText("");
      setState("listening");
      voice.current = dictate({ level: level.set, text: setText });
      return;
    }
    setState("working");
    const said = await voice.current!.finish();
    setNote((before) => \`\${before} \${said}\`.trim());
    announce(said);
    setState(null);
  };
  useHotkeys({
    "alt+d": { handler: press, whenTyping: true },
    Escape: state === "listening" && {
      handler: () => {
        voice.current?.cancel();
        setState(null);
      },
      whenTyping: true,
    },
  });

  return (
    <>
      <Textarea
        aria-label="Note"
        onChange={(event) => setNote(event.target.value)}
        ref={field}
        value={note}
      />
      {state ? (
        <LivePill
          action={
            state === "listening" ? (
              <IconButton
                label="Stop and write it"
                onClick={() => {
                  void press();
                  // This key goes with the pill: the focus stays with the words.
                  field.current?.focus();
                }}
                shortcut={["Alt", "D"]}
                size="icon-sm"
                variant="secondary"
              >
                <Square aria-hidden fill="currentColor" strokeWidth={0} />
              </IconButton>
            ) : null
          }
          label={state === "listening" ? "Listening" : "Transcribing"}
          level={level}
          state={state}
          style={{
            position: "fixed",
            insetInline: "1.5rem",
            insetBlockEnd: "1.5rem",
            marginInline: "auto",
            inlineSize: "fit-content",
          }}
          text={text}
        />
      ) : null}
    </>
  );
}`,
  examples: [
    {
      id: "states",
      title: "Its four states",
      description:
        "While it listens the bars and the rim follow `level`, a number or a signal. While it works a wave passes over the bars and the working light turns. A failure is a cut line and plain words. `label` is the state in words: a screen reader hears it as it changes, and it is what the pill shows while there is no `text`.",
      code: `<LivePill state="listening" label="Listening" level={level} text={text} />
<LivePill state="working" label="Transcribing" text={text} />
<LivePill state="done" label="Done" text={text} />
<LivePill state="failed" label="The microphone is blocked" />`,
      render: () => (
        <div style={column}>
          <LivePill label="Listening" level={0.6} state="listening" text="Move the review to Thursday" />
          <LivePill label="Transcribing" state="working" text="Move the review to Thursday" />
          <LivePill label="Done" state="done" text="Move the review to Thursday." />
          <LivePill label="The microphone is blocked" state="failed" />
        </div>
      ),
    },
    {
      id: "text",
      title: "Only the words",
      description:
        "`LiveText` takes all the text so far each time it changes. A word that is on screen stays where it is and never fades again, a word whose ending is corrected keeps its beginning, and what is new comes in over the time the next version takes. It wraps and copies as the paragraph around it does. It is not a live region: announce the final text where it lands.",
      code: `<p>
  <LiveText text={text} done={final} />
</p>`,
      render: () => <Transcript />,
      align: "start",
    },
    {
      id: "meter",
      title: "Only the bars",
      description:
        "`SignalMeter` is decorative, so the words beside it say the state. `level` as a signal moves the bars without a render: `useRecorder().level` is one, and `createSignal()` makes one for a voice that comes from elsewhere.",
      code: `const recorder = useRecorder();

<SignalMeter state="listening" level={recorder.level} /> Listening
<SignalMeter state="working" /> Transcribing
<SignalMeter state="failed" /> The microphone is blocked
<SignalMeter /> Ready`,
      render: () => (
        <div style={{ ...column, gap: "var(--fui-space-2)" }}>
          <span style={meterRow}>
            <SignalMeter level={0.7} state="listening" /> Listening
          </span>
          <span style={meterRow}>
            <SignalMeter state="working" /> Transcribing
          </span>
          <span style={meterRow}>
            <SignalMeter state="failed" /> The microphone is blocked
          </span>
          <span style={meterRow}>
            <SignalMeter /> Ready
          </span>
        </div>
      ),
    },
  ],
};
