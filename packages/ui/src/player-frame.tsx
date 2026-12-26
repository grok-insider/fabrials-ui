"use client";
// What the two players and the recorder's take have in common: what the element says, its keys, the line of time, the clock, the
// volume and the speed. Internal: `media-player.tsx` has the public pieces.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type RefCallback,
  type RefObject,
} from "react";
import { OctagonX, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { buttonVariants } from "./button-variants";
import { prefersReducedMotion } from "./device";
import { formatDuration } from "./format";
import { IconKey } from "./icon-key";
import { numberFormat } from "./intl";
import { useLabels, useLocale } from "./labels";
import { bufferedEnd, keyAction, playbackProblem, SPEEDS, stepSpeed, type PlayerAction } from "./media-logic";
import { assignRef, classes } from "./shared";
import { claimSound, releaseSound } from "./sound-bus";
import { Spinner } from "./spinner";
import { clamp, dragAxis } from "./zoom-logic";

export type PlayerLabels = {
  /** What it is, said after its name. */
  videoPlayer: string;
  audioPlayer: string;
  play: string;
  pause: string;
  replay: string;
  seek: string;
  /** Where the line of time stands, in words: "5 seconds of 1 minute 10 seconds". */
  position: (time: string, length: string) => string;
  volume: string;
  mute: string;
  unmute: string;
  speed: string;
  captions: string;
  fullscreen: string;
  exitFullscreen: string;
  pictureInPicture: string;
  openFile: string;
  /** Why it does not play. */
  problems: { network: string; decode: string; source: string; other: string };
};

const LABELS: PlayerLabels = {
  videoPlayer: "video player",
  audioPlayer: "audio player",
  play: "Play",
  pause: "Pause",
  replay: "Play again",
  seek: "Seek",
  position: (time, length) => `${time} of ${length}`,
  volume: "Volume",
  mute: "Mute",
  unmute: "Unmute",
  speed: "Speed",
  captions: "Captions",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  pictureInPicture: "Picture in picture",
  openFile: "Open the file",
  problems: {
    network: "The download was cut off.",
    decode: "This browser cannot decode the file.",
    source: "The file is gone, or this browser cannot play its format.",
    other: "The file could not be played.",
  },
};

const REST = {
  playing: false,
  started: false,
  ended: false,
  waiting: false,
  /** Whole seconds, as the clock prints them. */
  time: 0,
  /** The line of time goes with the sound by itself (useGlide). */
  gliding: false,
  /** Where it stands when it does not, from 0 to 1. */
  at: 0,
  duration: 0,
  /** What has arrived, in whole percent. */
  loaded: 0,
  volume: 1,
  muted: false,
  rate: 1,
  captions: false,
  error: null as number | null,
};
type PlayerState = typeof REST;

const captionsOf = (element: HTMLMediaElement) =>
  Array.from(element.textTracks).filter((track) => track.kind === "captions" || track.kind === "subtitles");

function stateOf(element: HTMLMediaElement, was: PlayerState, held: boolean): PlayerState {
  const { currentTime, ended, volume, muted } = element;
  const playing = held || !element.paused;
  const going = !element.paused && !ended;
  const ready = element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
  const duration = Number.isFinite(element.duration) ? element.duration : 0;
  const gliding = going && ready && !element.seeking && duration > 0 && !prefersReducedMotion();
  return {
    playing,
    // From the first play until there is another file, back at the beginning too.
    started: playing || currentTime > 0 || (was.started && element.readyState > 0),
    ended,
    waiting: going && !ready,
    time: Math.floor(currentTime),
    gliding,
    at: gliding ? was.at : duration && Math.min(currentTime / duration, 1),
    duration,
    loaded: duration ? Math.round((bufferedEnd(element.buffered, currentTime) / duration) * 100) : 0,
    volume,
    muted: muted || volume === 0,
    rate: element.playbackRate,
    captions: captionsOf(element).some((track) => track.mode === "showing"),
    error: element.error ? element.error.code : null,
  };
}

const same = (one: PlayerState, other: PlayerState) => (Object.keys(one) as Array<keyof PlayerState>).every((key) => one[key] === other[key]);

const EVENTS = [
  "loadedmetadata",
  "durationchange",
  "timeupdate",
  "progress",
  "seeking",
  "seeked",
  "volumechange",
  "ratechange",
  "play",
  "playing",
  "pause",
  "waiting",
  "canplay",
  "ended",
  "error",
  "emptied",
];

/** The sound people chose stays for the next player of the page. */
const preference = { volume: 1, muted: false };

/** A wait shorter than this is not one: a mark that comes and goes with it is a flicker. */
const WAIT_MS = 400;

/** On the line of time, up and down go where right and left go, and a page is ten seconds. */
const LINE_KEYS: Record<string, string> = { ArrowUp: "ArrowRight", ArrowDown: "ArrowLeft", PageUp: "l", PageDown: "j" };

type Player = Omit<ReturnType<typeof usePlayer>, "attach">;

/**
 * What the element says is what the controls show. React hears of it only when it would be drawn otherwise: while it plays, once a second
 * for the clock, because the line of time goes by itself (useGlide).
 */
export function usePlayer<E extends HTMLMediaElement>(
  kind: "video" | "audio",
  { label, labels, muted, ref }: { label: string; labels?: Partial<PlayerLabels>; muted?: boolean; ref?: Ref<E> },
) {
  const text = useLabels("player", LABELS, labels);
  const media = useRef<E | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState(REST);
  const [late, setLate] = useState(false);
  // Stopped because a hand holds the line: it counts as playing, and goes on when the hand leaves.
  const held = useRef(false);

  const attach: RefCallback<E> = useCallback(
    (node) => {
      media.current = node;
      return assignRef(ref, node);
    },
    [ref],
  );

  const read = useCallback(() => {
    const element = media.current;
    if (!element) return;
    setState((was) => {
      const now = stateOf(element, was, held.current);
      return same(was, now) ? was : now;
    });
  }, []);

  useEffect(() => {
    const element = media.current;
    if (!element) return;
    element.volume = preference.volume;
    if (muted === undefined) element.muted = preference.muted;
    const hush = () => element.pause();
    // Only what can be heard takes the sound from another: a silent video leaves the voice beside it alone until it is unmuted.
    const claim = () => (element.paused || element.muted || element.volume === 0 ? releaseSound(element) : claimSound(element, hush));
    const claims = ["play", "pause", "volumechange"];
    for (const name of EVENTS) element.addEventListener(name, read);
    for (const name of claims) element.addEventListener(name, claim);
    read();
    return () => {
      for (const name of EVENTS) element.removeEventListener(name, read);
      for (const name of claims) element.removeEventListener(name, claim);
      releaseSound(element);
    };
  }, [muted, read]);

  useEffect(() => {
    if (!state.waiting) return;
    const timer = setTimeout(() => setLate(true), WAIT_MS);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [state.waiting]);

  const setSound = useCallback((volume: number, silent = volume === 0) => {
    const element = media.current;
    if (!element) return;
    preference.volume = element.volume = clamp(volume, 0, 1);
    preference.muted = element.muted = silent;
  }, []);

  const seek = useCallback((time: number) => {
    const element = media.current;
    if (element && Number.isFinite(element.duration)) element.currentTime = clamp(time, 0, element.duration);
  }, []);

  /** A hand on the line, from 0 to 1. The sound waits while it moves. */
  const hold = useCallback(
    (at: number) => {
      const element = media.current;
      if (!element) return;
      if (!element.paused) {
        held.current = true;
        element.pause();
      }
      seek(at * element.duration);
    },
    [seek],
  );

  const letGo = useCallback(() => {
    const element = media.current;
    if (!element || !held.current) return;
    held.current = false;
    if (element.currentTime < element.duration) void element.play().catch(() => {});
    read();
  }, [read]);

  const run = useCallback(
    (action: PlayerAction) => {
      const element = media.current;
      if (!element) return;
      switch (action.type) {
        case "toggle":
          if (element.paused) void element.play().catch(() => {});
          else element.pause();
          return;
        case "seek":
          return seek(element.currentTime + action.by);
        case "seekTo":
          return seek((element.duration * action.percent) / 100);
        case "volume":
          return setSound(element.volume + action.by);
        case "mute":
          // Unmuted with the volume at nothing it would stay silent: it comes back at half.
          return element.muted || !element.volume ? setSound(element.volume || 0.5) : setSound(element.volume, true);
        case "speed":
          element.playbackRate = stepSpeed(element.playbackRate, action.direction);
          return;
        case "captions": {
          const tracks = captionsOf(element);
          const on = tracks.some((track) => track.mode === "showing");
          tracks.forEach((track, index) => (track.mode = !on && index === 0 ? "showing" : "hidden"));
          return read();
        }
        case "fullscreen":
          if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
          else if (frame.current?.requestFullscreen) void frame.current.requestFullscreen().catch(() => {});
          // A phone fills its screen with the element alone.
          else (element as E & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
      }
    },
    [read, seek, setSound],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    // A list keeps all of its keys, a button and a link the two that press them; the rest are the player's, wherever the focus is.
    if (target.closest("select") || (target.closest("button, a") && (event.key === " " || event.key === "Enter"))) return;
    const key = (target.matches("input") && LINE_KEYS[event.key]) || event.key;
    const action = keyAction(key, { audio: kind === "audio", seekStep: state.duration < 20 ? 1 : 5 });
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    // Held down, a key that moves goes on moving; one that switches does it once.
    if (!event.repeat || "by" in action) run(action);
  };

  const focus = useCallback(() => frame.current?.focus({ preventScroll: true }), []);
  const problem = state.error === null ? null : playbackProblem(state.error, text.problems);
  const waiting = state.waiting && late;
  return {
    kind,
    text,
    media,
    attach,
    state: { ...state, waiting },
    problem,
    run,
    seek,
    setSound,
    hold,
    letGo,
    focus,
    /** The props of the root. */
    frame: {
      ref: frame,
      role: "group",
      "aria-label": label,
      "aria-roledescription": kind === "video" ? text.videoPlayer : text.audioPlayer,
      tabIndex: 0,
      "data-playing": state.playing ? "" : undefined,
      "data-state": problem ? "error" : waiting ? "waiting" : state.ended ? "ended" : state.started ? "started" : "idle",
      onKeyDown,
    },
  };
}

/**
 * While the sound goes on, the line goes with it by itself: two animations as long as it is, which the browser runs without a word from
 * React. A small difference is made up along the way instead of jumped. At rest there are none, and the line stands where its style says.
 */
function useGlide(media: RefObject<HTMLMediaElement | null>, line: RefObject<HTMLElement | null>, { gliding, duration }: PlayerState) {
  // They end in the commit that says where the line stopped: no frame is drawn between the two.
  useLayoutEffect(() => {
    const element = media.current;
    if (!gliding || !element || !line.current) return;
    const runs = Array.from(line.current.querySelectorAll(".fui-player-line-run"), (part) => {
      const run = part.animate({ translate: ["-100%", "0%"] }, { duration: duration * 1000, fill: "forwards" });
      run.currentTime = element.currentTime * 1000;
      return run;
    });
    const follow = () => {
      for (const run of runs) {
        const behind = element.currentTime * 1000 - Number(run.currentTime);
        if (Math.abs(behind) > 250) run.currentTime = element.currentTime * 1000;
        else run.updatePlaybackRate(element.playbackRate * (1 + behind / 1000));
      }
    };
    follow();
    element.addEventListener("timeupdate", follow);
    element.addEventListener("ratechange", follow);
    return () => {
      element.removeEventListener("timeupdate", follow);
      element.removeEventListener("ratechange", follow);
      for (const run of runs) run.cancel();
    };
  }, [media, line, gliding, duration]);
}

const THUMB = 12;

type LineProps = Omit<ComponentProps<"input">, "type" | "ref" | "onChange"> & {
  /** Where the thumb is, from 0 to 1. */
  at: number;
  loaded?: number;
  line?: Ref<HTMLSpanElement>;
  /** A hand on it, from 0 to 1. */
  onHold: (at: number) => void;
  onLetGo?: () => void;
  /** A value set by an assistive technology, in the units of `max`. */
  onSet: (value: number) => void;
};

/** A line with a thumb: the browser's own range for the keyboard and the names, drawn here, where a pointer lands to the pixel. */
function Line({ at, loaded = 0, line, className, disabled, onHold, onLetGo, onSet, ...props }: LineProps) {
  // A finger may be here to scroll the page: the line is its own once it goes along it, or when it lifts where it came down.
  const from = useRef<{ x: number; y: number } | null>(null);
  const point = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    onHold(clamp((event.clientX - left - THUMB / 2) / (width - THUMB), 0, 1));
  };
  const drag = (event: PointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    if (from.current) {
      const axis = dragAxis(from.current, { x: event.clientX, y: event.clientY });
      if (axis === "y" || (!axis && event.type === "pointermove")) return;
      from.current = null;
    }
    point(event);
  };
  return (
    <span
      ref={line}
      className={classes("fui-player-line", className)}
      style={{ "--fui-player-at": at, "--fui-player-loaded": loaded / 100 } as CSSProperties}
      data-disabled={disabled ? "" : undefined}
      // Chrome gives a finger to the nearest thing that answers a click. Without one here that is the key under the line.
      onClick={() => {}}
      onPointerDown={(event) => {
        if (disabled || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        from.current = event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
        if (!from.current) point(event);
      }}
      onPointerMove={drag}
      onPointerUp={drag}
      onLostPointerCapture={onLetGo}
    >
      <input {...props} type="range" min={0} disabled={disabled} onChange={(event) => onSet(event.target.valueAsNumber)} />
      <span className="fui-player-line-track">
        <span className="fui-player-line-loaded" />
        <span className="fui-player-line-run" />
      </span>
      <span className="fui-player-line-run fui-player-line-thumb" />
    </span>
  );
}

/**
 * The controls in a row: play, the line of time and the clock, then what `short` leaves out (the sound and the speed), and what a
 * player adds. It reads left to right in every language, as the browsers' own players do.
 */
export function PlayerBar({ player, short = false, children }: { player: Player; short?: boolean; children?: ReactNode }) {
  const { state, text, run } = player;
  const locale = useLocale();
  const line = useRef<HTMLSpanElement | null>(null);
  useGlide(player.media, line, state);
  const clock = (seconds: number, style?: "spoken") => formatDuration(seconds * 1000, { locale, style });
  const key = state.ended ? { label: text.replay, Icon: RotateCcw } : state.playing ? { label: text.pause, Icon: Pause } : { label: text.play, Icon: Play };
  const level = state.muted ? 0 : state.volume;
  // A stream, or a recording whose file does not say how long it is.
  const endless = state.started && !state.duration;
  const speed = (rate: number) => `${numberFormat(locale).format(rate)}×`;
  return (
    <div
      className="fui-player-bar"
      dir="ltr"
      onClick={(event: MouseEvent<HTMLElement>) => {
        // A key pressed with a mouse leaves the keyboard with the player: Space plays and stops, whatever was clicked last.
        if ((event.nativeEvent as globalThis.PointerEvent).pointerType === "mouse" && !(event.target as Element).closest("select")) player.focus();
      }}
    >
      <IconKey size="icon-sm" label={key.label} onClick={() => run({ type: "toggle" })}>
        {state.waiting && player.kind === "audio" ? <Spinner aria-hidden /> : <key.Icon aria-hidden="true" />}
      </IconKey>
      <Line
        className="fui-player-seek"
        line={line}
        at={state.at}
        loaded={state.loaded}
        disabled={!state.duration}
        max={state.duration}
        value={state.time}
        aria-label={text.seek}
        aria-valuetext={endless ? clock(state.time, "spoken") : text.position(clock(state.time, "spoken"), clock(state.duration, "spoken"))}
        onHold={player.hold}
        onLetGo={player.letGo}
        onSet={player.seek}
      />
      <span className="fui-player-clock">
        <span data-length={clock(state.duration)}>{clock(state.time)}</span>
        {endless ? null : ` / ${clock(state.duration)}`}
      </span>
      {short ? null : (
        <>
          <IconKey size="icon-sm" label={state.muted ? text.unmute : text.mute} className="fui-player-mute" onClick={() => run({ type: "mute" })}>
            {state.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </IconKey>
          <Line
            className="fui-player-volume"
            at={level}
            max={1}
            step={0.05}
            value={level}
            aria-label={text.volume}
            aria-valuetext={numberFormat(locale, { style: "percent" }).format(level)}
            onKeyDown={(event) => {
              if (/^(Arrow|Page|Home|End)/.test(event.key)) event.stopPropagation();
            }}
            onHold={player.setSound}
            onSet={player.setSound}
          />
          {/* The browser's own list over the figure: one press, and nothing of ours to load for it. */}
          <span className={buttonVariants({ variant: "ghost", size: "sm", className: "fui-player-speed" })}>
            <span aria-hidden="true">{speed(state.rate)}</span>
            <select
              aria-label={text.speed}
              value={state.rate}
              onChange={(event) => {
                if (player.media.current) player.media.current.playbackRate = Number(event.target.value);
                if (!event.target.matches(":focus-visible")) player.focus();
              }}
            >
              {[...new Set([...SPEEDS, state.rate])].sort((one, other) => one - other).map((rate) => (
                <option key={rate} value={rate}>
                  {speed(rate)}
                </option>
              ))}
            </select>
          </span>
        </>
      )}
      {children}
    </div>
  );
}

/** One line for what went wrong and, where the file is somebody's, the file itself. */
export function PlayerProblem({ player, src }: { player: Player; src?: string }) {
  return (
    <p className="fui-player-problem" role="alert">
      <OctagonX aria-hidden="true" />
      <span>
        {player.problem}
        {src ? (
          <>
            {" "}
            <a href={src} target="_blank" rel="noreferrer">
              {player.text.openFile}
            </a>
          </>
        ) : null}
      </span>
    </p>
  );
}

export type AudioPlayerProps = Omit<ComponentProps<"audio">, "controls" | "children" | "className" | "style" | "title"> & {
  src: string;
  /** The recording's name. */
  label: string;
  /** A line above the controls: a title, a speaker, a date. */
  title?: ReactNode;
  labels?: Partial<PlayerLabels>;
  className?: string;
  style?: CSSProperties;
};

/** `AudioPlayer`, and in its `short` form the take of a recorder: a row of somebody else's, with no keys for the sound and the speed. */
export function SoundFrame({ src, label, title, labels, short, className, style, ref, ...props }: AudioPlayerProps & { short?: boolean }) {
  const player = usePlayer("audio", { label, labels, muted: props.muted, ref });
  return (
    <div {...player.frame} className={classes("fui-player", "fui-audio-player", className)} style={style}>
      <audio preload="metadata" {...props} ref={player.attach} src={src} />
      {title ? <div className="fui-audio-player-title">{title}</div> : null}
      {player.problem ? <PlayerProblem player={player} src={short ? undefined : src} /> : <PlayerBar player={player} short={short} />}
    </div>
  );
}
