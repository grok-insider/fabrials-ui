"use client";

import { useEffect, useRef, type RefObject } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { prefersReducedMotion } from "./reduced-motion";
import { classes, type StyledProps } from "./shared";
import { tabsListVariants } from "./variants";

/** The tabs root. With `orientation="vertical"` the list is a column beside the panel; on a phone it is above it. */
export function Tabs({ className, ...props }: StyledProps<BaseTabs.Root.Props>) {
  return <BaseTabs.Root data-slot="tabs" className={classes("fui-tabs", className)} {...props} />;
}

/** A selection this soon after the last one (milliseconds) is a key held down or a quick run of presses. */
const REVEAL_REST = 400;

/**
 * Keeps the selected tab of a strip that scrolls in view: when a new selection, or a new width, leaves it (partly) outside, the
 * strip scrolls its own box, never the page or a dialog, until the tab is centred. Between those it leaves a scroll by hand alone.
 */
function useRevealSelectedTab(ref: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const strip = ref.current;
    if (!enabled || !strip) return;
    // A placement is not a movement, and an arrow key held down asks for a new one every few milliseconds: both go straight
    // there, so smooth scrolls never queue behind the keyboard.
    let last = Number.NEGATIVE_INFINITY;
    const reveal = (place: boolean) => {
      const tab = strip.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!tab) return;
      const box = strip.getBoundingClientRect();
      const at = tab.getBoundingClientRect();
      if (at.left >= box.left && at.right <= box.right) return;
      const now = performance.now();
      const instant = place || now - last < REVEAL_REST || prefersReducedMotion();
      last = now;
      // Physical geometry, so the same delta is right in left-to-right and right-to-left lists.
      strip.scrollBy({ left: at.left + at.width / 2 - (box.left + box.width / 2), behavior: instant ? "auto" : "smooth" });
    };
    const widths = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => reveal(true));
    widths?.observe(strip);
    const selections = new MutationObserver(() => reveal(false));
    selections.observe(strip, { attributes: true, attributeFilter: ["aria-selected"], subtree: true });
    return () => {
      widths?.disconnect();
      selections.disconnect();
    };
  }, [ref, enabled]);
}

export function TabsList({
  className,
  variant = "underline",
  scrollable = false,
  children,
  ...props
}: StyledProps<BaseTabs.List.Props> & {
  variant?: "underline" | "segmented";
  /**
   * One line that scrolls sideways instead of wrapping, without a scrollbar, with the selected tab kept in view. `true` at
   * every width; `"narrow"` only below 48rem of viewport, for a few tabs that fit a wide screen.
   */
  scrollable?: boolean | "narrow";
}) {
  const strip = useRef<HTMLDivElement>(null);
  useRevealSelectedTab(strip, scrollable !== false);
  const list = (
    <BaseTabs.List data-variant={variant} className={tabsListVariants({ variant, className })} {...props}>
      {/* Before the tabs, so it is painted under them and they know that it is there. */}
      <BaseTabs.Indicator className={variant === "segmented" ? "fui-tabs-plate" : "fui-tabs-indicator"} />
      {children}
    </BaseTabs.List>
  );
  if (!scrollable) return list;
  return (
    <div ref={strip} className="fui-tabs-strip" data-narrow={scrollable === "narrow" || undefined}>
      {list}
    </div>
  );
}

export function TabsTrigger({ className, ...props }: StyledProps<BaseTabs.Tab.Props>) {
  return <BaseTabs.Tab className={classes("fui-tab", className)} {...props} />;
}

export function TabsContent({ className, ...props }: StyledProps<BaseTabs.Panel.Props>) {
  return <BaseTabs.Panel className={classes("fui-tab-panel", className)} {...props} />;
}
