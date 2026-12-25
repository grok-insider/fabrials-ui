"use client";

import { useCallback, useRef, type ComponentProps, type ReactNode } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { assignRef, classes } from "./shared";
import { useRevealSelected } from "./use-reveal-selected";

export type NavTabsProps = ComponentProps<"nav"> & {
  /** Accessible name of the navigation landmark. */
  label: string;
};

/**
 * Tabs that navigate: each one is a link to its own URL, so the host's router owns state and history. Drawn as line tabs, on one
 * line that scrolls where they do not fit, with the current page in view.
 */
export function NavTabs({ label, className, children, ref, ...props }: NavTabsProps) {
  const strip = useRef<HTMLElement>(null);
  useRevealSelected(strip, true);
  const setStrip = useCallback(
    (element: HTMLElement | null) => {
      strip.current = element;
      return assignRef(ref, element);
    },
    [ref],
  );
  // Firefox stops Tab at whatever scrolls. Here the links are the stops, and the strip follows them.
  return (
    <nav ref={setStrip} aria-label={label} data-slot="nav-tabs" className={classes("fui-tabs-strip", className)} tabIndex={-1} {...props}>
      <div className="fui-tabs-list" data-variant="underline">
        {children}
      </div>
    </nav>
  );
}

export type NavTabProps = Omit<useRender.ComponentProps<"a">, "className"> & {
  /** This tab's page is the one shown. */
  current?: boolean;
  /** A small count after the label. */
  count?: ReactNode;
  className?: string;
};

/** Pass the host's link element through `render`, e.g. `render={<Link href="…" />}`. */
export function NavTab({ current = false, count, render, className, children, ...props }: NavTabProps) {
  return useRender({
    defaultTagName: "a",
    render,
    props: mergeProps<"a">(
      {
        className: classes("fui-tab", "fui-nav-tab", className),
        "aria-current": current ? "page" : undefined,
        children: (
          <>
            {children}
            {count !== undefined && count !== null && count !== "" ? <span className="fui-nav-tab-count">{count}</span> : null}
          </>
        ),
      },
      { ...props, ...(current ? { "data-active": "" } : {}) },
    ),
  });
}
