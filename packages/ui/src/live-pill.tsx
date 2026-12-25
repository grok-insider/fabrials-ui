"use client";
// Origin: the dictation pill of Timbre (Fabrials), opened over any window with a key.

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { LiveText } from "./live-text";
import { prefersReducedMotion, useReducedMotion } from "./reduced-motion";
import { classes } from "./shared";
import { loudness, type Signal } from "./signal";
import { SignalMeter } from "./signal-meter";
import { SPRING_FRAME_MS, springFrames, springTo, type Spring } from "./spring";
import { WorkingLight } from "./working-light";

export type LivePillProps = Omit<ComponentProps<"div">, "children"> & {
  /** `listening`: the bars and the light follow the voice. `working`: the words are being worked out. `done`: they are final. `failed`: there are none. */
  state: "listening" | "working" | "done" | "failed";
  /** The state in words ("Listening", "Transcribing"): said as it changes, and on screen while there is no text to show. */
  label: string;
  /** All that has been understood so far, each time it changes. */
  text?: string;
  /** How loud the voice is, 0 to 1. A signal moves the bars and the light without a render. */
  level?: number | Signal;
  /** One key at the end, such as an `IconButton` that stops it. */
  action?: ReactNode;
};

/** The rim of the plate is as bright as the voice, and never out while it listens. */
const shine = (level: number) => String(0.3 + 0.7 * loudness(level));

/**
 * What a voice is doing, over whatever page it was called from: one line that is heard, understood or lost. It keeps one height,
 * opens as the words come and is still at rest. Where it sits, when it opens and closes, Escape and the focus are the host's:
 * the pill never takes the focus.
 */
export function LivePill({ state, label, text = "", level = 0, action, className, ...props }: LivePillProps) {
  const line = useRef<HTMLSpanElement | null>(null);
  const light = useRef<HTMLSpanElement | null>(null);
  const still = useReducedMotion();
  const listening = state === "listening";
  const said = state === "failed" || (!listening && !text);
  const words = said ? label : text;

  // A pill comes with its first state, and a region that comes with its words already in it is not read.
  const [heard, setHeard] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setHeard(label), 150);
    return () => clearTimeout(timer);
  }, [label]);

  useEffect(() => {
    if (!listening || still || typeof level !== "object") return;
    const follow = () => light.current?.style.setProperty("opacity", shine(level.get()));
    follow();
    return level.subscribe(follow);
  }, [level, listening, still]);

  // The room for the words follows them on a spring. A ResizeObserver runs once they are laid out and before they are painted, so
  // no frame shows new words in the old room. The line stands at the end of the room; a margin after it, closing on the spring,
  // is all that moves: the plate and the words follow it.
  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const element = line.current!;
    const room = element.parentElement!;
    let spring: Spring | null = null;
    let motion: Animation | undefined;
    const cut = () => room.toggleAttribute("data-overflowing", element.offsetWidth > room.clientWidth + 1);
    // A window that changes size, or a phone that is turned, can take the room from words that do not change.
    const fit = () => {
      motion?.finish();
      cut();
    };
    window.addEventListener("resize", fit);
    const observer = new ResizeObserver(([entry]) => {
      const to = entry!.borderBoxSize[0]!.inlineSize;
      spring = spring && !prefersReducedMotion() ? springTo(spring, Number(motion?.currentTime ?? 0), to) : { from: to, to, velocity: 0 };
      motion?.cancel();
      motion = undefined;
      cut();
      if (spring.from === to) return;
      const frames = springFrames(spring).map((width) => `${width - to}px`);
      motion = element.animate({ marginInlineEnd: frames }, (frames.length - 1) * SPRING_FRAME_MS);
    });
    observer.observe(element, { box: "border-box" });
    return () => {
      window.removeEventListener("resize", fit);
      observer.disconnect();
      motion?.cancel();
    };
  }, []);

  return (
    <div data-slot="live-pill" {...props} className={classes("fui-live-pill", className)} data-state={state}>
      <SignalMeter level={level} state={state === "done" ? "idle" : state} />
      {/* The words read their own way, whatever the page does, or the newest would be the ones that leave. */}
      <span className="fui-live-pill-words" data-said={said ? "" : undefined} dir={words ? "auto" : undefined}>
        <span className="fui-live-pill-line" data-empty={words ? undefined : ""} ref={line}>
          {said ? <span aria-hidden="true">{label}</span> : <LiveText done={!listening} text={text} />}
        </span>
      </span>
      {action ? <span className="fui-live-pill-action">{action}</span> : null}
      {listening ? (
        <span
          aria-hidden="true"
          className="fui-live-pill-light"
          data-skeleton="hide"
          ref={light}
          style={still || typeof level === "object" ? undefined : { opacity: shine(level) }}
        />
      ) : null}
      {state === "working" || state === "failed" ? <WorkingLight state={state} /> : null}
      <span className="fui-sr-only" role="status">
        {heard}
      </span>
    </div>
  );
}
