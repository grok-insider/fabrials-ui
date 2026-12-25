"use client";
import type { ReactNode } from "react";
import { ConfirmDialog } from "@fabrials/ui";

/** Asks before an action runs. A failure is said in the dialog, which stays open to try again. */
export function ConfirmationDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  onConfirm,
  confirmLabel = "Confirm action",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** What is about to happen, in detail. */
  children?: ReactNode;
  onConfirm: () => unknown | Promise<unknown>;
  confirmLabel?: string;
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      details={children}
      confirmLabel={confirmLabel}
      onConfirm={async () => {
        await onConfirm();
      }}
    />
  );
}
