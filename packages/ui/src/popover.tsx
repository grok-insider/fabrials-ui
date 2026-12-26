"use client";
/*! Adapted from the popover of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */

import type { ComponentProps } from "react";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { XIcon } from "lucide-react";
import { Button } from "./button";
import { useCloseLabel } from "./dialog-parts";
import { OutOfField } from "./field-context";
import { classes, type StyledProps } from "./shared";

export const Popover = BasePopover.Root;

export function PopoverTrigger(props: BasePopover.Trigger.Props) {
  return <BasePopover.Trigger data-slot="popover-trigger" {...props} />;
}

export function PopoverContent({
  className,
  children,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 6,
  keepMounted,
  ...props
}: StyledProps<BasePopover.Popup.Props> &
  Pick<BasePopover.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset"> & {
    /** Keep it in the page, hidden, while it is closed: what was typed in it is still there when it opens again. */
    keepMounted?: boolean;
  }) {
  return (
    <BasePopover.Portal keepMounted={keepMounted}>
      <BasePopover.Positioner align={align} alignOffset={alignOffset} side={side} sideOffset={sideOffset} className="fui-positioner">
        <BasePopover.Popup data-slot="popover-content" className={classes("fui-popover", className)} {...props}>
          <OutOfField>{children}</OutOfField>
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

export function PopoverHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="popover-header" className={classes("fui-popover-header", className)} {...props} />;
}

export function PopoverTitle({ className, ...props }: StyledProps<BasePopover.Title.Props>) {
  return <BasePopover.Title data-slot="popover-title" className={classes("fui-popover-title", className)} {...props} />;
}

export function PopoverDescription({ className, ...props }: StyledProps<BasePopover.Description.Props>) {
  return <BasePopover.Description data-slot="popover-description" className={classes("fui-description", className)} {...props} />;
}

/**
 * Closes the popover and gives the focus back to its trigger. It is the X of a dialog, named by `label`, and stays in the corner
 * while the popover scrolls. Put it last, so the focus lands on the content first. With `render` it is an element of yours, such
 * as a "Done" button in a footer.
 */
export function PopoverClose({ className, label, render, children, ...props }: StyledProps<BasePopover.Close.Props> & { label?: string }) {
  const name = useCloseLabel(label);
  if (render) {
    return (
      <BasePopover.Close data-slot="popover-close" className={className} render={render} {...props}>
        {children}
      </BasePopover.Close>
    );
  }
  return (
    <BasePopover.Close
      data-slot="popover-close"
      aria-label={name}
      {...props}
      render={<Button variant="ghost" size="icon-sm" className={classes("fui-popover-close", className)} />}
    >
      {children ?? <XIcon aria-hidden />}
    </BasePopover.Close>
  );
}
