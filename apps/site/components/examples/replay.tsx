"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@fabrials/ui";

export type Frame<T> = { at: number; state: T };

/**
 * Plays a scripted sequence of states once, as a stream would deliver them: each frame lands `at` milliseconds after the
 * start, and `replay` starts it again. It is over within five seconds, so nothing goes on moving that a reader cannot stop.
 */
export function useScript<T>(frames: readonly Frame<T>[]) {
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const timers = frames.map((frame, i) => window.setTimeout(() => setIndex(i), frame.at));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [frames, run]);
  const replay = () => {
    setIndex(0);
    setRun(run + 1);
  };
  return { state: frames[index]!.state, replay };
}

/** Always there, so nothing makes room for it when the script ends. */
export function ReplayButton({ label = "Replay", ...props }: { onClick: () => void; label?: string; disabled?: boolean }) {
  return (
    <Button size="sm" style={{ justifySelf: "start" }} variant="ghost" {...props}>
      <RotateCcw aria-hidden="true" /> {label}
    </Button>
  );
}
