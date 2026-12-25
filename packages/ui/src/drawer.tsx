"use client";

import type { ComponentProps } from "react";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import {
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  type DialogContentProps,
} from "./dialog";
import { CloseScope, guardComposition, type CloseProps } from "./dialog-parts";
import { classes, type StyledProps } from "./shared";

export type DrawerProps<Payload = unknown> = Omit<
  BaseDrawer.Root.Props<Payload>,
  "defaultSnapPoint" | "modal" | "onSnapPointChange" | "snapPoint" | "snapPoints" | "snapToSequentialPoints" | "swipeDirection"
>;

/**
 * A sheet from the bottom edge of a phone. A finger pulls it down to close it, from any part of it: a list inside scrolls first, and
 * the pull begins when it is at its top. Escape, the X, a press on the veil and the back gesture of Android close it too. It is always
 * modal. For the sides of a window use `Sheet`; for a question or a form on a wide window, `Dialog`.
 */
export function Drawer<Payload = unknown>({ onOpenChange, ...props }: DrawerProps<Payload>) {
  return <BaseDrawer.Root<Payload> {...props} onOpenChange={guardComposition(onOpenChange)} />;
}
// Base UI's drawer has a root, a popup and a viewport of its own. Every other part is the dialog's.
export const DrawerTrigger = DialogTrigger;
export const DrawerClose = DialogClose;
export const DrawerPortal = DialogPortal;
export const DrawerOverlay = DialogOverlay;
export const DrawerHeader = DialogHeader;
export const DrawerTitle = DialogTitle;
export const DrawerDescription = DialogDescription;
export const DrawerBody = DialogBody;
export const DrawerFooter = DialogFooter;

/** The mark that says a finger can take the drawer, drawn where there is a touch screen. It is no button: the whole drawer follows the finger. */
export function DrawerSwipeHandle({ className, ...props }: ComponentProps<"div">) {
  return <div aria-hidden className={classes("fui-drawer-handle", className)} {...props} />;
}

export type DrawerContentProps = StyledProps<Omit<BaseDrawer.Popup.Props, "render">> &
  Pick<BaseDrawer.Content.Props, "render"> &
  CloseProps &
  Pick<DialogContentProps, "container" | "keepMounted" | "padding" | "showCloseButton">;

/**
 * The drawer itself: as tall as what it holds, up to the window less a strip of the page. Longer content goes in a `DrawerBody`, which
 * scrolls between the header and the footer. On a wide window it is `--fui-sheet-width` (40rem) in the middle of the edge.
 *
 * The focus goes to the drawer, not to its first field, so a phone does not open its keyboard over it: `initialFocus` says otherwise.
 */
export function DrawerContent({
  className,
  children,
  showCloseButton = true,
  close = showCloseButton ? "corner" : undefined,
  closeLabel,
  closeVariant,
  container,
  keepMounted,
  padding = "default",
  render,
  ...props
}: DrawerContentProps) {
  return (
    <DrawerPortal keepMounted={keepMounted} container={container}>
      <DrawerOverlay />
      <BaseDrawer.Viewport>
        <BaseDrawer.Popup
          // Content is what leaves a mouse alone: it selects the words of the drawer instead of pulling it.
          render={<BaseDrawer.Content render={render} />}
          className={classes("fui-dialog fui-drawer", className)}
          data-padding={padding === "none" ? "none" : undefined}
          data-close={close ?? "none"}
          {...props}
        >
          <DrawerSwipeHandle />
          <CloseScope close={close} closeLabel={closeLabel} closeVariant={closeVariant}>
            {children}
          </CloseScope>
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </DrawerPortal>
  );
}
