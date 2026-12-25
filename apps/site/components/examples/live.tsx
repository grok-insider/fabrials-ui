"use client";

import { useEffect, useRef, useState } from "react";
import { Square } from "lucide-react";
import { Button, IconButton, Kbd, KbdGroup, LivePill, LiveText, SignalMeter, Textarea, createSignal, useAnnounce, useHotkeys, useRecorder } from "@fabrials/ui";
import { ChatComposer, VoiceInputButton, insertDictation } from "@fabrials/ai-ui";
import { stillRecorder } from "./still-recorder";
import type { ExampleSet } from "./types";

type Heard = { text: string; settled: number };
type Hear = { level: (loud: number) => void; text: (soFar: Heard) => void };
type Dictation = { finish: () => Promise<string>; cancel: () => void };

// Each time, what is settled and what can still be corrected. The third version is, by the fourth.
const HEARD: Heard[] = [
  ["", "Move the review"],
  ["Move the review", " to Thursday"],
  ["Move the review", " to Thursday at 10"],
  ["Move the review to Thursday at ten", " and ask Marta"],
  ["Move the review to Thursday at ten", " and ask Marta for the two invoices"],
  ["Move the review to Thursday at ten and ask Marta for the two invoices", " that are missing."],
].map(([settled, draft]) => ({ text: `${settled}${draft}`, settled: settled!.length }));
const NOTHING: Heard = { text: "", settled: 0 };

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
      return new Promise((resolve) => window.setTimeout(() => resolve(HEARD[Math.max(0, heard - 1)]!.text), 1100));
    },
  };
}

function Note() {
  const [level] = useState(() => createSignal());
  const [state, setState] = useState<"listening" | "working" | null>(null);
  const [heard, setHeard] = useState(NOTHING);
  const [note, setNote] = useState("");
  const voice = useRef<Dictation | null>(null);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const announce = useAnnounce();

  const listen = () => {
    setHeard(NOTHING);
    setState("listening");
    voice.current = dictate({ level: level.set, text: setHeard });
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
    voice.current = dictate({ level: level.set, text: setHeard });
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
            settled={heard.settled}
            style={{ position: "absolute", insetInline: "1rem", insetBlockEnd: "1rem", marginInline: "auto", inlineSize: "fit-content" }}
            text={heard.text}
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

/** All of it is there, and a key says it again, one version after another. */
function Transcript() {
  const [version, setVersion] = useState(HEARD.length - 1);
  const done = version === HEARD.length - 1;
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => setVersion(version + 1), 520);
    return () => window.clearTimeout(timer);
  }, [done, version]);
  return (
    <div style={{ ...column, inlineSize: "100%" }}>
      <p style={{ margin: 0, minBlockSize: "2lh", inlineSize: "100%", maxInlineSize: "22rem" }}>
        <LiveText {...HEARD[version]!} done={done} />
      </p>
      <Button onClick={() => setVersion(0)} size="sm" variant="outline">
        Say it again
      </Button>
    </div>
  );
}

const column = { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--fui-space-4)", justifyItems: "start" } as const;
const meterRow = { display: "flex", alignItems: "center", gap: "var(--fui-space-2)" } as const;

export const livePillExamples: ExampleSet = {
  previewWidth: "form",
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

type Heard = { text: string; settled: number };
type Dictation = { finish: () => Promise<string>; cancel: () => void };

// \`dictate\` is yours: it opens the microphone, says how loud it is,
// all the text so far and how much of it is settled, and ends with the
// final text.
export function Note({
  dictate,
}: {
  dictate: (hear: {
    level: (loud: number) => void;
    text: (soFar: Heard) => void;
  }) => Dictation;
}) {
  const [level] = useState(() => createSignal());
  const [state, setState] = useState<"listening" | "working" | null>(null);
  const [heard, setHeard] = useState<Heard>({ text: "", settled: 0 });
  const [note, setNote] = useState("");
  const voice = useRef<Dictation | null>(null);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const announce = useAnnounce();

  const press = async () => {
    if (state === "working") return;
    if (!state) {
      setHeard({ text: "", settled: 0 });
      setState("listening");
      voice.current = dictate({ level: level.set, text: setHeard });
      return;
    }
    setState("working");
    try {
      const said = await voice.current!.finish();
      setNote((before) => \`\${before} \${said}\`.trim());
      announce(said);
    } finally {
      setState(null);
    }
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
          settled={heard.settled}
          text={heard.text}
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
        "While it listens the bars and the rim follow `level`, a number or a signal, and `settled` says how many characters of `text` are sure: the words after them are quieter. While it works a wave passes over the bars and the working light turns. A failure is a cut line and plain words. `label` is the state in words: a screen reader hears it as it changes, and it is what the pill shows while there is no `text`.",
      code: `<LivePill
  state="listening"
  label="Listening"
  level={level}
  text={committed + preview}
  settled={committed.length}
/>
<LivePill state="working" label="Transcribing" text={text} />
<LivePill state="done" label="Done" text={text} />
<LivePill state="failed" label="The microphone is blocked" />`,
      render: () => (
        <div style={column}>
          <LivePill label="Listening" level={0.6} settled={"Move the review".length} state="listening" text="Move the review to Thursday" />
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
        "`LiveText` takes all the text so far each time it changes. A word that is on screen stays where it is and never fades again, a word whose ending is corrected keeps its beginning, and what is new comes in over the time the next version takes. With `settled`, the words that can still be corrected are quieter, and each takes its ink where it stands once it is sure. It wraps and copies as the paragraph around it does. It is not a live region: announce the final text where it lands.",
      code: `<p>
  <LiveText
    text={committed + preview}
    settled={committed.length}
    done={final}
  />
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

/** The recorder of the page's microphone and a transcriber that is not there: what comes back says so. */
function DictatedMessage() {
  const [value, setValue] = useState("");
  return (
    <ChatComposer
      label="Message"
      onSubmit={() => setValue("")}
      onValueChange={setValue}
      placeholder="Write, or press the microphone"
      tools={
        <VoiceInputButton
          onRecorded={async (blob) => `Recorded ${Math.round(blob.size / 1024)} KB of audio. No transcription service is called.`}
          onTranscript={(text) => setValue((before) => insertDictation(before, before.length, before.length, text).value)}
        />
      }
      value={value}
    />
  );
}

const REFUSED = { status: "denied", during: "start", cause: null } as const;
const pressed = { onRecorded: async () => "", onTranscript: () => {} };

function VoiceStates() {
  const [states] = useState(() => [
    stillRecorder("idle"),
    stillRecorder("requesting"),
    stillRecorder("recording"),
    stillRecorder("recorded"),
    stillRecorder("denied", { failure: REFUSED }),
  ]);
  return (
    <div style={{ ...column, gap: "var(--fui-space-2)" }}>
      {states.map((recorder) => (
        <VoiceInputButton {...pressed} key={recorder.status} recorder={recorder} />
      ))}
    </div>
  );
}

function OwnRecorder() {
  const recorder = useRecorder({ maxDurationMs: 30_000 });
  return (
    <div style={{ ...column, justifyItems: "center" }}>
      <VoiceInputButton {...pressed} recorder={recorder} />
      {recorder.status === "recording" ? <LivePill label="Listening" level={recorder.level} state="listening" /> : null}
    </div>
  );
}

export const voiceInputExamples: ExampleSet = {
  previewWidth: "form",
  preview: () => <DictatedMessage />,
  previewCode: `import { useState } from "react";
import {
  ChatComposer,
  VoiceInputButton,
  insertDictation,
} from "@fabrials/ai-ui";

export function Message({
  transcribe,
  onSend,
}: {
  transcribe: (audio: Blob) => Promise<string>;
  onSend: (text: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <ChatComposer
      label="Message"
      onSubmit={(text) => {
        onSend(text);
        setValue("");
      }}
      onValueChange={setValue}
      tools={
        <VoiceInputButton
          onRecorded={transcribe}
          onTranscript={(text) =>
            setValue(
              (before) =>
                insertDictation(before, before.length, before.length, text)
                  .value,
            )
          }
        />
      }
      value={value}
    />
  );
}`,
  examples: [
    {
      id: "states",
      title: "Each step of the key",
      description:
        "The microphone, the browser asking for it, a voice being heard, its words being worked out, and a failure, which says what happened beside the key. Pressing it again tries again. In a composer the key opens into the room its row has left, so nothing else moves; where the sentence does not fit it is cut, and it stays whole in the tooltip, in the live region and in `onError`.",
      code: `<VoiceInputButton onRecorded={transcribe} onTranscript={insert} />`,
      render: () => <VoiceStates />,
      align: "start",
    },
    {
      id: "recorder",
      title: "With a recorder of yours",
      description:
        "Give it your own `useRecorder` for another limit or another stream, or to show the same voice somewhere else: here the pill listens to what the key records. Without a `recorder` it has its own, up to two minutes.",
      code: `const recorder = useRecorder({ maxDurationMs: 30_000 });

<VoiceInputButton recorder={recorder} onRecorded={transcribe} onTranscript={insert} />
{recorder.status === "recording" ? (
  <LivePill state="listening" label="Listening" level={recorder.level} />
) : null}`,
      render: () => <OwnRecorder />,
    },
  ],
};
