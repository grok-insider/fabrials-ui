import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Paperclip, Square } from "lucide-react";
import { ChatComposer, ComposerButton, VoiceInputButton } from "@fabrials/ai-ui";
import {
  Button,
  DirectionProvider,
  IconButton,
  LabelsProvider,
  LivePill,
  LiveText,
  RecorderPanel,
  SignalMeter,
  Textarea,
  createSignal,
  useHotkeys,
  useRecorder,
  type LivePillProps,
  type RecorderLabels,
  type RecorderPanelProps,
} from "@fabrials/ui";
import { Block, Page } from "./story-frame";
import { fakeMicrophone, stillRecorder, toneDataUri } from "./sound-fixtures";

const meta = {
  title: "Tests/Live",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const TAKE = toneDataUri(330, 1);
const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-5) var(--fui-space-6)" } as const;
const caption = { margin: 0, color: "var(--muted-foreground)", fontSize: "var(--fui-text-xs)" } as const;

function Case({ title, width, align = "start", children }: { title: string; width?: number; align?: "start" | "stretch"; children: ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--fui-space-2)", justifyItems: align, minWidth: 0, width: width && "100%", maxWidth: width }}>
      <p style={caption}>{title}</p>
      {children}
    </div>
  );
}

function Rtl({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <div dir="rtl" lang={lang}>
      <DirectionProvider direction="rtl">{children}</DirectionProvider>
    </div>
  );
}

const SAID = "Move the review to Thursday at ten and ask Marta for the two invoices";
const SAID_ARABIC = "انقل المراجعة إلى الخميس الساعة العاشرة واطلب من مرتا الفاتورتين";
/** How much of each is settled: the words after it can still be corrected. */
const SETTLED = "Move the review to Thursday at ten".length;
const SETTLED_ARABIC = "انقل المراجعة إلى الخميس الساعة العاشرة".length;
const stopKey = (label: string) => (
  <IconButton label={label} size="icon-sm" variant="secondary">
    <Square aria-hidden fill="currentColor" strokeWidth={0} />
  </IconButton>
);
const typeInstead = <Button variant="link">Type instead</Button>;

const GERMAN: Partial<RecorderLabels> = {
  title: "Gesprochene Antwort",
  record: "Aufnahme starten",
  stop: "Aufnahme beenden",
  submit: "Aufnahme verwenden",
  retry: "Erneut versuchen",
  playback: "Deine Aufnahme",
  limit: (limit) => `höchstens ${limit}`,
  of: (limit) => `von ${limit}`,
  denied: "Der Zugriff auf das Mikrofon ist blockiert",
  deniedFix: "Erlaube ihn in den Einstellungen des Browsers.",
};
const ARABIC: Partial<RecorderLabels> = {
  title: "إجابة منطوقة",
  record: "سجّل",
  stop: "إيقاف",
  again: "سجّل من جديد",
  retry: "حاول مرة أخرى",
  submit: "استخدم التسجيل",
  playback: "تسجيلك",
  recording: "جارٍ التسجيل",
  recorded: (duration) => `سُجّل ${duration}. استمع قبل أن تستخدمه.`,
  limit: (limit) => `حتى ${limit}`,
  of: (limit) => `من ${limit}`,
  denied: "الميكروفون محجوب",
  deniedFix: "اسمح به من إعدادات المتصفح.",
};

function Panel({ title, width = 358, ...props }: { title: string; width?: number } & Omit<RecorderPanelProps, "title">) {
  return (
    <Case align="stretch" title={title} width={width}>
      <RecorderPanel aria-label={`Recorder, ${title.toLowerCase()}`} fallback={typeInstead} onSubmit={() => {}} {...props} />
    </Case>
  );
}

const take = { url: TAKE, blob: new Blob(["tone"]) };
const still = {
  idle: stillRecorder("idle"),
  requesting: stillRecorder("requesting"),
  recording: stillRecorder("recording"),
  recorded: stillRecorder("recorded", take),
  limited: stillRecorder("recorded", { ...take, durationMs: 40_000, autoStopped: true }),
  short: stillRecorder("idle", { tooShort: true }),
  denied: stillRecorder("denied", { failure: { status: "denied", during: "start", cause: null } }),
  "no-microphone": stillRecorder("no-microphone"),
  busy: stillRecorder("busy"),
  error: stillRecorder("error"),
  unsupported: stillRecorder("unsupported"),
  dictated: stillRecorder("recorded"),
};

const KEY_STATES = [
  ["At rest", still.idle],
  ["Asking", still.requesting],
  ["Recording", still.recording],
  ["Transcribing", still.dictated],
  ["Failed", still.denied],
] as const;
const press = { onRecorded: async () => "", onTranscript: () => {} };

function Bench() {
  return (
    <Page
      title="Live"
      description="A voice as it is heard, understood or lost: the bars, the words, the pill that holds both, the recorder and the dictation key, each in every state. Fixed states: nothing here listens."
    >
      <Block title="The bars">
        <div style={row}>
          <Case title="Idle">
            <SignalMeter />
          </Case>
          {[0, 0.3, 0.6, 1].map((level) => (
            <Case key={level} title={`Listening, ${level}`}>
              <SignalMeter level={level} state="listening" />
            </Case>
          ))}
          <Case title="Working">
            <SignalMeter state="working" />
          </Case>
          <Case title="Failed">
            <SignalMeter state="failed" />
          </Case>
        </div>
      </Block>

      <Block title="The words">
        <div style={{ ...row, alignItems: "start" }}>
          <Case title="In a paragraph" width={288}>
            <p style={{ margin: 0 }}>
              <LiveText text={`${SAID}.`} />
            </p>
          </Case>
          <Case title="Its end can still be corrected" width={288}>
            <p style={{ margin: 0 }}>
              <LiveText settled={SETTLED} text={`${SAID}.`} />
            </p>
          </Case>
          <Case title="Arabic, with a number" width={288}>
            <p dir="rtl" lang="ar" style={{ margin: 0 }}>
              <LiveText text={`${SAID_ARABIC} رقم 1042.`} />
            </p>
          </Case>
          <Case title="Japanese" width={288}>
            <p lang="ja" style={{ margin: 0 }}>
              <LiveText text="会議を木曜日の十時に移して、マルタに請求書を二通頼んでください。" />
            </p>
          </Case>
        </div>
      </Block>

      <Block title="The pill">
        <div style={row}>
          <Case title="Listening, nothing yet">
            <LivePill label="Listening" level={0.6} state="listening" />
          </Case>
          <Case title="Listening">
            <LivePill label="Listening" level={0.6} state="listening" text="Move the review" />
          </Case>
          <Case title="Listening, older words leave">
            <LivePill label="Listening" level={0.9} state="listening" text={SAID} />
          </Case>
          <Case title="Listening, the last words can still be corrected">
            <LivePill label="Listening" level={1} settled={SETTLED} state="listening" text={SAID} />
          </Case>
          <Case title="Listening, words that run against the page">
            <LivePill label="Listening" level={0.9} state="listening" text={SAID_ARABIC} />
          </Case>
          <Case title="Listening, a quiet room">
            <LivePill label="Listening" state="listening" text="Move the review" />
          </Case>
          <Case title="With a key">
            <LivePill action={stopKey("Stop")} label="Listening" level={0.6} state="listening" text="Move the review" />
          </Case>
          <Case title="Working">
            <LivePill label="Transcribing" state="working" text={SAID} />
          </Case>
          <Case title="Working, no words">
            <LivePill label="Transcribing" state="working" />
          </Case>
          <Case title="Done">
            <LivePill label="Done" state="done" text="Move the review to Thursday." />
          </Case>
          <Case title="Failed">
            <LivePill label="The microphone is blocked" state="failed" />
          </Case>
          <Case title="Failed, with a key">
            <LivePill
              action={
                <Button size="sm" variant="ghost">
                  Try again
                </Button>
              }
              label="The microphone is blocked"
              state="failed"
            />
          </Case>
        </div>
      </Block>

      <Block title="The recorder" description="One row, one height, from the microphone to the take. What happened is on the row; what to do and the other way to answer are under it.">
        <div className="catalogue-grid">
          <Panel recorder={still.idle} title="Idle" />
          <Panel recorder={still.requesting} title="Asking for the microphone" />
          <Panel recorder={still.recording} title="Recording" />
          <Panel recorder={still.recorded} title="Recorded" />
          <Panel recorder={still.limited} title="Stopped at the limit" />
          <Panel pending recorder={still.recorded} title="Working on the take" />
          <Panel pending recorder={still.recorded} slowAfterMs={0} title="Still working" />
          <Panel recorder={still.short} title="Too short" />
          <Panel recorder={still.denied} title="Denied" />
          <Panel recorder={still["no-microphone"]} title="No microphone" />
          <Panel recorder={still.busy} title="Busy" />
          <Panel recorder={still.error} title="Error" />
          <Panel recorder={still.unsupported} title="Unsupported" />
          <Panel disabled recorder={still.recorded} title="While something else works" />
        </div>
      </Block>

      <Block title="The recorder where words do not fit" description="German words in 280 px: the row grows and nothing is cut.">
        <LabelsProvider labels={{ recorder: GERMAN }}>
          <div style={{ ...row, alignItems: "start" }}>
            <Panel recorder={still.idle} title="German, idle" width={280} />
            <Panel recorder={still.recorded} title="German, a take" width={280} />
            <Panel recorder={still.denied} title="German, denied" width={280} />
          </div>
        </LabelsProvider>
      </Block>

      <Block title="The dictation key" description="In a composer as wide as a phone of 320 px leaves it: the keys beside it keep their place in every state.">
        <div style={row}>
          {KEY_STATES.map(([title, recorder]) => (
            <VoiceInputButton {...press} key={title} recorder={recorder} />
          ))}
          <VoiceInputButton {...press} disabled recorder={still.idle} />
          <Case title="Failed, in 240 px" width={240}>
            <VoiceInputButton {...press} recorder={still.denied} />
          </Case>
        </div>
        <div className="catalogue-grid">
          {KEY_STATES.map(([title, recorder]) => (
            <Case align="stretch" key={title} title={title} width={288}>
              <ChatComposer
                label={`Message, ${title.toLowerCase()}`}
                onSubmit={() => {}}
                placeholder="Ask anything"
                tools={
                  <>
                    <ComposerButton icon={<Paperclip />} label="Attach files" />
                    <VoiceInputButton {...press} recorder={recorder} />
                  </>
                }
              />
            </Case>
          ))}
        </div>
      </Block>

      <Block title="Right to left" description="The mask, the light, the row and the key turn with the page; a clock keeps reading minutes then seconds.">
        <Rtl lang="ar">
          <div style={row}>
            <LivePill label="يستمع" level={0.9} settled={SETTLED_ARABIC} state="listening" text={SAID_ARABIC} />
            <LivePill action={stopKey("إيقاف")} label="يستمع" level={0.6} state="listening" text="انقل المراجعة" />
            <LivePill label="جارٍ التفريغ" state="working" text={SAID_ARABIC} />
            <LivePill label="الميكروفون محجوب" state="failed" />
          </div>
        </Rtl>
        <Rtl lang="ar">
          <LabelsProvider labels={{ recorder: ARABIC }} locale="ar-EG">
            <div className="catalogue-grid">
              {(["recording", "recorded", "denied"] as const).map((status) => (
                <div key={status} style={{ minWidth: 0, maxWidth: 358 }}>
                  <RecorderPanel aria-label={`المسجّل، ${status}`} fallback={<Button variant="link">اكتب بدلاً من ذلك</Button>} onSubmit={() => {}} recorder={still[status]} />
                </div>
              ))}
            </div>
          </LabelsProvider>
        </Rtl>
      </Block>
    </Page>
  );
}

// What the behaviour tests steer: a voice that says exactly what a test tells it to.
type LiveBench = {
  level: (loud: number) => void;
  /** A number in place of the signal. */
  steady: (loud: number) => void;
  text: (soFar: string, done?: boolean, settled?: number) => void;
  state: (next: LivePillProps["state"] | null, label?: string) => void;
  renders: number;
};
declare global {
  interface Window {
    __live?: LiveBench;
  }
}

function Driven() {
  const [level] = useState(() => createSignal());
  const [steady, setSteady] = useState<number>();
  const [pill, setPill] = useState<{ state: LivePillProps["state"]; label: string } | null>({ state: "listening", label: "Listening" });
  const [{ text, done, settled }, setText] = useState<{ text: string; done: boolean; settled?: number }>({ text: "", done: false });
  useEffect(() => {
    window.__live = {
      renders: window.__live?.renders ?? 0,
      level: level.set,
      steady: setSteady,
      text: (soFar, last = false, settled) => setText({ text: soFar, done: last, settled }),
      state: (state, label = "") => setPill(state && { state, label }),
    };
  }, [level]);
  useEffect(() => {
    if (window.__live) window.__live.renders += 1;
  });
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-5)" }}>
      <div data-slot="driven-pill" style={{ display: "flex", justifyContent: "center", minBlockSize: "2.375rem" }}>
        {pill ? <LivePill action={<IconButton label="Stop"><Square aria-hidden /></IconButton>} label={pill.label} level={steady ?? level} settled={settled} state={pill.state} text={text} /> : null}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 20rem))", gap: "var(--fui-space-5)" }}>
        <p data-slot="driven-text" style={{ margin: 0 }}>
          <LiveText done={done} settled={settled} text={text} />
        </p>
        <p data-slot="plain-text" style={{ margin: 0 }}>
          {text}
        </p>
      </div>
    </div>
  );
}

function OpenedByAKey() {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const toggle = () => setOpen((now) => !now);
  useHotkeys({ "alt+d": { handler: toggle, whenTyping: true }, Escape: open && { handler: () => setOpen(false), whenTyping: true } });
  return (
    <div style={{ position: "relative" }}>
      <Textarea aria-label="Note" ref={field} rows={7} />
      {open ? (
        <LivePill
          action={
            <IconButton
              label="Stop"
              onClick={() => {
                setOpen(false);
                field.current?.focus();
              }}
              size="icon-sm"
              variant="secondary"
            >
              <Square aria-hidden fill="currentColor" strokeWidth={0} />
            </IconButton>
          }
          data-slot="window-pill"
          label="Listening"
          level={0.6}
          state="listening"
          style={{ position: "absolute", insetInline: "1rem", insetBlockEnd: "1rem", marginInline: "auto", inlineSize: "fit-content" }}
          text={SAID}
        />
      ) : null}
    </div>
  );
}

function Dictated() {
  const recorder = useRecorder({ getStream: fakeMicrophone, maxDurationMs: 20_000 });
  const [value, setValue] = useState("");
  return (
    <ChatComposer
      label="Message"
      onSubmit={() => setValue("")}
      onValueChange={setValue}
      tools={<VoiceInputButton onRecorded={async (blob) => (blob.size > 0 ? "A dictated line." : "")} onTranscript={setValue} recorder={recorder} />}
      value={value}
    />
  );
}

function LivePage() {
  return (
    <Page title="Live, at work" description="The same pieces on a voice a test speaks with, and the dictation key on an oscillator, never a microphone.">
      <Block title="A pill and a paragraph" description="The paragraph on the right is plain text: the one on the left breaks its lines where it does.">
        <Driven />
      </Block>
      <Block title="Over a window, opened and closed with a key" description="Alt and D open it and close it, Escape closes it, and the focus stays in the note.">
        <OpenedByAKey />
      </Block>
      <Block title="A dictated message">
        <Dictated />
      </Block>
    </Page>
  );
}

export const Pieces: Story = { render: () => <Bench /> };
export const Live: Story = { render: () => <LivePage /> };
