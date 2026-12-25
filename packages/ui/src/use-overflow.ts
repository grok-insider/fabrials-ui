"use client";

import type { RefObject } from "react";
import { useMeasured } from "./use-measured";

/** Whether a box holds more than it shows, on either axis. A pixel of slack absorbs the rounding of `scrollWidth`. */
export function overflows(node: Pick<HTMLElement, "scrollWidth" | "clientWidth" | "scrollHeight" | "clientHeight">): boolean {
  return node.scrollWidth - node.clientWidth > 1 || node.scrollHeight - node.clientHeight > 1;
}

/**
 * The `tabIndex` of a region that scrolls: `0` while its content overflows, so the keyboard can reach it and scroll it, and
 * `undefined` while everything fits, so Tab does not stop on a box with nothing to scroll. Nothing is measured on the server:
 * the first paint has no tab stop, as `ScrollArea` does.
 */
export function useOverflowTabStop(ref: RefObject<HTMLElement | null>): 0 | undefined {
  return useMeasured(ref, overflows) ? 0 : undefined;
}
