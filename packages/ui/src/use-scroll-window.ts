"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** Where a scroller stands and how much of its content it shows, in px. */
export type ScrollView = { left: number; top: number; width: number; height: number };

/** Which of the parts laid end to end holds a point. `offsets` says where each one starts and where the last one ends. */
export function partAt(offsets: readonly number[], point: number): number {
  let low = 0;
  let high = offsets.length - 2;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (offsets[middle]! <= point) low = middle;
    else high = middle - 1;
  }
  return Math.max(0, low);
}

/**
 * What a component draws of a content that is longer than its scroller: `parts` turns a view into the first and the last row
 * (and column), and the component renders again when one of those numbers changes, not at every step of the scroll. `first` is
 * the view before there is a scroller to read, on the server too; `enabled` is false for as long as there is none.
 */
export function useScrollWindow<Parts extends readonly number[]>(
  scroller: RefObject<HTMLElement | null>,
  parts: (view: ScrollView) => Parts,
  first: ScrollView,
  enabled = true,
): Parts {
  const [view, setView] = useState(first);
  const shown = parts(view);
  const read = () => {
    const node = scroller.current;
    if (!enabled || !node) return;
    const next = { left: node.scrollLeft, top: node.scrollTop, width: node.clientWidth, height: node.clientHeight };
    if (parts(next).some((part, index) => part !== shown[index])) setView(next);
  };
  // Read after every render too: rows that come or go change what stands in the view, and the browser may say nothing of it.
  const latest = useRef(read);
  useLayoutEffect(() => {
    latest.current = read;
    read();
  });
  useEffect(() => {
    const node = scroller.current;
    if (!enabled || !node) return;
    const moved = () => latest.current();
    node.addEventListener("scroll", moved, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(moved);
    observer?.observe(node);
    return () => {
      node.removeEventListener("scroll", moved);
      observer?.disconnect();
    };
  }, [enabled, scroller]);
  return shown;
}
