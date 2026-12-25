"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  SignalMeter,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  createSignal,
  formatDuration,
  useLabels,
  useLocale,
  useRecorder,
  type Recorder,
  type RecorderFailure,
} from "@fabrials/ui";
import { MicIcon } from "./chat-icons";
import { classes } from "./shared";

export const DEFAULT_MAX_RECORDING_MS = 120_000;

export const RECORDER_MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

export function pickRecorderMimeType(isTypeSupported: ((type: string) => boolean) | undefined): string | undefined {
  if (!isTypeSupported) return undefined;
  return RECORDER_MIME_CANDIDATES.find((type) => {
    try {
      return isTypeSupported(type);
    } catch {
      return false;
    }
  });
}

export function describeMicError(error: unknown, labels: VoiceInputLabels = {}): string {
  const text = { ...DEFAULT_LABELS, ...labels };
  const name = error instanceof Error || (typeof error === "object" && error && "name" in error) ? String((error as { name: unknown }).name) : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return text.denied;
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return text.noMicrophone;
    case "NotReadableError":
    case "TrackStartError":
      return text.busy;
    case "AbortError":
      return text.interrupted;
    default:
      return text.micFailed;
  }
}

export function insertDictation(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  text: string,
): { value: string; caret: number } {
  const trimmed = text.trim();
  const start = Math.max(0, Math.min(selectionStart, selectionEnd, value.length));
  const end = Math.max(start, Math.min(Math.max(selectionStart, selectionEnd), value.length));
  if (!trimmed) return { value, caret: end };
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before && !/\s$/.test(before) ? " " : "";
  const trail = after && !/^\s/.test(after) ? " " : "";
  const insert = `${lead}${trimmed}`;
  return { value: `${before}${insert}${trail}${after}`, caret: before.length + insert.length };
}

export function isVoiceInputSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

export type VoiceInputLabels = {
  idle?: string;
  requesting?: string;
  /** The key's name while it records. */
  recording?: string;
  transcribing?: string;
  /** What the tooltip says while it records, before the time that is left. */
  stopHint?: string;
  remaining?: (time: string) => string;
  empty?: string;
  noSpeech?: string;
  failed?: string;
  /** The microphone is blocked, by the browser or by the person. */
  denied?: string;
  noMicrophone?: string;
  /** Another app holds the microphone. */
  busy?: string;
  interrupted?: string;
  /** The microphone did not start, for a reason the browser does not name. */
  micFailed?: string;
  recordingFailed?: string;
};

const DEFAULT_LABELS: Required<VoiceInputLabels> = {
  idle: "Dictate",
  requesting: "Waiting for the microphone",
  recording: "Stop recording",
  transcribing: "Transcribing",
  stopHint: "Stop and transcribe",
  remaining: (time) => `${time} left`,
  empty: "Nothing was recorded.",
  noSpeech: "Didn't catch that. Try again.",
  failed: "The transcription failed.",
  denied: "The microphone is blocked. Allow it in the browser settings.",
  noMicrophone: "No microphone was found.",
  busy: "The microphone is in use. Close the app that uses it.",
  interrupted: "The recording was interrupted.",
  micFailed: "The microphone did not start.",
  recordingFailed: "The recording failed.",
};

const START_FAILURES = { denied: "denied", "no-microphone": "noMicrophone", busy: "busy", error: "micFailed" } as const;

/** The sentence of a failure. An interruption has no status of its own in the recorder: the browser names it. */
function failureLabel({ status, during, cause }: RecorderFailure) {
  if (during === "recording") return "recordingFailed";
  return (cause as { name?: unknown } | null)?.name === "AbortError" ? "interrupted" : START_FAILURES[status];
}

/** The recorder's statuses that are states of the key. In any other it is idle, or says what went wrong. */
const STATUS: Partial<Record<Recorder["status"], "requesting" | "recording" | "transcribing">> = {
  requesting: "requesting",
  recording: "recording",
  recorded: "transcribing",
};
/** What the bars do in each state but `idle`, where the microphone stands. */
const METER = { requesting: "idle", recording: "listening", transcribing: "working", error: "failed" } as const;

export type VoiceInputButtonProps = {
  /** Turns the recording into words. */
  onRecorded: (blob: Blob) => Promise<string>;
  onTranscript: (text: string) => void;
  /** Hears the sentence of a failure, to say it elsewhere too: in a narrow row the key cuts it. */
  onError?: (message: string, error?: unknown) => void;
  /** Hears what is not a failure, such as that nothing was heard. Without it the key says it itself. */
  onNotice?: (message: string) => void;
  /** The host's own `useRecorder`, to give it another stream or to draw its voice elsewhere too. Its limit is the one that counts. */
  recorder?: Recorder;
  maxDurationMs?: number;
  disabled?: boolean;
  labels?: VoiceInputLabels;
  /** What stands in the key's place in a browser that cannot record. Nothing by default. */
  unsupportedFallback?: ReactNode;
  className?: string;
};

/**
 * Dictation in one key: press to record, press again to stop, and the recording goes to `onRecorded` at once. The bars follow the
 * voice, then wave while the words come. A failure is said beside the key, and pressing it tries again. While it records it holds
 * the page's sound, so a clip or a player stops.
 */
export function VoiceInputButton({
  onRecorded,
  onTranscript,
  onError,
  onNotice,
  recorder: given,
  maxDurationMs,
  disabled = false,
  labels: ownLabels,
  unsupportedFallback = null,
  className,
}: VoiceInputButtonProps) {
  const labels = useLabels("voiceInput", DEFAULT_LABELS, ownLabels);
  const locale = useLocale();
  // Dictation keeps whatever was said, however short; only an empty take is dropped.
  const own = useRecorder({ maxDurationMs, minDurationMs: 0 });
  const recorder = given ?? own;
  const { blob, tooShort, failure } = recorder;
  // What went wrong after the recorder had done its part. A new recording leaves it behind.
  const [problem, setProblem] = useState<string>();
  if (problem && recorder.status !== "idle") setProblem(undefined);

  const latest = useRef({ onRecorded, onTranscript, onError, onNotice, labels, reset: recorder.reset });
  useEffect(() => {
    latest.current = { onRecorded, onTranscript, onError, onNotice, labels, reset: recorder.reset };
  });

  useEffect(() => {
    if (failure) latest.current.onError?.(latest.current.labels[failureLabel(failure)], failure.cause);
  }, [failure]);

  useEffect(() => {
    if (tooShort) (latest.current.onNotice ?? setProblem)(latest.current.labels.empty);
  }, [tooShort]);

  // The take goes straight to the host: there is no listening back in a dictation key.
  useEffect(() => {
    if (!blob) return;
    let gone = false;
    void (async () => {
      try {
        const transcript = (await latest.current.onRecorded(blob)).trim();
        if (gone) return;
        if (transcript) latest.current.onTranscript(transcript);
        else (latest.current.onNotice ?? setProblem)(latest.current.labels.noSpeech);
      } catch (cause) {
        if (gone) return;
        const message = cause instanceof Error && cause.message ? cause.message : latest.current.labels.failed;
        setProblem(message);
        latest.current.onError?.(message, cause);
      }
      latest.current.reset();
    })();
    return () => {
      gone = true;
    };
  }, [blob]);

  if (recorder.status === "unsupported") return <>{unsupportedFallback}</>;
  if (!recorder.supported) return null;

  const wrong = failure ? labels[failureLabel(failure)] : problem;
  const status = STATUS[recorder.status] ?? (wrong ? "error" : "idle");
  const busy = status === "requesting" || status === "transcribing";
  const name = status === "error" ? labels.idle : labels[status];
  const clock = (ms: number) => formatDuration(ms, { locale, hours: "never" });
  const left = labels.remaining(clock(Math.max(0, recorder.maxDurationMs - recorder.elapsedMs)));
  return (
    <span className={classes("fui-voice", className)}>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              aria-busy={busy || undefined}
              aria-disabled={busy || disabled || undefined}
              aria-label={name}
              className="fui-voice-button"
              data-status={status}
              onClick={() => {
                if (busy || disabled) return;
                if (status === "recording") recorder.stop();
                else void recorder.start();
              }}
              type="button"
            >
              {status === "idle" ? <MicIcon /> : <SignalMeter level={recorder.level} state={METER[status]} />}
              {status === "recording" ? <span className="fui-voice-text">{clock(recorder.elapsedMs)}</span> : null}
              {status === "transcribing" ? <span className="fui-voice-text">{labels.transcribing}</span> : null}
            </button>
          }
        />
        <TooltipContent>{status === "error" ? wrong : status === "recording" ? `${labels.stopHint} · ${left}` : name}</TooltipContent>
      </Tooltip>
      {status === "error" ? (
        <span aria-hidden="true" className="fui-voice-said">
          {wrong}
        </span>
      ) : null}
      <span className="fui-sr-only" role="status">
        {status === "error" ? wrong : null}
      </span>
    </span>
  );
}

export type VoiceInputStatus = "idle" | "requesting" | "recording" | "transcribing" | "error";

export type VoiceInputButtonViewProps = {
  status: VoiceInputStatus;
  elapsedMs?: number;
  maxDurationMs?: number;
  level?: number;
  error?: string;
  disabled?: boolean;
  labels?: VoiceInputLabels;
  onPress?: () => void;
  className?: string;
};

/** The key in a state it is given, for a story or a test. It records nothing. */
export function VoiceInputButtonView({ status, elapsedMs = 0, maxDurationMs = 120_000, level = 0, error, labels, onPress, ...props }: VoiceInputButtonViewProps) {
  const voice = useMemo(() => createSignal(level), [level]);
  return (
    <VoiceInputButton
      {...props}
      labels={error ? { ...labels, micFailed: error } : labels}
      onRecorded={async () => ""}
      onTranscript={() => {}}
      recorder={{
        status: status === "transcribing" ? "recorded" : status,
        elapsedMs,
        maxDurationMs,
        durationMs: 0,
        tooShort: false,
        autoStopped: false,
        level: voice,
        blob: null,
        url: null,
        failure: status === "error" ? { status: "error", during: "start", cause: null } : null,
        supported: true,
        start: async () => onPress?.(),
        stop: () => onPress?.(),
        reset: () => {},
      }}
    />
  );
}
