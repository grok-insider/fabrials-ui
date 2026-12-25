"use client";
// Origin: the dictation pill of Timbre (Fabrials).

import { useEffect, useRef, type ComponentProps, type CSSProperties } from "react";
import { useReducedMotion } from "./reduced-motion";
import { assignRef, classes } from "./shared";
import { voiceBars, type Signal } from "./signal";

export type SignalMeterProps = Omit<ComponentProps<"span">, "children"> & {
  /** `listening`: the bars follow `level`. `working`: a wave passes over them. `failed`: the line is cut. `idle`: at rest. */
  state?: "idle" | "listening" | "working" | "failed";
  /** How loud the voice is, 0 to 1. A signal moves the bars without a render; a number draws them still. */
  level?: number | Signal;
};

/**
 * Five bars that move with a voice: the sign of a microphone that hears, of its words being worked out, and of one that gave
 * nothing. Decorative: say the state in words beside it. Under reduced motion the bars stand still.
 */
export function SignalMeter({ state = "idle", level = 0, className, ref, ...props }: SignalMeterProps) {
  const own = useRef<HTMLSpanElement | null>(null);
  const still = useReducedMotion();
  const follows = state === "listening" && !still;
  const signal = follows && typeof level === "object" ? level : null;
  useEffect(() => {
    if (!signal || !own.current) return;
    const bars = [...own.current.children] as HTMLElement[];
    let frame = 0;
    let shown = true;
    // The sway asks for frames only while there is a voice and the bars are on screen; in silence the next change of the level asks for one.
    const draw = (now: number) => {
      const loud = signal.get();
      voiceBars(loud, now).forEach((bar, at) => bars[at]!.style.setProperty("--fui-signal", bar.toFixed(3)));
      frame = 0;
      if (loud > 0) wake();
    };
    const wake = () => {
      if (shown) frame ||= requestAnimationFrame(draw);
    };
    const leave = signal.subscribe(wake);
    const sight =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            shown = entries.at(-1)!.isIntersecting;
            wake();
          });
    sight?.observe(own.current);
    wake();
    return () => {
      leave();
      sight?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [signal]);
  return (
    <span
      aria-hidden="true"
      data-skeleton="block"
      data-slot="signal-meter"
      {...props}
      className={classes("fui-signal-meter", className)}
      data-state={state}
      ref={(element) => {
        own.current = element;
        return assignRef(ref, element);
      }}
    >
      {voiceBars(follows && typeof level === "number" ? level : 0, 0).map((bar, at) => (
        // What a signal wrote on a bar goes with the bar.
        <i key={signal ? `signal-${at}` : at} style={bar ? ({ "--fui-signal": bar } as CSSProperties) : undefined} />
      ))}
    </span>
  );
}
