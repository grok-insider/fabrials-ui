"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "./button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./dialog";
import { classes } from "./shared";
import { ConfirmAnswers, useConfirmAction, type ConfirmOutcome, type ConfirmQuestionProps } from "./use-confirm-action";

export type { ConfirmAcknowledgement, ConfirmFinalFocus, ConfirmLabels, ConfirmOutcome, ConfirmResult } from "./use-confirm-action";

export type ConfirmDialogProps = ConfirmQuestionProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
};

/**
 * A question that stops everything until it is answered. It opens on the safe answer. The answer that acts runs `onConfirm` in the
 * dialog: its work, and its failure with the question still there to try again. For a question that lets the page be used around it,
 * `InlineConfirm`; for one that is awaited, `useConfirm`.
 */
export function ConfirmDialog({ open, onOpenChange, title, description, details, finalFocus, className, ...question }: ConfirmDialogProps) {
  const { working, confirm, reset, notes } = useConfirmAction(question);
  const outcome = useRef<ConfirmOutcome>("dismissed");
  const safe = useRef<HTMLButtonElement>(null);
  // It leaves as it was answered, and is asked again with nothing of the last time in it.
  useLayoutEffect(() => {
    if (!open) return;
    outcome.current = "dismissed";
    reset();
  }, [open, reset]);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!working) onOpenChange(next);
      }}
    >
      <AlertDialogContent
        className={classes("fui-confirm-dialog", className)}
        initialFocus={safe}
        finalFocus={typeof finalFocus === "function" ? (closeType) => finalFocus(closeType, outcome.current) ?? null : finalFocus}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        {(details || notes) && (
          <div className="fui-confirm-dialog-body">
            {details}
            {notes}
          </div>
        )}
        <AlertDialogFooter>
          <ConfirmAnswers
            {...question}
            working={working}
            safe={safe}
            onCancel={() => onOpenChange(false)}
            onConfirm={async () => {
              // A second press can still land on a dialog that is leaving.
              if (!open || !(await confirm())) return;
              outcome.current = "confirmed";
              onOpenChange(false);
            }}
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export type ConfirmActionButtonProps = Omit<ConfirmDialogProps, "open" | "onOpenChange"> & {
  children: ReactNode;
  buttonProps?: Omit<ButtonProps, "onClick" | "children">;
  defaultOpen?: boolean;
};

/** A button and the `ConfirmDialog` it asks. */
export function ConfirmActionButton({ children, buttonProps, defaultOpen = false, ...dialog }: ConfirmActionButtonProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <Button {...buttonProps} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <ConfirmDialog {...dialog} open={open} onOpenChange={setOpen} />
    </>
  );
}
