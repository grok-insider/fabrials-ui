"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Square, Turtle, Volume2 } from "lucide-react";
import { Button, type ButtonProps } from "./button";
import {
  ClipError,
  classifyClipFailure,
  clipFailureFor,
  clipKey,
  clipPhase,
  clipReducer,
  initialClipState,
  type ClipEvent,
  type ClipFailure,
  type ClipFailureKind,
  type ClipPhase,
  type ClipSpeed,
  type ClipState,
} from "./clip-logic";
import { useLabels } from "./labels";
import { assignRef, classes } from "./shared";
import { createSoundSource } from "./sound-source";
import { SpeedGroup } from "./speed-group";
import { Spinner } from "./spinner";
import { Toggle } from "./toggle-group";

/** Gets a clip for the player: a `Blob`, or a URL the browser can play. It throws a `ClipError` to say why there is none. */
export type ClipLoader = (ref: string, context: { speed: ClipSpeed; signal: AbortSignal }) => Promise<Blob | string>;

export type UseClipPlayerOptions = {
  load: ClipLoader;
  /** The renderings a clip has, the usual one first. The toggle moves between the first two. */
  speeds?: readonly ClipSpeed[];
  /** Keep each loaded clip while the player lives, so a replay and a change of speed cost nothing. */
  cache?: boolean;
  onError?: (failure: ClipFailure, context: { ref: string; speed: ClipSpeed; error: unknown }) => void;
};

export type ClipPlayer = {
  state: (ref: string) => ClipPhase;
  /** Whether the clip was heard at least once. */
  played: (ref: string) => boolean;
  /** Why `ref` did not play; without a clip, why the one asked for last did not. */
  failure: (ref?: string) => ClipFailure | null;
  /** Settles once the clip is heard, or will not be: `failure` says why. */
  play: (ref: string, speed?: ClipSpeed) => Promise<void>;
  stop: () => void;
  /** Plays the clip, or stops it when it is the one loading or playing. */
  toggle: (ref: string, speed?: ClipSpeed) => void;
  /** Asks again for the clip that failed, when asking again can help. Answers the clip it asked for. */
  retry: (ref?: string) => string | null;
  speed: ClipSpeed;
  speeds: readonly ClipSpeed[];
  /** Changes the speed; what is playing stops. */
  setSpeed: (speed: ClipSpeed) => void;
  /** A clip's button says where it is, so a note that goes away can hand the focus back to it. */
  register: (ref: string, element: HTMLElement | null) => () => void;
  focus: (ref: string) => boolean;
};

const DEFAULT_SPEEDS: readonly ClipSpeed[] = ["normal", "slow"];
const noLoader: ClipLoader = () => Promise.reject(new ClipError("unavailable"));

/**
 * Plays clips the host loads. A clip is asked for by name and speed; what comes back is kept as an object URL while the player
 * lives and revoked when it goes. One clip at a time, on the page's sound bus: a second clip, a player or the microphone
 * stops this one. A load that comes back after a newer request never plays (it is kept for later), and a clip refused
 * because the allowance is spent is not asked for again.
 */
export function useClipPlayer({ load, speeds = DEFAULT_SPEEDS, cache = true, onError }: UseClipPlayerOptions): ClipPlayer {
  const [source] = useState(() => createSoundSource());
  const [state, setState] = useState<ClipState>(() => initialClipState(speeds[0] ?? "normal"));
  // The reducer's state, readable the moment it changes: a load that resolves must know at once whether it was overtaken.
  const live = useRef(state);
  const latest = useRef({ load, onError, cache });
  const anchors = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    latest.current = { load, onError, cache };
  });

  const send = useCallback((event: ClipEvent): ClipState => {
    const next = clipReducer(live.current, event);
    if (next !== live.current) {
      live.current = next;
      setState(next);
    }
    return next;
  }, []);

  // A clip that is not kept goes with its last note.
  const quiet = useCallback(() => {
    source.stop();
    if (!latest.current.cache) source.clear();
  }, [source]);

  const stop = useCallback(() => {
    quiet();
    send({ type: "stop" });
  }, [quiet, send]);

  useEffect(
    () => () => {
      stop();
      source.clear();
    },
    [source, stop],
  );

  const play = useCallback(
    async (ref: string, speed: ClipSpeed = live.current.speed) => {
      quiet();
      const { turn, now } = send({ type: "request", ref, speed });
      // Refused for the allowance before: the note says so and nothing is asked for.
      if (!now) return;
      source.claim(stop);
      const current = () => live.current.turn === turn;
      const fail = (error: unknown) => {
        const failure = classifyClipFailure(error, navigator.onLine);
        send({ type: "failed", turn, ref, speed, failure });
        if (!current()) return;
        quiet();
        latest.current.onError?.(failure, { ref, speed, error });
      };
      const key = clipKey(ref, speed);
      try {
        await source.load(key, (signal) => latest.current.load(ref, { speed, signal }));
        // Overtaken while it loaded, it does not play. Kept, it is ready for the next press.
        if (!current()) return;
        await source.play(key, (error) => {
          if (error) return fail(error);
          quiet();
          send({ type: "ended", turn });
        });
        send({ type: "playing", turn });
      } catch (error) {
        // A browser that refuses to start sound (the press was too long ago) lands here too: the next press starts it from the kept
        // copy.
        fail(error);
      }
    },
    [quiet, send, source, stop],
  );

  const toggle = useCallback(
    (ref: string, speed?: ClipSpeed) => {
      if (clipPhase(live.current, ref) !== "idle") stop();
      else void play(ref, speed);
    },
    [play, stop],
  );

  const retry = useCallback(
    (ref?: string) => {
      const failed = live.current.failed;
      if (!failed || !failed.failure.retryable || (ref !== undefined && failed.ref !== ref)) return null;
      void play(failed.ref, failed.speed);
      return failed.ref;
    },
    [play],
  );

  const setSpeed = useCallback(
    (speed: ClipSpeed) => {
      if (live.current.now) quiet();
      send({ type: "speed", speed });
    },
    [quiet, send],
  );

  const register = useCallback((ref: string, element: HTMLElement | null) => {
    if (!element) return () => {};
    anchors.current.set(ref, element);
    return () => {
      if (anchors.current.get(ref) === element) anchors.current.delete(ref);
    };
  }, []);

  const focus = useCallback((ref: string) => {
    const element = anchors.current.get(ref);
    if (!element?.isConnected) return false;
    element.focus({ preventScroll: true });
    return true;
  }, []);

  return useMemo(
    () => ({
      state: (ref: string) => clipPhase(state, ref),
      played: (ref: string) => state.played.has(ref),
      failure: (ref?: string) => clipFailureFor(state, ref),
      play,
      stop,
      toggle,
      retry,
      speed: state.speed,
      speeds,
      setSpeed,
      register,
      focus,
    }),
    [focus, play, register, retry, setSpeed, speeds, state, stop, toggle],
  );
}

export type ClipButtonLabels = {
  listen: string;
  listenAgain: string;
};

const CLIP_BUTTON_LABELS: ClipButtonLabels = { listen: "Listen", listenAgain: "Listen again" };

export type ClipButtonProps = Omit<ButtonProps, "children" | "size" | "aria-pressed" | "aria-label" | "loading"> & {
  /** The clip's name: what the loader is asked for. */
  clip: string;
  /** The player this button belongs to. Without one the button plays through its own, from `load`. */
  player?: ClipPlayer;
  load?: ClipLoader;
  /** A speed of its own; by default the player's. */
  speed?: ClipSpeed;
  /** The button's words. By default "Listen", and "Listen again" once the clip was heard. */
  label?: string;
  labels?: Partial<ClipButtonLabels>;
  size?: "sm" | "default" | "lg";
  /** Only the icon; the name is still there for a screen reader. */
  iconOnly?: boolean;
  /**
   * The name as markup, for a name that holds words in another language: they keep their own `lang` and `dir`, which an
   * `aria-label` would drop. Shown in place of `label`, and visually hidden when the button is only an icon.
   */
  labelContent?: ReactNode;
};

const ICON_SIZES = { sm: "icon-sm", default: "icon", lg: "icon-lg" } as const;

/**
 * One button for one clip: a speaker, a spinner while the clip loads, a square while it plays (`aria-pressed`); pressing
 * it again stops it. The name stays what it was, so a screen reader hears one button change state.
 */
export function ClipButton({ player, load = noLoader, ...props }: ClipButtonProps) {
  return player ? <ClipKey {...props} player={player} /> : <LoneClipKey {...props} load={load} />;
}

/** With a player of its own, which only a button that was given none pays for. */
function LoneClipKey({ load, ...props }: Omit<ClipKeyProps, "player"> & { load: ClipLoader }) {
  return <ClipKey {...props} player={useClipPlayer({ load })} />;
}

type ClipKeyProps = Omit<ClipButtonProps, "player" | "load"> & { player: ClipPlayer };

function ClipKey({
  clip,
  player,
  speed,
  label,
  labels,
  size = "default",
  iconOnly = false,
  labelContent,
  variant = "outline",
  className,
  onClick,
  ref,
  ...props
}: ClipKeyProps) {
  const { register } = player;
  const node = useRef<HTMLElement | null>(null);
  useEffect(() => register(clip, node.current), [clip, register]);
  const text = useLabels("clipButton", CLIP_BUTTON_LABELS, labels);
  const phase = player.state(clip);
  const name = label ?? (player.played(clip) ? text.listenAgain : text.listen);
  return (
    <Button
      {...props}
      aria-busy={phase === "loading" || undefined}
      aria-label={iconOnly && labelContent === undefined ? name : undefined}
      aria-pressed={phase === "playing"}
      className={classes("fui-clip-button", className)}
      data-state={phase}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) player.toggle(clip, speed);
      }}
      ref={(element) => {
        node.current = element;
        return assignRef(ref, element);
      }}
      size={iconOnly ? ICON_SIZES[size] : size}
      variant={variant}
    >
      {phase === "loading" ? (
        <Spinner aria-hidden className="fui-button-spinner" />
      ) : phase === "playing" ? (
        <Square aria-hidden fill="currentColor" />
      ) : (
        <Volume2 aria-hidden />
      )}
      {iconOnly ? (
        labelContent === undefined ? null : (
          <span className="fui-sr-only">{labelContent}</span>
        )
      ) : (
        <span>{labelContent ?? name}</span>
      )}
    </Button>
  );
}

export type SpeedToggleLabels = {
  /** The pressed button, and the second segment. */
  slow: string;
  normal: string;
  /** The name of the control with a segment for each speed. */
  speed: string;
};

const SPEED_LABELS: SpeedToggleLabels = { slow: "Slow", normal: "Normal", speed: "Speed" };

export type SpeedToggleProps = Omit<ComponentProps<"button">, "children" | "onChange" | "aria-pressed" | "value" | "defaultValue" | "ref"> & {
  player: Pick<ClipPlayer, "speed" | "speeds" | "setSpeed">;
  /** `button`: one key, pressed while the slow speed is on. `segmented`: a segment for each speed. */
  variant?: "button" | "segmented";
  /** `slow`, `normal` and the control's name; a speed with another name is labelled by that name as its key. */
  labels?: Partial<SpeedToggleLabels> & Record<string, string>;
  size?: "sm" | "default" | "lg";
};

/** The switch between a clip's usual speed and its slow one. Changing it stops what is playing. */
export function SpeedToggle({ player, variant = "button", labels, size = "default", ...props }: SpeedToggleProps) {
  const text: SpeedToggleLabels & Record<string, string> = useLabels("speedToggle", SPEED_LABELS, labels);
  const [usual, slow] = player.speeds;
  if (usual === undefined || slow === undefined) return null;
  if (variant === "segmented")
    return (
      <SpeedGroup
        {...(props as object)}
        aria-label={props["aria-label"] ?? (props["aria-labelledby"] ? undefined : text.speed)}
        name={(speed) => text[speed] ?? speed}
        onValueChange={player.setSpeed}
        size={size}
        speeds={player.speeds}
        value={player.speed}
      />
    );
  return (
    <Toggle {...(props as object)} onPressedChange={(on) => player.setSpeed(on ? slow : usual)} pressed={player.speed === slow} size={size} variant="outline">
      <Turtle aria-hidden />
      {text[slow] ?? slow}
    </Toggle>
  );
}

export type ClipNoteLabels = Record<ClipFailureKind, string> & { retry: string };

const CLIP_NOTE_LABELS: ClipNoteLabels = {
  unavailable: "There is no audio for this.",
  rateLimited: "Too many requests at once. Wait a moment.",
  quota: "The audio allowance is used up for now.",
  offline: "You are offline. Check the connection.",
  failed: "The audio could not be played.",
  retry: "Try again",
};

export type ClipNoteProps = Omit<ComponentProps<"p">, "children" | "role"> & {
  player: Pick<ClipPlayer, "failure" | "retry" | "focus">;
  /** The clip the note is about. Without one, the clip asked for last. */
  clip?: string;
  labels?: Partial<ClipNoteLabels>;
};

/**
 * The line under a clip that did not play: what happened, and a way to ask again only when asking again can help. It is a
 * polite status, there from the start so the sentence is announced when it arrives; empty, it takes no room.
 */
export function ClipNote({ player, clip, labels, className, ...props }: ClipNoteProps) {
  const text = useLabels("clipNote", CLIP_NOTE_LABELS, labels);
  const failure = player.failure(clip);
  return (
    <p {...props} className={classes("fui-clip-note", className)} data-kind={failure?.kind} role="status">
      {failure ? (
        <>
          <span>{text[failure.kind]}</span>
          {failure.retryable ? (
            <button
              className="fui-clip-note-retry"
              onClick={() => {
                // The note goes as the clip is asked for again: the focus moves to the clip's button, not to nowhere.
                const asked = player.retry(clip);
                if (asked !== null) player.focus(asked);
              }}
              type="button"
            >
              {text.retry}
            </button>
          ) : null}
        </>
      ) : null}
    </p>
  );
}
