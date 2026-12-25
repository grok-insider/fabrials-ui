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
  const signal = typeof level === "object" ? level : null;
  useEffect(() => {
    if (state !== "listening" || !signal || still || !own.current) return;
    const bars = [...own.current.children] as HTMLElement[];
    let frame = 0;
    // The sway asks for frames only while there is a voice; in silence the next change of the level asks for one.
    const draw = (now: number) => {
      const loud = signal.get();
      voiceBars(loud, now).forEach((bar, at) => bars[at]!.style.setProperty("--fui-signal", bar.toFixed(3)));
      frame = loud > 0 ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const leave = signal.subscribe(wake);
    wake();
    return () => {
      leave();
      cancelAnimationFrame(frame);
      for (const bar of bars) bar.removeAttribute("style");
    };
  }, [signal, state, still]);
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
      {voiceBars(typeof level === "number" ? level : 0, 0).map((bar, at) => (
        <i key={at} style={signal || still ? undefined : ({ "--fui-signal": bar } as CSSProperties)} />
      ))}
    </span>
  );
}
