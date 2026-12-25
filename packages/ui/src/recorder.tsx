"use client";
// Origin: Fabrials, 0.12, from Radiant's speaking screen (a take the speaker hears before anything leaves the device, every
// way the microphone can fail named) and the level meter of VoiceInputButton.

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "./button";
import { formatDuration } from "./format";
import { IconButton } from "./icon-button";
import { useLabels, useLocale } from "./labels";
import { AudioPlayer } from "./media-player";
import {
  canRecord,
  canStartRecording,
  classifyMicError,
  DEFAULT_MAX_RECORDING_MS,
  DEFAULT_MIN_RECORDING_MS,
  followLevel,
  initialRecorderState,
  isTake,
  pickRecordingMimeType,
  RECORDER_MIME_TYPES,
  recorderReducer,
  soundLevel,
  type MicFailure,
  type RecorderEvent,
  type RecorderState,
  type RecorderStatus,
  type RecorderTake,
} from "./recorder-logic";
import { assignRef, classes } from "./shared";
import { createSignal, type Signal } from "./signal";
import { SignalMeter } from "./signal-meter";
import { claimSound, releaseSound } from "./sound-bus";
import { WorkingLight } from "./working-light";

/** Why the microphone gave nothing: which status it led to, whether it happened on the way in or mid-take, and what the browser threw. */
export type RecorderFailure = { status: MicFailure; during: "start" | "recording"; cause: unknown };

export type UseRecorderOptions = {
  /** The recorder stops itself here. */
  maxDurationMs?: number;
  /** A shorter take is a mis-tap: it is dropped and `tooShort` says so. */
  minDurationMs?: number;
  /** The containers to ask the browser for, in order. */
  mimeTypes?: readonly string[];
  /** What is asked of the microphone. `true` asks for any. */
  constraints?: MediaTrackConstraints | boolean;
  /** A stream of the host's own instead of the microphone (a test, another source). The recorder stops its tracks when the take ends. */
  getStream?: () => Promise<MediaStream>;
  /** Measure the loudness while recording (an `AudioContext` on the stream). */
  level?: boolean;
  onLevel?: (level: number) => void;
  onError?: (failure: RecorderFailure) => void;
};

export type Recorder = {
  status: RecorderStatus;
  /** How long the take is: in whole seconds while it records, so a host renders once for each, and exactly once there is a take. */
  elapsedMs: number;
  /** How loud the voice is, 0 to 1, smoothed. The same signal for as long as the hook lives; it renders nothing by itself: hand it to a `SignalMeter`. */
  level: Signal;
  /** The take, once there is one. It stays on the device: the host decides what leaves it. */
  blob: Blob | null;
  /** An object URL of the take, to listen back. Revoked when the take is dropped. */
  url: string | null;
  durationMs: number;
  tooShort: boolean;
  autoStopped: boolean;
  failure: RecorderFailure | null;
  start: () => Promise<void>;
  stop: () => void;
  /** Back to the start: the take and the notes about it go. A browser that cannot record stays `unsupported`. */
  reset: () => void;
  /** Whether this browser can record. `false` on the server and until the page has hydrated. */
  supported: boolean;
  maxDurationMs: number;
};

const DEFAULT_CONSTRAINTS: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true };
const noSubscription = () => () => {};
const notKnownYet = () => null;

function stopTracks(stream: MediaStream | null) {
  for (const track of stream?.getTracks() ?? []) track.stop();
}

/** Runs `begin` while the page is on screen, and what it returned as the page is hidden. */
function whileShown(begin: () => () => void): () => void {
  let end: (() => void) | undefined;
  const follow = () => {
    end?.();
    end = document.visibilityState === "hidden" ? undefined : begin();
  };
  follow();
  document.addEventListener("visibilitychange", follow);
  return () => {
    document.removeEventListener("visibilitychange", follow);
    end?.();
  };
}

/** Hears how loud a stream is, once a frame while there is a voice to follow. In silence it asks for no frame: it looks ten times a second. */
function listen(stream: MediaStream, hear: (level: number) => void): () => void {
  let context: AudioContext | undefined;
  let analyser: AnalyserNode;
  try {
    context = new AudioContext();
    analyser = context.createAnalyser();
    // 43 ms of sound: several turns of the deepest voice, so a steady one measures the same at every look.
    analyser.fftSize = 2048;
    context.createMediaStreamSource(stream).connect(analyser);
  } catch {
    // Nothing to measure with, or nothing to measure: a take does not need its level.
    void context?.close();
    return () => {};
  }
  const samples = new Uint8Array(analyser.fftSize);
  let level = 0;
  let seen = performance.now();
  const end = whileShown(() => {
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (now: number) => {
      analyser.getByteTimeDomainData(samples);
      level = followLevel(level, soundLevel(samples), now - seen);
      seen = now;
      hear(level);
      if (level > 0) frame = requestAnimationFrame(look);
      else timer = setTimeout(() => look(performance.now()), 100);
    };
    look(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  });
  return () => {
    end();
    void context.close();
  };
}

/**
 * Records one take at a time and names every way it can go wrong. The take stays on the device with a URL to listen back;
 * nothing is sent anywhere. It stops itself at the limit, lets go of the microphone the moment recording ends or the
 * screen goes away, revokes the URL it made, and holds the page's sound while it listens, so no clip is recorded with it.
 */
export function useRecorder({
  maxDurationMs = DEFAULT_MAX_RECORDING_MS,
  minDurationMs = DEFAULT_MIN_RECORDING_MS,
  mimeTypes = RECORDER_MIME_TYPES,
  constraints = DEFAULT_CONSTRAINTS,
  getStream,
  level: measure = true,
  onLevel,
  onError,
}: UseRecorderOptions = {}): Recorder {
  const ownStream = getStream !== undefined;
  // Known only in the browser: the server and the hydrating render say neither "can" nor "cannot", so nothing flashes.
  const support = useSyncExternalStore<boolean | null>(
    noSubscription,
    () => canRecord({ mediaDevices: navigator.mediaDevices, MediaRecorder: window.MediaRecorder }, ownStream),
    notKnownYet,
  );
  const [state, setState] = useState<RecorderState>(initialRecorderState);
  const live = useRef(state);
  const [level] = useState(() => createSignal());
  const [failure, setFailure] = useState<RecorderFailure | null>(null);
  const [owner] = useState(() => ({}));
  const options = { minDurationMs, mimeTypes, constraints, getStream, onLevel, onError };
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const urlRef = useRef<string | null>(null);
  const alive = useRef(true);
  const attempt = useRef(0);

  const send = useCallback((event: RecorderEvent) => {
    const next = recorderReducer(live.current, event);
    if (next !== live.current) {
      live.current = next;
      setState(next);
    }
  }, []);

  const revokeUrl = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);

  const teardown = useCallback(() => {
    stopTracks(streamRef.current);
    streamRef.current = null;
    recorderRef.current = null;
    releaseSound(owner);
  }, [owner]);

  const fail = useCallback(
    (status: MicFailure, during: RecorderFailure["during"], cause: unknown) => {
      const problem: RecorderFailure = { status, during, cause };
      releaseSound(owner);
      setFailure(problem);
      send({ type: "failed", status });
      latest.current.onError?.(problem);
    },
    [owner, send],
  );

  // Drops whatever is being recorded without a take: its handlers go first, so a stop that lands late cannot touch the next recording.
  const abandon = useCallback(() => {
    attempt.current += 1;
    const recorder = recorderRef.current;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        // Already stopping.
      }
    }
    chunks.current = [];
    teardown();
  }, [teardown]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      abandon();
      revokeUrl();
    };
  }, [abandon, revokeUrl]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    try {
      recorder.stop();
    } catch (cause) {
      abandon();
      fail("error", "recording", cause);
    }
  }, [abandon, fail]);

  const recording = state.status === "recording";
  useEffect(() => {
    if (!recording) return;
    return whileShown(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const tick = () => {
        const elapsed = performance.now() - startedAt.current;
        send({ type: "tick", elapsedMs: Math.floor(elapsed / 1000) * 1000 });
        timer = setTimeout(tick, 1000 - (elapsed % 1000));
      };
      tick();
      return () => clearTimeout(timer);
    });
  }, [recording, send]);

  useEffect(() => {
    if (!recording) return;
    const reached = () => {
      send({ type: "limit" });
      stop();
    };
    const timer = setTimeout(reached, maxDurationMs - (performance.now() - startedAt.current));
    return () => clearTimeout(timer);
  }, [maxDurationMs, recording, send, stop]);

  useEffect(() => {
    const stream = streamRef.current;
    if (!recording || !measure || !stream) return;
    const end = listen(stream, (heard) => {
      level.set(heard);
      latest.current.onLevel?.(heard);
    });
    return () => {
      end();
      level.set(0);
    };
  }, [level, measure, recording]);

  const start = useCallback(async () => {
    if (!canStartRecording(live.current.status)) return;
    const asked = latest.current;
    if (!canRecord({ mediaDevices: navigator.mediaDevices, MediaRecorder: window.MediaRecorder }, asked.getStream !== undefined)) {
      send({ type: "failed", status: "unsupported" });
      return;
    }
    const mine = ++attempt.current;
    const current = () => alive.current && mine === attempt.current;
    revokeUrl();
    setFailure(null);
    send({ type: "request" });
    // A clip still playing from the speakers would be recorded as the speaker's own words: it stops before the microphone opens.
    claimSound(owner, stop);

    let stream: MediaStream;
    try {
      stream = asked.getStream ? await asked.getStream() : await navigator.mediaDevices.getUserMedia({ audio: asked.constraints });
    } catch (cause) {
      if (current()) fail(classifyMicError(cause), "start", cause);
      return;
    }
    // Overtaken while the browser asked (a reset, the screen gone): the microphone it opened is let go.
    if (!current()) {
      stopTracks(stream);
      return;
    }

    const mime = pickRecordingMimeType(
      typeof MediaRecorder.isTypeSupported === "function" ? (type) => MediaRecorder.isTypeSupported(type) : undefined,
      asked.mimeTypes,
    );
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    } catch (cause) {
      stopTracks(stream);
      fail(classifyMicError(cause), "start", cause);
      return;
    }

    streamRef.current = stream;
    recorderRef.current = recorder;
    chunks.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.current.push(event.data);
    };
    recorder.onerror = (event) => {
      abandon();
      if (alive.current) fail("error", "recording", event);
    };
    recorder.onstop = () => {
      const durationMs = Math.round(performance.now() - startedAt.current);
      teardown();
      const parts = chunks.current;
      chunks.current = [];
      if (!alive.current) return;
      const blob = new Blob(parts, { type: recorder.mimeType || mime || "audio/webm" });
      if (!isTake(durationMs, blob.size, latest.current.minDurationMs)) {
        send({ type: "stopped", take: null });
        return;
      }
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      send({ type: "stopped", take: { blob, url, durationMs } });
    };

    try {
      recorder.start(250);
    } catch (cause) {
      abandon();
      fail("error", "start", cause);
      return;
    }
    startedAt.current = performance.now();
    send({ type: "recording" });
    // Whatever began to sound while the browser asked for the microphone stops now that it listens.
    claimSound(owner, stop);
  }, [abandon, fail, owner, revokeUrl, send, stop, teardown]);

  const reset = useCallback(() => {
    abandon();
    revokeUrl();
    setFailure(null);
    send({ type: "reset" });
  }, [abandon, revokeUrl, send]);

  const status: RecorderStatus = support === false ? "unsupported" : state.status;
  return useMemo(
    () => ({
      status,
      elapsedMs: state.elapsedMs,
      level,
      blob: state.take?.blob ?? null,
      url: state.take?.url ?? null,
      durationMs: state.take?.durationMs ?? 0,
      tooShort: state.tooShort,
      autoStopped: state.autoStopped,
      failure,
      start,
      stop,
      reset,
      supported: support === true,
      maxDurationMs,
    }),
    [failure, level, maxDurationMs, reset, start, state, status, stop, support],
  );
}

/** True once `active` has lasted `afterMs`: the moment to say the work is still going. */
export function useSlow(active: boolean, afterMs = 8000): boolean {
  const [fired, setFired] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setFired(true), afterMs);
    return () => {
      clearTimeout(timer);
      setFired(false);
    };
  }, [active, afterMs]);
  return active && fired;
}

/** The words of a `RecorderPanel`. What gave nothing has two: a short sentence on the row, and under it what to do. */
export type RecorderLabels = {
  /** What is asked for. The panel's name too. */
  title: string;
  record: string;
  stop: string;
  again: string;
  /** The key that asks for the microphone again after a failure. */
  retry: string;
  /** The key that gives up waiting for the microphone. */
  cancel: string;
  submit: string;
  /** The name of the take's player. */
  playback: string;
  requesting: string;
  /** Said as it starts to record. On screen the clock says it. */
  recording: string;
  /** Said once there is a take. */
  recorded: (duration: string) => string;
  autoStopped: (limit: string) => string;
  /** Beside the title. */
  limit: (limit: string) => string;
  /** Beside the clock. */
  of: (limit: string) => string;
  pending: string;
  slow: string;
  tooShort: string;
  tooShortFix: string;
  denied: string;
  deniedFix: string;
  noMicrophone: string;
  noMicrophoneFix: string;
  busy: string;
  busyFix: string;
  error: string;
  errorFix: string;
  unsupported: string;
  unsupportedFix: string;
};

const RECORDER_LABELS: RecorderLabels = {
  title: "Spoken answer",
  record: "Record",
  stop: "Stop",
  again: "Record again",
  retry: "Try again",
  cancel: "Cancel",
  submit: "Use recording",
  playback: "Your recording",
  requesting: "Waiting for the microphone",
  recording: "Recording",
  recorded: (duration) => `Recorded ${duration}. Listen back before you use it.`,
  autoStopped: (limit) => `Stopped at the ${limit} limit.`,
  limit: (limit) => `up to ${limit}`,
  of: (limit) => `of ${limit}`,
  pending: "Transcribing",
  slow: "Still working.",
  tooShort: "That was too short",
  tooShortFix: "Record a little longer.",
  denied: "The microphone is blocked",
  deniedFix: "Allow it in the browser settings.",
  noMicrophone: "No microphone was found",
  noMicrophoneFix: "Connect one.",
  busy: "The microphone is in use",
  busyFix: "Close the app that uses it.",
  error: "The recording failed",
  errorFix: "Check the microphone.",
  unsupported: "This browser cannot record",
  unsupportedFix: "Use another browser.",
};

/** The sentence and the fix of each failure. */
const FAILURES = {
  denied: ["denied", "deniedFix"],
  "no-microphone": ["noMicrophone", "noMicrophoneFix"],
  busy: ["busy", "busyFix"],
  error: ["error", "errorFix"],
  unsupported: ["unsupported", "unsupportedFix"],
} as const;
const TOO_SHORT = ["tooShort", "tooShortFix"] as const;

/** A microphone that is already allowed opens sooner than this, and the row does not blink on its way to record. */
const ASKING_MS = 250;

const FOCUSABLE = "button, [href], [tabindex]:not([tabindex='-1'])";

/** Each step's key stands where the last one stood: the second click of a double click, or Enter held down, would press it too. */
const onePress = {
  onClickCapture: (event: MouseEvent) => {
    if (event.detail < 2) return;
    event.preventDefault();
    event.stopPropagation();
  },
  onKeyDown: (event: KeyboardEvent) => {
    if (event.repeat && event.key === "Enter") event.preventDefault();
  },
};

// A take straight from MediaRecorder carries no length (Chromium writes none into a WebM it streams), so its player would
// show no clock and could not seek. Asking for a moment far past the end makes the browser find the end; then it goes back.
function measureTake(event: SyntheticEvent<HTMLAudioElement>) {
  const element = event.currentTarget;
  if (Number.isFinite(element.duration)) return;
  const back = () => {
    element.removeEventListener("durationchange", back);
    element.currentTime = 0;
  };
  element.addEventListener("durationchange", back);
  element.currentTime = 1e101;
}

export type RecorderPanelProps = Omit<ComponentProps<"div">, "children" | "onSubmit" | "role"> & {
  /** What `useRecorder` returns. It is a plain object: a test or a story passes one it made up. */
  recorder: Recorder;
  /** Takes the recording: what happens to it (an upload, a transcription) is the host's. Without it, and without `action`, a take can only be heard or dropped. */
  onSubmit?: (blob: Blob, take: RecorderTake) => void;
  submitLabel?: string;
  /** In place of the primary key of a take; `null` for none. */
  action?: ReactNode;
  /** The host is working on the take: nothing can be done with it until it ends. */
  pending?: boolean;
  /** After how long `pending` is said to be slow. */
  slowAfterMs?: number;
  /** Another way to answer, as a link or a `Button variant="link"` ("Type instead"). It is in reach in every step. */
  fallback?: ReactNode;
  /** What stands beside the title before the first take. By default the limit; `null` for nothing. */
  hint?: ReactNode;
  /** Something else on the screen is working: no recording starts, and none is used or dropped. */
  disabled?: boolean;
  locale?: Intl.LocalesArgument;
  labels?: Partial<RecorderLabels>;
};

/**
 * The surface of a spoken answer, in one row that keeps its height: record, stop, listen back, then use the take or record again.
 * The focus goes with the key of each step, and each way a microphone can fail says what happened, what to do and how else to
 * answer. A screen reader hears each step once, never the clock.
 */
export function RecorderPanel({
  recorder,
  onSubmit,
  submitLabel,
  action,
  pending = false,
  slowAfterMs,
  fallback,
  hint,
  disabled = false,
  locale: ownLocale,
  labels,
  className,
  ref,
  ...props
}: RecorderPanelProps) {
  const text = useLabels("recorder", RECORDER_LABELS, labels);
  const locale = useLocale(ownLocale);
  const panel = useRef<HTMLDivElement | null>(null);
  const end = useRef<HTMLDivElement | null>(null);

  const { status, blob, url, durationMs } = recorder;
  const working = pending && status === "recorded";
  const slow = useSlow(working, slowAfterMs);
  const asking = useSlow(status === "requesting", ASKING_MS);
  const failure = status in FAILURES ? FAILURES[status as keyof typeof FAILURES] : null;
  const trouble = failure ?? (recorder.tooShort ? TOO_SHORT : null);
  const clock = (ms: number) => formatDuration(ms, { locale, hours: "never" });
  const limit = clock(recorder.maxDurationMs);

  // What the row says, what the note adds, and what a screen reader hears of the two.
  let words: ReactNode = (
    <>
      {text.title} {hint === null ? null : <small>{hint ?? text.limit(limit)}</small>}
    </>
  );
  let note: string | undefined;
  let said: string | undefined;
  if (trouble) {
    words = text[trouble[0]];
    note = text[trouble[1]];
    said = `${text[trouble[0]]}. ${note}`;
  } else if (asking) {
    words = said = text.requesting;
  } else if (status === "recording") {
    words = (
      <>
        {clock(recorder.elapsedMs)} <small>{text.of(limit)}</small>
      </>
    );
    said = text.recording;
  } else if (working) {
    words = text.pending;
    note = slow ? text.slow : undefined;
    said = note ?? text.pending;
  } else if (status === "recorded") {
    note = recorder.autoStopped ? text.autoStopped(limit) : undefined;
    said = [note, text.recorded(clock(durationMs))].filter(Boolean).join(" ");
  }
  const meter = failure ? "failed" : working ? "working" : status === "recording" ? "listening" : status === "requesting" ? "idle" : null;

  const own = action === undefined ? onSubmit : action;
  const step =
    status === "recording"
      ? "stop"
      : status === "recorded"
        ? working || !own
          ? null
          : "submit"
        : status === "unsupported"
          ? null
          : failure
            ? "retry"
            : asking
              ? "cancel"
              : "record";
  const press = {
    record: recorder.start,
    retry: recorder.start,
    cancel: recorder.reset,
    stop: recorder.stop,
    submit: () => {
      if (blob && url) onSubmit?.(blob, { blob, url, durationMs });
    },
  };

  // The key that had the focus goes with its step, and the next one takes it; the panel holds it while there is none. Whoever is
  // typing elsewhere, or listening back, keeps their place.
  const pressed = useRef<Element | null>(null);
  useEffect(() => {
    const held = document.activeElement;
    const lost = (held === null || held === document.body) && pressed.current?.isConnected === false;
    if (lost || held === panel.current) (end.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.current)?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div
      {...props}
      aria-label={props["aria-label"] ?? (props["aria-labelledby"] ? undefined : text.title)}
      className={classes("fui-recorder", className)}
      data-pending={working || undefined}
      data-status={status}
      ref={(element) => {
        panel.current = element;
        return assignRef(ref, element);
      }}
      role="group"
      tabIndex={-1}
    >
      <div className="fui-recorder-row" onFocus={(event) => (pressed.current = event.target)}>
        {status === "recorded" && !working ? (
          <div className="fui-recorder-take">
            {url ? <AudioPlayer label={text.playback} onLoadedMetadata={measureTake} src={url} /> : null}
            <IconButton disabled={disabled} focusableWhenDisabled label={text.again} onClick={recorder.reset} size="icon-sm">
              <Mic aria-hidden />
            </IconButton>
          </div>
        ) : (
          <>
            <span className="fui-recorder-start">{meter ? <SignalMeter level={recorder.level} state={meter} /> : <Mic aria-hidden />}</span>
            <span aria-hidden={said ? true : undefined} className="fui-recorder-words">
              {words}
            </span>
          </>
        )}
        <div className="fui-recorder-end" ref={end} {...onePress}>
          {step === "submit" && action !== undefined ? (
            action
          ) : step ? (
            <Button
              disabled={disabled && step !== "stop" && step !== "cancel"}
              focusableWhenDisabled
              key={step}
              onClick={() => void press[step]()}
              size="sm"
              variant={step === "cancel" ? "ghost" : "default"}
            >
              {step === "stop" ? <Square aria-hidden fill="currentColor" strokeWidth={0} /> : null}
              {step === "submit" ? (submitLabel ?? text.submit) : text[step]}
            </Button>
          ) : null}
        </div>
        {working ? <WorkingLight /> : null}
      </div>
      <div className="fui-recorder-note">
        {note ? <span aria-hidden="true">{note} </span> : null}
        {working && !slow ? null : fallback}
      </div>
      <span className="fui-sr-only" role="status">
        {said}
      </span>
    </div>
  );
}

export type RecorderPanelViewProps = Omit<RecorderPanelProps, "recorder" | "onSubmit" | "slowAfterMs"> &
  Partial<Pick<Recorder, "elapsedMs" | "maxDurationMs" | "durationMs" | "tooShort" | "autoStopped">> & {
    status: RecorderStatus;
    level?: number;
    takeUrl?: string | null;
    onRecord?: () => void;
    onStop?: () => void;
    onAgain?: () => void;
    onSubmit?: () => void;
    slow?: boolean;
  };

const NEVER_MS = 2 ** 31 - 1;

/** The panel in a state it is given, for a story or a test. It records nothing. */
export function RecorderPanelView({
  status,
  elapsedMs = 0,
  maxDurationMs = DEFAULT_MAX_RECORDING_MS,
  durationMs = 0,
  tooShort = false,
  autoStopped = false,
  level = 0,
  takeUrl = null,
  onRecord,
  onStop,
  onAgain,
  onSubmit,
  slow = false,
  ...props
}: RecorderPanelViewProps) {
  const voice = useMemo(() => createSignal(level), [level]);
  const [blob] = useState(() => new Blob());
  return (
    <RecorderPanel
      {...props}
      onSubmit={onSubmit && (() => onSubmit())}
      recorder={{
        status,
        elapsedMs,
        maxDurationMs,
        durationMs,
        tooShort,
        autoStopped,
        level: voice,
        blob,
        url: takeUrl,
        failure: null,
        supported: true,
        start: async () => onRecord?.(),
        stop: () => onStop?.(),
        reset: () => onAgain?.(),
      }}
      slowAfterMs={slow ? 0 : NEVER_MS}
    />
  );
}
