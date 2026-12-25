"use client";

// What Dialog, AlertDialog and Drawer share. Internal.
import { createContext, type ReactNode } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ButtonProps } from "./button";
import { OutOfField } from "./field-context";
import { IconKey } from "./icon-key";
import { useLabels } from "./labels";

export type DialogLabels = {
  /** The Close of the footer, and what a screen reader says for the X. */
  close: string;
};
const LABELS: DialogLabels = { close: "Close" };

/** The word that closes a dialog: its own, else the provider's. */
export function useCloseLabel(own?: string) {
  return useLabels("dialog", LABELS, { close: own }).close;
}

type OpenChangeDetails = { reason: string; event: Event; cancel(): void };

/**
 * A key press that is part of an input method composition (a Japanese or Chinese IME, an accent dead key) must not
 * close a dialog: Escape there cancels the composition, and closing would lose what the person was typing.
 */
export function guardComposition<Details extends OpenChangeDetails>(onOpenChange: ((open: boolean, details: Details) => void) | undefined) {
  return (open: boolean, details: Details) => {
    if (!open && details.reason === "escape-key" && "isComposing" in details.event && details.event.isComposing) {
      details.cancel();
      return;
    }
    onOpenChange?.(open, details);
  };
}

export type CloseProps = {
  /** `"footer"` puts a Close first in the footer, so the main action ends the row, and draws no X. `"corner"` is `showCloseButton`. */
  close?: "corner" | "footer";
  /** The word of the close key, for this dialog. */
  closeLabel?: string;
  /** The `Button` variant of the Close in the footer. */
  closeVariant?: ButtonProps["variant"];
};

/** What a dialog says of its close key, for its footer. */
export const CloseContext = createContext<CloseProps>({});

/** What is in a dialog, and the X on its title's line. */
export function CloseScope({ children, ...value }: CloseProps & { children?: ReactNode }) {
  const label = useCloseLabel(value.closeLabel);
  return (
    <CloseContext.Provider value={value}>
      <OutOfField>{children}</OutOfField>
      {value.close === "corner" && (
        <BaseDialog.Close render={<IconKey label={label} size="icon-sm" className="fui-dialog-close" />}>
          <X aria-hidden />
        </BaseDialog.Close>
      )}
    </CloseContext.Provider>
  );
}
