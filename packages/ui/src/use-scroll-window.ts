"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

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
  const latest = useRef({ parts, shown });
  useEffect(() => {
    latest.current = { parts, shown };
  });
  useEffect(() => {
    const node = scroller.current;
    if (!enabled || !node) return;
    const read = () => {
      const next = { left: node.scrollLeft, top: node.scrollTop, width: node.clientWidth, height: node.clientHeight };
      if (latest.current.parts(next).some((part, index) => part !== latest.current.shown[index])) setView(next);
    };
    read();
    node.addEventListener("scroll", read, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
    observer?.observe(node);
    return () => {
      node.removeEventListener("scroll", read);
      observer?.disconnect();
    };
  }, [enabled, scroller]);
  return shown;
}
