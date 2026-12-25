"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { formatDuration, useLocale } from "@fabrials/ui";
import { subscribeTick } from "@fabrials/ui/internal";

const toTime = (value: number | Date | undefined) => (value instanceof Date ? value.getTime() : value);

/**
 * Milliseconds since `startedAt` (or since the first effect), read once a second while `running`. Null until mounted, so the
 * server and the first client render agree.
 */
export function useWorkTime(startedAt?: number | Date, running = true): number | null {
  const start = toTime(startedAt);
  const origin = useRef<number | null>(start ?? null);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (start !== undefined) origin.current = start;
    else if (origin.current === null) origin.current = Date.now();
    setNow(Date.now());
    if (!running) return;
    return subscribeTick(1000, () => setNow(Date.now()));
  }, [start, running]);
  if (now === null || origin.current === null) return null;
  return Math.max(0, now - origin.current);
}

export type WorkTimeProps = {
  startedAt?: number | Date;
  endedAt?: number | Date;
  running?: boolean;
};

/**
 * How long the work has taken, in whole seconds from the first one on. The clock ticks in here, so nothing around it is drawn
 * again, and it is not read out. Work that ended keeps the time it reached; work that was over before it was shown has a time
 * only when both its ends are known.
 */
export function WorkTime({ startedAt, endedAt, running = true }: WorkTimeProps) {
  const locale = useLocale();
  const counted = useWorkTime(startedAt, running);
  const [seen, setSeen] = useState(running);
  if (running && !seen) setSeen(true);
  const start = toTime(startedAt);
  const end = toTime(endedAt);
  const time = !running && start !== undefined && end !== undefined ? end - start : seen ? counted : null;
  return (
    <span aria-hidden="true" className="fui-activity-time">
      {time !== null && time >= 1000 ? formatDuration(time, { style: "short", tenths: false, locale }) : null}
    </span>
  );
}

/**
 * Which items arrived after the first render, each with its place in the batch it came with (for `--fui-stagger`). Items
 * present at first render never animate: a screen people revisit shows what it has at once.
 */
export function useArrivals(ids: readonly string[]): ReadonlyMap<string, number> {
  const state = useRef<{ initial: Set<string>; stagger: Map<string, number> } | null>(null);
  if (state.current === null) state.current = { initial: new Set(ids), stagger: new Map() };
  const { initial, stagger } = state.current;
  let batch = 0;
  for (const id of ids) {
    if (initial.has(id) || stagger.has(id)) continue;
    stagger.set(id, batch);
    batch += 1;
  }
  return stagger;
}

/** The class and the style of an item of a list: one that arrived later rises into its place. */
export function arrival(stagger: ReadonlyMap<string, number>, id: string): { className?: string; style?: CSSProperties } {
  const index = stagger.get(id);
  return index === undefined ? {} : { className: "fui-rise", style: { "--fui-stagger": index } as CSSProperties };
}
