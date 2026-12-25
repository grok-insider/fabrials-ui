"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { prefersReducedMotion, subscribeTick } from "@fabrials/ui";

export function toTime(value: number | Date | undefined) {
  return value instanceof Date ? value.getTime() : value;
}

/**
 * Milliseconds since `startedAt` (or since the first effect), ticking while `running`. Null until mounted, so the server and
 * the first client render agree. Under reduced motion it ticks once a second instead of ten times.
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
    return subscribeTick(prefersReducedMotion() ? 1000 : 100, () => setNow(Date.now()));
  }, [start, running]);
  if (now === null || origin.current === null) return null;
  return Math.max(0, now - origin.current);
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

export function arrival(stagger: ReadonlyMap<string, number>, id: string) {
  const index = stagger.get(id);
  return index === undefined ? undefined : ({ "--fui-stagger": index } as CSSProperties);
}
