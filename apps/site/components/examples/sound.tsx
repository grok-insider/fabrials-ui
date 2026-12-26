"use client";

import { useState } from "react";
import { Button, ClipButton, ClipError, ClipNote, RecorderPanel, SpeedToggle, Textarea, useClipPlayer, useRecorder, type ClipLoader } from "@fabrials/ui";
import { stillRecorder } from "./still-recorder";
import type { ExampleSet } from "./types";

// Synthetic sound: tones built in the page, so nothing is a person's voice, nothing comes from the network and no
// microphone is asked for.
function toneWav(frequency = 440, seconds = 1, sampleRate = 8000): Blob {
  const count = Math.round(seconds * sampleRate);
  const buffer = new ArrayBuffer(44 + count * 2);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let at = 0; at < text.length; at += 1) view.setUint8(offset + at, text.charCodeAt(at));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + count * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, count * 2, true);
  const fade = Math.min(count / 2, sampleRate * 0.02);
  for (let at = 0; at < count; at += 1) {
    const envelope = Math.min(1, at / fade, (count - 1 - at) / fade);
    view.setInt16(44 + at * 2, Math.round(Math.sin((2 * Math.PI * frequency * at) / sampleRate) * 0.2 * envelope * 32767), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

/** A stream that stands in for the microphone: an oscillator, which makes no sound on the speakers. */
async function fakeMicrophone(): Promise<MediaStream> {
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const destination = context.createMediaStreamDestination();
  oscillator.frequency.value = 330;
  gain.gain.value = 0.2;
  oscillator.connect(gain).connect(destination);
  oscillator.start();
  await context.resume().catch(() => undefined);
  for (const track of destination.stream.getAudioTracks()) {
    const stop = track.stop.bind(track);
    track.stop = () => {
      stop();
      void context.close().catch(() => undefined);
    };
  }
  return destination.stream;
}

const WORDS = ["harbour", "orchard", "quarry"] as const;

const tones: ClipLoader = async (ref, { speed }) => {
  if (ref === "missing") throw new ClipError("unavailable");
  if (ref === "busy") throw new ClipError("rateLimited");
  const step = Math.max(0, WORDS.indexOf(ref as (typeof WORDS)[number]));
  return toneWav((speed === "slow" ? 220 : 330) + step * 55, speed === "slow" ? 1.4 : 0.9);
};

function WordList() {
  const player = useClipPlayer({ load: tones });
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "100%", maxInlineSize: "22rem" }}>
      <ul style={{ display: "grid", gap: "var(--fui-space-2)", margin: 0, listStyle: "none", padding: 0 }}>
        {WORDS.map((word) => (
          <li key={word} style={{ alignItems: "center", display: "flex", gap: "var(--fui-space-3)", justifyContent: "space-between" }}>
            <span>{word}</span>
            <ClipButton clip={word} iconOnly label={`Listen to ${word}`} player={player} size="sm" />
          </li>
        ))}
      </ul>
      <div style={{ alignItems: "center", display: "flex", gap: "var(--fui-space-2)" }}>
        <ClipButton clip="harbour" label="Hear the first word" player={player} />
        <SpeedToggle player={player} />
      </div>
      <ClipNote player={player} />
    </div>
  );
}

function Failures() {
  const player = useClipPlayer({ load: tones });
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-2)", justifyItems: "start", inlineSize: "min(100%, 24rem)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--fui-space-2)" }}>
        <ClipButton clip="busy" label="A clip to ask for again" player={player} />
        <ClipButton clip="missing" label="A clip with no voice" player={player} />
      </div>
      <ClipNote player={player} />
    </div>
  );
}

export const clipButtonExamples: ExampleSet = {
  previewWidth: "form",
  preview: () => <WordList />,
  previewCode: `import {
  ClipButton,
  ClipNote,
  SpeedToggle,
  useClipPlayer,
  type ClipLoader,
} from "@fabrials/ui";

export function Words({
  words,
  loadClip,
}: {
  words: string[];
  loadClip: ClipLoader;
}) {
  const player = useClipPlayer({ load: loadClip });
  return (
    <>
      <ul>
        {words.map((word) => (
          <li key={word}>
            {word}
            <ClipButton
              clip={word}
              iconOnly
              label={\`Listen to \${word}\`}
              player={player}
              size="sm"
            />
          </li>
        ))}
      </ul>
      <ClipButton clip={words[0]} label="Hear the first word" player={player} />
      <SpeedToggle player={player} />
      <ClipNote player={player} />
    </>
  );
}`,
  examples: [
    {
      id: "alone",
      title: "One clip on its own",
      description: "Without a `player` the button plays through its own, from `load`. Its words become \"Listen again\" once the clip was heard.",
      code: `<ClipButton clip="harbour" load={loadClip} />`,
      render: () => <ClipButton clip="harbour" load={tones} />,
    },
    {
      id: "failures",
      title: "A clip that does not play",
      description:
        "The loader throws a `ClipError` to say why. `ClipNote` says it in words and offers the clip again only when that can help: here after too many requests, and not when there is no voice.",
      code: `const player = useClipPlayer({
  load: async (ref) => {
    if (ref === "busy") throw new ClipError("rateLimited");
    throw new ClipError("unavailable");
  },
});

<ClipButton clip="busy" label="A clip to ask for again" player={player} />
<ClipButton clip="missing" label="A clip with no voice" player={player} />
<ClipNote player={player} />`,
      render: () => <Failures />,
    },
    {
      id: "foreign",
      title: "Named in another language",
      description: "`labelContent` is the name as markup, so a word in another language keeps its `lang` and `dir`; on an icon-only button it is read but not shown.",
      code: `<ClipButton
  clip="marhaba"
  iconOnly
  labelContent={
    <>
      Listen to <bdi dir="rtl" lang="ar">مرحبا</bdi>
    </>
  }
  load={loadClip}
/>`,
      render: () => (
        <ClipButton
          clip="harbour"
          iconOnly
          labelContent={
            <>
              Listen to{" "}
              <bdi dir="rtl" lang="ar">
                مرحبا
              </bdi>
            </>
          }
          load={tones}
        />
      ),
    },
  ],
};

const typeInstead = <Button variant="link">Type instead</Button>;

// The stream is an oscillator, so the page records a tone and never asks for a microphone.
function SpokenAnswer() {
  const recorder = useRecorder({ getStream: fakeMicrophone, maxDurationMs: 40_000 });
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<Blob | null>(null);
  const [typing, setTyping] = useState(false);
  if (typing)
    return (
      <div style={{ display: "grid", gap: "var(--fui-space-2)", inlineSize: "100%", maxInlineSize: "28rem", justifyItems: "start" }}>
        <Textarea aria-label="Your answer" placeholder="Type your answer" rows={3} />
        <Button onClick={() => setTyping(false)} variant="link">
          Use the microphone
        </Button>
      </div>
    );
  const done = sent !== null && sent === recorder.blob;
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "100%", maxInlineSize: "28rem" }}>
      <RecorderPanel
        action={done ? null : undefined}
        fallback={
          <Button
            onClick={() => {
              recorder.reset();
              setTyping(true);
            }}
            variant="link"
          >
            Type instead
          </Button>
        }
        onSubmit={(blob) => {
          setPending(true);
          setTimeout(() => {
            setPending(false);
            setSent(blob);
          }, 1800);
        }}
        pending={pending}
        recorder={recorder}
        submitLabel="Transcribe"
      />
      {done ? <p style={{ margin: 0, fontSize: "var(--fui-text-sm)" }}>{`A take of ${Math.max(1, Math.round(sent.size / 1024))} KB reached the host.`}</p> : null}
    </div>
  );
}

function StillPanels({ statuses }: { statuses: readonly Parameters<typeof stillRecorder>[0][] }) {
  const [recorders] = useState(() => statuses.map((status) => stillRecorder(status)));
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-4)", inlineSize: "100%", maxInlineSize: "28rem" }}>
      {recorders.map((recorder) => (
        <RecorderPanel aria-label={`Recorder, ${recorder.status}`} fallback={typeInstead} key={recorder.status} recorder={recorder} />
      ))}
    </div>
  );
}

function SlowTake() {
  const [recorder] = useState(() => stillRecorder("recorded"));
  return (
    <div style={{ inlineSize: "100%", maxInlineSize: "28rem" }}>
      <RecorderPanel fallback={typeInstead} onSubmit={() => {}} pending recorder={recorder} slowAfterMs={2_000} submitLabel="Transcribe" />
    </div>
  );
}

export const recorderPanelExamples: ExampleSet = {
  previewWidth: "form",
  preview: () => <SpokenAnswer />,
  previewCode: `import { useState } from "react";
import { Button, RecorderPanel, useRecorder } from "@fabrials/ui";

export function SpokenAnswer({
  transcribe,
  typeInstead,
}: {
  transcribe: (audio: Blob) => Promise<void>;
  typeInstead: () => void;
}) {
  const recorder = useRecorder({ maxDurationMs: 40_000 });
  const [pending, setPending] = useState(false);
  return (
    <RecorderPanel
      recorder={recorder}
      submitLabel="Transcribe"
      pending={pending}
      onSubmit={async (audio) => {
        setPending(true);
        try {
          await transcribe(audio);
        } finally {
          setPending(false);
        }
      }}
      fallback={
        <Button variant="link" onClick={typeInstead}>
          Type instead
        </Button>
      }
    />
  );
}`,
  examples: [
    {
      id: "failures",
      title: "When the microphone gives nothing",
      description:
        "Blocked, missing, or a browser that cannot record: the row says what happened, the line under it what to do, and the `fallback` stays beside it. A `recorder` is a plain object, so a story or a test writes the one it wants to see, as these are.",
      code: `const blocked: Recorder = { ...recorder, status: "denied" };

<RecorderPanel
  recorder={blocked}
  fallback={<Button variant="link">Type instead</Button>}
/>`,
      render: () => <StillPanels statuses={["denied", "no-microphone", "unsupported"]} />,
    },
    {
      id: "slow",
      title: "A take the host is working on",
      description:
        "`pending` puts the working light on the row and takes its keys away. After `slowAfterMs` (8 seconds, and 2 here) the line under it says that the work is still going, and the `fallback` comes back.",
      code: `<RecorderPanel
  recorder={recorder}
  pending={pending}
  slowAfterMs={8000}
  onSubmit={send}
  submitLabel="Transcribe"
  fallback={<Button variant="link">Type instead</Button>}
/>`,
      render: () => <SlowTake />,
    },
  ],
};
