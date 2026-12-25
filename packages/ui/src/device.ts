"use client";
// What the device and its owner say: a media query, a window as narrow as a phone's, less motion, and whether there is a browser yet
// to ask. The server and the render that hydrates its page answer for none, so the markup agrees; what starts in the browser reads the
// real answer at once.

import { useCallback, useSyncExternalStore } from "react";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// A worker, a server and some test runners have no `matchMedia`.
const listOf = (query: string): MediaQueryList | undefined => (typeof window === "undefined" ? undefined : window.matchMedia?.(query));

/** Whether a media query matches, kept up to date. `serverValue` is the answer until there is a browser. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = listOf(query);
      list?.addEventListener("change", notify);
      return () => list?.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => listOf(query)?.matches ?? false,
    () => serverValue,
  );
}

/** A window narrower than `breakpoint` px: 768 by default, where the sidebar becomes a sheet. */
export function useIsMobile(breakpoint = 768): boolean {
  return useMediaQuery(`(max-width: ${breakpoint - 1}px)`);
}

/** Whether the reader asked for less motion, kept up to date. */
export function useReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY);
}

/** The same answer read once, for an effect, a handler or a paint. */
export function prefersReducedMotion(): boolean {
  return listOf(REDUCED_MOTION_QUERY)?.matches ?? false;
}

const neverChanges = () => () => {};

/**
 * False on the server and while the page hydrates, true afterwards. What depends on the reader's device (their time zone, their
 * locale, a stored preference) waits for it.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
}
