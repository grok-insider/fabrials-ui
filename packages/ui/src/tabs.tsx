"use client";

import { useEffect, useRef, type RefObject } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { prefersReducedMotion } from "./reduced-motion";
import { assignRef, classes, type StyledProps } from "./shared";
import { tabsListVariants } from "./variants";

/**
 * The tabs root. Horizontal tabs need no layout of their own; with `orientation="vertical"` the list sits beside
 * the panel (a rail: `TabsList` styles itself for it) and the panel takes the rest.
 */
export function Tabs({ className, ...props }: StyledProps<BaseTabs.Root.Props>) {
  return <BaseTabs.Root data-slot="tabs" className={classes("fui-tabs", className)} {...props} />;
}

/** A selection this soon after the last one (milliseconds) is a key held down or a quick run of presses. */
const REVEAL_REST = 400;

/** Keeps the selected tab of a scrolling list in view: when it is (partly) out of the list's box, the list scrolls its OWN box until the tab is centred. Never scrolls the page or a dialog, works in RTL, and only acts when the selection changes (or on mount), so it never fights a manual scroll. */
function useRevealSelectedTab(ref: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const list = ref.current;
    if (!enabled || !list) return;
    // When the list last moved for a selection. The first placement is not a movement, and an arrow key held down asks
    // for a new one every few milliseconds: both go straight there, so smooth scrolls never queue behind the keyboard.
    let last = Number.NEGATIVE_INFINITY;
    const reveal = (first = false) => {
      const tab = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!tab) return;
      const box = list.getBoundingClientRect();
      const at = tab.getBoundingClientRect();
      if (at.left >= box.left + 8 && at.right <= box.right - 8) return;
      const now = performance.now();
      const instant = first || now - last < REVEAL_REST || prefersReducedMotion();
      last = now;
      // Physical geometry, so the same delta is right in left-to-right and right-to-left lists.
      list.scrollBy({ left: at.left + at.width / 2 - (box.left + box.width / 2), behavior: instant ? "auto" : "smooth" });
    };
    const frame = requestAnimationFrame(() => reveal(true));
    const observer = new MutationObserver(() => reveal());
    observer.observe(list, { attributes: true, attributeFilter: ["aria-selected"], subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ref, enabled]);
}

export function TabsList({
  className,
  variant = "underline",
  scrollable = false,
  ref,
  ...props
}: StyledProps<BaseTabs.List.Props> & {
  variant?: "underline" | "segmented";
  /**
   * One line that scrolls sideways instead of wrapping: no scrollbar, snap to the tabs, and the selected tab is kept
   * in view. `true` always; `"narrow"` only below 48rem of viewport (wraps above it, for a few tabs on a wide screen).
   */
  scrollable?: boolean | "narrow";
}) {
  const own = useRef<HTMLDivElement | null>(null);
  useRevealSelectedTab(own, scrollable !== false);
  return (
    <BaseTabs.List
      data-variant={variant}
      data-scrollable={scrollable === false ? undefined : scrollable === true ? "always" : scrollable}
      className={tabsListVariants({ variant, className })}
      ref={(node) => {
        own.current = node;
        return assignRef(ref, node);
      }}
      {...props}
    >
      {props.children}
      {variant === "segmented" ? (
        <BaseTabs.Indicator className="fui-tabs-plate" />
      ) : (
        <BaseTabs.Indicator className="fui-tabs-indicator" />
      )}
    </BaseTabs.List>
  );
}

export function TabsTrigger({
  className,
  ...props
}: StyledProps<BaseTabs.Tab.Props>) {
  return <BaseTabs.Tab className={classes("fui-tab", className)} {...props} />;
}

export function TabsContent({
  className,
  ...props
}: StyledProps<BaseTabs.Panel.Props>) {
  return (
    <BaseTabs.Panel
      className={classes("fui-tab-panel", className)}
      {...props}
    />
  );
}
