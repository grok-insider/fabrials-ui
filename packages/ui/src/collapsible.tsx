"use client";
/*! Adapted from the collapsible of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */

import type { CSSProperties } from "react";
import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { classes, instantOnKey, type StyledProps } from "./shared";

/** A panel opened from somewhere else: a row that shows its work, a button of a toolbar. For a title over its text, use `Disclosure`. */
export function Collapsible({ className, onClickCapture, ...props }: StyledProps<BaseCollapsible.Root.Props>) {
  return <BaseCollapsible.Root data-slot="collapsible" className={classes("fui-collapsible", className)} onClickCapture={instantOnKey(onClickCapture)} {...props} />;
}

/** A bare button: it draws nothing, so its look and its chevron are yours. */
export function CollapsibleTrigger({ className, ...props }: StyledProps<BaseCollapsible.Trigger.Props>) {
  return <BaseCollapsible.Trigger data-slot="collapsible-trigger" className={classes("fui-collapsible-trigger", className)} {...props} />;
}

/** `className` and `style` go on an element inside the panel, so its padding and its edges open with the rest. */
export function CollapsibleContent({
  className,
  style,
  children,
  ...props
}: Omit<StyledProps<BaseCollapsible.Panel.Props>, "style"> & { style?: CSSProperties }) {
  return (
    <BaseCollapsible.Panel data-slot="collapsible-content" className="fui-collapsible-panel" {...props}>
      <div className={className} style={style}>
        {children}
      </div>
    </BaseCollapsible.Panel>
  );
}
