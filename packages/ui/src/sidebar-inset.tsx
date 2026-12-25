"use client";
/*! Adapted from the sidebar of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */
// Its header and its frame are Radiant's mobile header and app layout (the behaviour only).

import { createContext, useContext, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { HeadingLevel } from "./page-header";
import { assignRef, classes } from "./shared";
import { SidebarTrigger } from "./sidebar";
import { useOverflowTabStop } from "./use-overflow";

/** What the inset and its parts agree on: the element a skip link goes to, and the slot in the bar for a page's own keys. */
type Inset = { contentId: string; actions: HTMLElement | null; setActions: (element: HTMLElement | null) => void };
const InsetContext = createContext<Inset | null>(null);

/** The page beside a sidebar: its `<main>`. */
export function SidebarInset({
  frame = false,
  skipLabel,
  contentId = "main-content",
  className,
  children,
  ...props
}: ComponentProps<"main"> & {
  /**
   * A column of the window's height whose content scrolls inside (`SidebarInsetContent`), so a header stays and a composer or
   * an `ActionBar` can dock at the foot.
   */
  frame?: boolean;
  /** Words for a link to the content, first in the inset (`"Skip to content"`). Off unless given. */
  skipLabel?: string;
  /** The element the skip link goes to: the id `SidebarInsetContent` takes. */
  contentId?: string;
}) {
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const inset = useMemo(() => ({ contentId, actions, setActions }), [contentId, actions]);
  return (
    <InsetContext.Provider value={inset}>
      <main
        data-slot="sidebar-inset"
        data-frame={frame || undefined}
        className={classes("fui-sidebar-inset", frame && "fui-sidebar-inset-framed", className)}
        {...props}
      >
        {skipLabel ? (
          <a className="fui-skip-link" href={`#${contentId}`}>
            {skipLabel}
          </a>
        ) : null}
        {children}
      </main>
    </InsetContext.Provider>
  );
}

export type SidebarInsetHeaderProps = Omit<ComponentProps<"header">, "title"> & {
  /** What the app is showing. Cut when it does not fit, and in its own direction. */
  title?: ReactNode;
  /** Makes the title a heading of that level. Without it the title is a plain element. */
  headingLevel?: HeadingLevel;
  /** The primary action at the end of the bar: a new chat, a save. */
  end?: ReactNode;
  /** `mobile` draws the bar only where the sidebar is a sheet; `always` at every width, for a title with actions of its own. */
  visibility?: "always" | "mobile";
  /** The trigger's name (screen-reader text). */
  triggerLabel?: string;
};

/** The bar at the top of the inset: the sidebar's trigger, what is showing, the page's own keys and the primary action. */
export function SidebarInsetHeader({
  title,
  headingLevel,
  end,
  visibility = "mobile",
  triggerLabel,
  className,
  children,
  ...props
}: SidebarInsetHeaderProps) {
  const inset = useContext(InsetContext);
  const Heading = (headingLevel ? `h${headingLevel}` : "span") as "h1";
  return (
    <header data-slot="sidebar-inset-header" data-visibility={visibility} className={classes("fui-sidebar-inset-header", className)} {...props}>
      <SidebarTrigger label={triggerLabel} size="icon-touch" />
      {title === undefined || title === null ? null : (
        <Heading className="fui-sidebar-inset-title" dir="auto">
          {title}
        </Heading>
      )}
      <div data-slot="sidebar-inset-header-actions" ref={inset?.setActions} className="fui-sidebar-inset-header-actions">
        {children}
      </div>
      {end ? (
        <div data-slot="sidebar-inset-header-end" className="fui-sidebar-inset-header-end">
          {end}
        </div>
      ) : null}
    </header>
  );
}

/** Keys for the bar, rendered from anywhere inside the inset: a page deep in the app needs not know where the bar is. */
export function SidebarInsetHeaderActions({ children }: { children?: ReactNode }) {
  const inset = useContext(InsetContext);
  return inset?.actions ? createPortal(children, inset.actions) : null;
}

/**
 * The part of a framed inset that scrolls. It is a tab stop only while it holds more than it shows, so the keys can scroll
 * it; the skip link lands on it.
 */
export function SidebarInsetContent({ id, className, ref, ...props }: ComponentProps<"div">) {
  const inset = useContext(InsetContext);
  const own = useRef<HTMLDivElement>(null);
  const tabStop = useOverflowTabStop(own);
  return (
    <div
      ref={(node: HTMLDivElement | null) => {
        own.current = node;
        return assignRef(ref, node);
      }}
      data-slot="sidebar-inset-content"
      id={id ?? inset?.contentId}
      tabIndex={tabStop ?? (inset ? -1 : undefined)}
      className={classes("fui-sidebar-inset-content", className)}
      {...props}
    />
  );
}
