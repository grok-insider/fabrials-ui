"use client";

import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "./reduced-motion";

/**
 * Keeps the chosen part of a strip that scrolls in view, the tab that is selected or the link of the current page: when a new
 * choice, or a new width, leaves it (partly) outside, the strip scrolls its own box, never the page or a dialog, until the part
 * is centred. Between those it leaves a scroll by hand alone.
 */
export function useRevealSelected(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const strip = ref.current;
    if (!enabled || !strip) return;
    const reveal = (place: boolean) => {
      const tab = strip.querySelector<HTMLElement>('[role="tab"][aria-selected="true"], a[aria-current]');
      if (!tab) return;
      const box = strip.getBoundingClientRect();
      const at = tab.getBoundingClientRect();
      if (at.left >= box.left && at.right <= box.right) return;
      // A placement is not a movement, and what a key chooses is there at once.
      const instant = place || tab.matches(":focus-visible") || prefersReducedMotion();
      // Physical geometry, so the same delta is right in left-to-right and right-to-left lists.
      strip.scrollBy({ left: at.left + at.width / 2 - (box.left + box.width / 2), behavior: instant ? "auto" : "smooth" });
    };
    const widths = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => reveal(true));
    widths?.observe(strip);
    const selections = new MutationObserver(() => reveal(false));
    selections.observe(strip, { attributes: true, attributeFilter: ["aria-selected", "aria-current"], subtree: true });
    return () => {
      widths?.disconnect();
      selections.disconnect();
    };
  }, [ref, enabled]);
}
