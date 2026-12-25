"use client";

import { useRef } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { classes, type StyledProps } from "./shared";
import { useRevealSelected } from "./use-reveal-selected";
import { tabsListVariants } from "./variants";

/** The tabs root. With `orientation="vertical"` the list is a column beside the panel; on a phone it is above it. */
export function Tabs({ className, ...props }: StyledProps<BaseTabs.Root.Props>) {
  return <BaseTabs.Root data-slot="tabs" className={classes("fui-tabs", className)} {...props} />;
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
  useRevealSelected(strip, scrollable !== false);
  const list = (
    <BaseTabs.List data-variant={variant} className={tabsListVariants({ variant, className })} {...props}>
      {/* Before the tabs, so it is painted under them and they know that it is there. */}
      <BaseTabs.Indicator className={variant === "segmented" ? "fui-tabs-plate" : "fui-tabs-indicator"} />
      {children}
    </BaseTabs.List>
  );
  if (!scrollable) return list;
  // Firefox stops Tab at whatever scrolls. Here the tabs are the stops, and the strip follows them.
  return (
    <div ref={strip} className="fui-tabs-strip" data-narrow={scrollable === "narrow" || undefined} tabIndex={-1}>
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
