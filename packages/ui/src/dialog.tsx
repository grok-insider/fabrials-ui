"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { X } from "lucide-react";
import { Button, type ButtonProps } from "./button";
import { IconKey } from "./icon-key";
import { useLabels } from "./labels";
import { assignRef, classes, type StyledProps } from "./shared";

export type DialogLabels = {
  /** The Close of the footer, and what a screen reader says for the X. */
  close: string;
};
const DIALOG_LABELS: DialogLabels = { close: "Close" };

type OpenChangeDetails = { reason: string; event: Event; cancel(): void };

/**
 * A key press that is part of an input method composition (a Japanese or Chinese IME, an accent dead key) must not
 * close a dialog: Escape there cancels the composition, and closing would lose what the person was typing.
 */
function guardComposition<Details extends OpenChangeDetails>(onOpenChange: ((open: boolean, details: Details) => void) | undefined) {
  return (open: boolean, details: Details) => {
    if (!open && details.reason === "escape-key" && "isComposing" in details.event && details.event.isComposing) {
      details.cancel();
      return;
    }
    onOpenChange?.(open, details);
  };
}

/** The dialog root. Escape during an IME composition does not close it. */
export function Dialog<Payload = unknown>({ onOpenChange, ...props }: BaseDialog.Root.Props<Payload>) {
  return <BaseDialog.Root<Payload> {...props} onOpenChange={guardComposition(onOpenChange)} />;
}
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;
export const DialogPortal = BaseDialog.Portal;

/**
 * The veil behind a dialog. DialogContent already draws one; use this with DialogPortal for a custom layout. A dialog over another
 * brings its own (`forceRender`), so what is behind steps back, and the styles keep one veil at a time.
 */
export function DialogOverlay({ className, ...props }: StyledProps<BaseDialog.Backdrop.Props>) {
  return <BaseDialog.Backdrop forceRender className={classes("fui-backdrop", className)} {...props} />;
}

/** What DialogContent shares with its DialogFooter, and the slot a `DialogActions` portals into. */
type DialogChrome = {
  close: "corner" | "footer" | "none";
  closeLabel?: string;
  closeVariant?: ButtonProps["variant"];
  slotWanted: boolean;
  /** A DialogActions registers here and gets its cleanup: the footer keeps its slot while any of them is mounted. */
  addSlotUser(): () => void;
  slot: HTMLElement | null;
  setSlot(element: HTMLElement | null): void;
};
const ChromeContext = createContext<DialogChrome | null>(null);

export type DialogContentProps = StyledProps<BaseDialog.Popup.Props> & {
  /** The X on the title's line. On by default. */
  showCloseButton?: boolean;
  /** `"footer"` puts a Close first in the `DialogFooter`, so the main action ends the row, and draws no X. `"corner"` is `showCloseButton`. */
  close?: "corner" | "footer";
  /** The word of the close key, for this dialog. */
  closeLabel?: string;
  /** The `Button` variant of the Close in the footer. */
  closeVariant?: ButtonProps["variant"];
  /**
   * Where the dialog is portalled: an element, a ref to one, or `null` to wait until there is one. The default is the document
   * body. Hold the element in state (`useState` with the setter as its `ref`) when the dialog can be open on the first render: a
   * ref object is still empty then, and the dialog falls back to the body. Put a sheet next to its trigger and the tab order is
   * trigger, then the sheet, with nothing between them. A position-fixed popup is placed against the window whatever the container
   * is, unless the container is itself a containing block (`transform`, `contain: paint`).
   */
  container?: BaseDialog.Portal.Props["container"];
  placement?: "center" | "start" | "end";
  /**
   * `default` is 32rem, and 26rem for a question or a dialog over another. `wide` is 46rem. `settings` is a 62 by 42rem workspace
   * (72 by 48rem from 100rem) for a dialog that holds a rail and panels. `full-narrow` keeps the default width and takes the whole
   * screen below 48rem, as `wide` and `settings` do.
   */
  size?: "default" | "wide" | "settings" | "full-narrow";
  /** `none` removes the padding, for content that draws its own: `--fui-dialog-pad` is what lines it up with a title and with the X. */
  padding?: "default" | "none";
  /** Keep the dialog in the DOM, hidden, while it is closed: what was typed in it is still there when it opens again. */
  keepMounted?: boolean;
  /** Draw the veil. A non-modal Sheet has none. */
  backdrop?: boolean;
};

export function DialogContent({
  className,
  children,
  showCloseButton = true,
  close = showCloseButton ? "corner" : undefined,
  closeLabel,
  closeVariant,
  container,
  placement = "center",
  size = "default",
  padding = "default",
  keepMounted,
  backdrop = true,
  ...props
}: DialogContentProps) {
  const labels = useLabels("dialog", DIALOG_LABELS, { close: closeLabel });
  const [slotUsers, setSlotUsers] = useState(0);
  const addSlotUser = useCallback(() => {
    setSlotUsers((count) => count + 1);
    return () => setSlotUsers((count) => count - 1);
  }, []);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <BaseDialog.Portal keepMounted={keepMounted} container={container}>
      {backdrop && <DialogOverlay />}
      <BaseDialog.Popup
        className={classes("fui-dialog", className)}
        data-placement={placement}
        data-side={placement === "center" ? undefined : placement === "start" ? "left" : "right"}
        data-size={size === "default" ? undefined : size}
        data-padding={padding === "none" ? "none" : undefined}
        data-close={close ?? "none"}
        {...props}
      >
        <ChromeContext.Provider value={{ close: close ?? "none", closeLabel, closeVariant, slotWanted: slotUsers > 0, addSlotUser, slot, setSlot }}>
          {children}
        </ChromeContext.Provider>
        {close === "corner" && (
          <DialogClose render={<IconKey label={labels.close} size="icon-sm" className="fui-dialog-close" />}>
            <X aria-hidden />
          </DialogClose>
        )}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export function DialogTitle({ className, ...props }: StyledProps<BaseDialog.Title.Props>) {
  return <BaseDialog.Title className={classes("fui-dialog-title", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: StyledProps<BaseDialog.Description.Props>) {
  return <BaseDialog.Description className={classes("fui-description", className)} {...props} />;
}

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={classes("fui-dialog-header", className)} {...props} />;
}

/**
 * The scrolling middle of a dialog. Put it between `DialogHeader` and `DialogFooter` as direct children of `DialogContent`
 * and the dialog gets a fixed header, a body that is the only scroller and a fixed footer: a long title, a long form or a
 * long list never pushes the title or the actions out of reach. Without a `DialogBody` a dialog is the plain padded box.
 * `scroll={false}` makes the body a plain region that its own content fills and scrolls (a settings rail and panel).
 * A body with no focusable content should be given `tabIndex={0}` and a name, so it scrolls from the keyboard.
 */
export function DialogBody({
  className,
  scroll = true,
  padding = "default",
  ...props
}: ComponentProps<"div"> & { scroll?: boolean; padding?: "default" | "none" }) {
  return (
    <div
      className={classes("fui-dialog-body", className)}
      data-scroll={scroll ? undefined : "false"}
      data-padding={padding === "none" ? "none" : undefined}
      {...props}
    />
  );
}

/**
 * The actions of a dialog, at the inline end with the main one last. On a phone two answers share the row, and the main one of three
 * or more has a row of its own. `showCloseButton` is shadcn's name for `close="footer"` on the content.
 */
export function DialogFooter({
  className,
  children,
  showCloseButton,
  closeLabel,
  closeVariant,
  ...props
}: ComponentProps<"div"> & Pick<DialogContentProps, "showCloseButton" | "closeLabel" | "closeVariant">) {
  const chrome = useContext(ChromeContext);
  const labels = useLabels("dialog", DIALOG_LABELS, { close: closeLabel ?? chrome?.closeLabel });
  return (
    <div className={classes("fui-dialog-footer", className)} {...props}>
      {(showCloseButton ?? chrome?.close === "footer") && (
        <DialogClose render={<Button variant={closeVariant ?? chrome?.closeVariant ?? "outline"} />}>{labels.close}</DialogClose>
      )}
      {children}
      {chrome?.slotWanted && <span ref={chrome.setSlot} className="fui-dialog-footer-slot" />}
    </div>
  );
}

/**
 * Renders its children in the dialog's footer, after Close. For actions that belong to a stateful child under the body (a form
 * that owns the submit): the button sits in the fixed footer while the state stays where it lives. Nothing renders until the
 * footer has mounted, so the server output is empty. Needs a `DialogFooter` in the same `DialogContent`.
 */
export function DialogActions({ children }: { children: ReactNode }) {
  const chrome = useContext(ChromeContext);
  const addSlotUser = chrome?.addSlotUser;
  useEffect(() => addSlotUser?.(), [addSlotUser]);
  return chrome?.slot ? createPortal(children, chrome.slot) : null;
}

/** What a `Sheet` shares with its `SheetContent`: whether it is modal, and the popup that Escape has to come from. */
type SheetState = { modal: boolean; popup: RefObject<HTMLElement | null> };
const SheetContext = createContext<SheetState | null>(null);

/**
 * A sheet is a dialog attached to an edge. `modal` is Base UI's: `true` (default) traps focus, locks the page scroll and draws a
 * veil; `false` is a panel beside the page (no veil, no trap, the page stays usable, an outside press does not close it,
 * Escape and the close control do); `"trap-focus"` traps focus but leaves the page usable. Base UI reads `modal` on the
 * root, which is why it is set here and `SheetContent` follows it.
 *
 * `closeOnEscape` says where Escape is heard. `"anywhere"` (the default) is a dialog's: Escape closes it from wherever focus is in
 * the document. `"focus-inside"` closes it only when focus is inside the sheet, so a panel that stays open beside the page is not
 * closed by an Escape meant for the editor next to it; Escape from inside still hands focus back to the trigger.
 */
export function Sheet<Payload = unknown>({
  modal = true,
  disablePointerDismissal,
  closeOnEscape = "anywhere",
  onOpenChange,
  ...props
}: BaseDialog.Root.Props<Payload> & { closeOnEscape?: "anywhere" | "focus-inside" }) {
  const popup = useRef<HTMLElement | null>(null);
  const scoped: typeof onOpenChange = (open, details) => {
    if (!open && closeOnEscape === "focus-inside" && details.reason === "escape-key") {
      const target = details.event.target;
      if (!(target instanceof Node) || !popup.current?.contains(target)) {
        details.cancel();
        return;
      }
    }
    onOpenChange?.(open, details);
  };
  return (
    <SheetContext.Provider value={{ modal: modal === true, popup }}>
      <Dialog<Payload>
        {...props}
        modal={modal}
        onOpenChange={scoped}
        disablePointerDismissal={disablePointerDismissal ?? (modal === false ? true : undefined)}
      />
    </SheetContext.Provider>
  );
}
export const SheetTrigger = DialogTrigger;
export const SheetClose = DialogClose;
export const SheetHeader = DialogHeader;
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;
export const SheetFooter = DialogFooter;
export const SheetBody = DialogBody;

/**
 * The panel of a `Sheet`. Its footer is on its bottom edge, and between a `SheetHeader` and a `SheetFooter` a `SheetBody` is what scrolls.
 *
 * `side` is `"left"` or `"right"` (physical: the same edge in every writing direction) or `"start"` or `"end"` (logical: the
 * inline start or end, which is the other edge in a right-to-left page). `container` portals it somewhere other than the body
 * (see `DialogContent`), and `initialFocus` / `finalFocus` are Base UI's: `initialFocus={false}` leaves focus where it was when
 * the sheet opens (a panel that must not steal it from its trigger).
 *
 * Placement is set with custom properties on the popup, from `style` or `className`, with no `!important`:
 * `--fui-sheet-inset-block-start` and `--fui-sheet-inset-block-end` (a length, default 0: a sheet under a header),
 * `--fui-sheet-z` (default: the overlay level) and `--fui-sheet-width` (default 26rem; never wider than the window). A sheet with
 * `padding="none"` reads what a notch takes from it in `--fui-sheet-safe-block-start`, `-block-end`, `-left` and `-right`.
 */
export function SheetContent({
  side = "right",
  ref,
  ...props
}: Omit<DialogContentProps, "placement" | "size" | "backdrop"> & { side?: "left" | "right" | "start" | "end" }) {
  const sheet = useContext(SheetContext);
  const popup = sheet?.popup;
  const setPopup = useCallback(
    (node: HTMLDivElement | null) => {
      if (popup) popup.current = node;
      assignRef(ref, node);
    },
    [popup, ref],
  );
  return (
    <DialogContent
      {...props}
      ref={setPopup}
      data-side={side}
      data-modal={sheet?.modal === false ? "false" : undefined}
      backdrop={sheet?.modal ?? true}
      placement={side === "left" || side === "start" ? "start" : "end"}
    />
  );
}

/** The alert dialog root: a question that waits for its answer, so a press outside does not close it. Neither does Escape during an IME composition. */
export function AlertDialog<Payload = unknown>({ onOpenChange, ...props }: BaseAlertDialog.Root.Props<Payload>) {
  return <BaseAlertDialog.Root<Payload> {...props} onOpenChange={guardComposition(onOpenChange)} />;
}
// Base UI's alert dialog has a root and a trigger of its own. Every other part is the dialog's.
export const AlertDialogTrigger = BaseAlertDialog.Trigger;
export const AlertDialogClose = DialogClose;
export const AlertDialogPortal = DialogPortal;
export const AlertDialogOverlay = DialogOverlay;
export const AlertDialogHeader = DialogHeader;
export const AlertDialogFooter = DialogFooter;
export const AlertDialogTitle = DialogTitle;
export const AlertDialogDescription = DialogDescription;

export function AlertDialogContent(props: Omit<DialogContentProps, "close" | "closeLabel" | "closeVariant" | "showCloseButton">) {
  return <DialogContent {...props} showCloseButton={false} />;
}

/** An icon above the alert title; decorative, the title still states the risk. */
export function AlertDialogMedia({ className, ...props }: ComponentProps<"div">) {
  return <div aria-hidden className={classes("fui-alert-dialog-media", className)} {...props} />;
}

export function AlertDialogCancel({
  variant = "outline",
  size = "default",
  ...props
}: StyledProps<BaseDialog.Close.Props> & Pick<ButtonProps, "variant" | "size">) {
  return <DialogClose render={<Button variant={variant} size={size} />} {...props} />;
}

/**
 * The answer that acts. It is a plain `Button` and does not close the dialog: the host does the work, closes with `open` when it is
 * done and can say a failure where the question was asked. `closeOnClick` closes on the click, as Radix does, and as there
 * `event.preventDefault()` keeps it open.
 */
export function AlertDialogAction({ closeOnClick = false, onClick, ...props }: ButtonProps & { closeOnClick?: boolean }) {
  if (!closeOnClick) return <Button onClick={onClick} {...props} />;
  return (
    <DialogClose
      render={<Button {...props} />}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) event.preventBaseUIHandler();
      }}
    />
  );
}
