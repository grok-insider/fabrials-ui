"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog, type ConfirmDialogProps } from "./confirm-dialog";
import { CONFIRM_LABELS, useConfirmLabels, type ConfirmResult } from "./use-confirm-action";

export type ConfirmOptions = Pick<
  ConfirmDialogProps,
  "description" | "details" | "pendingLabel" | "cancelLabel" | "destructive" | "fallbackError" | "finalFocus"
> & {
  /** What will happen, as a question. Without it the dialog asks "Continue?". */
  title?: ReactNode;
  confirmLabel?: ReactNode;
  /**
   * The action, for a question that stays until it is done: the dialog shows its work and its failure, and the answer is `true` when it
   * succeeded. Without it the dialog closes on the answer and the host does the rest.
   */
  onConfirm?: () => Promise<ConfirmResult | void> | ConfirmResult | void;
  /** The words for `window.confirm`, where there is no provider. By default the title and the description, when they are text. */
  fallbackText?: string;
};

export type ConfirmFunction = (options: ConfirmOptions) => Promise<boolean>;

type Entry = {
  id: number;
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
  opener: HTMLElement | null;
};

function plainText({ fallbackText, title, description }: ConfirmOptions) {
  if (fallbackText) return fallbackText;
  return [title, description].filter((part) => typeof part === "string" || typeof part === "number").join("\n\n") || CONFIRM_LABELS.question;
}

/**
 * Without a provider the browser's own confirm answers; on a server there is nobody to ask. It has no place for a failure, so one of
 * `onConfirm` rejects.
 */
const windowConfirm: ConfirmFunction = async (options) => {
  if (typeof window === "undefined" || !window.confirm(plainText(options))) return false;
  const result = await options.onConfirm?.();
  if (result && !result.ok) throw new Error(result.error);
  return true;
};

/** Runs the action of a question. The promise of `confirm` keeps its first answer, so closing after this one says nothing. */
async function act({ options, resolve }: Entry) {
  const result = await options.onConfirm?.();
  if (!result || result.ok) resolve(true);
  return result;
}

const ConfirmContext = createContext<ConfirmFunction | null>(null);

/**
 * Mount once near the root. `useConfirm()` below then opens a `ConfirmDialog` and resolves the promise: `true` when the person confirms
 * and what `onConfirm` does has succeeded, `false` for Cancel, Escape or an unmounted provider. A second question asked while one is
 * open waits its turn and is shown in a fresh dialog, starting on Cancel, so a stray second press cannot confirm it. The focus goes back
 * to the element that had it when `confirm` was called.
 */
export function ConfirmProvider({ children }: { children?: ReactNode }) {
  const labels = useConfirmLabels();
  const active = useRef<Entry | null>(null);
  const queue = useRef<Entry[]>([]);
  const counter = useRef(0);
  const [shown, setShown] = useState<Entry | null>(null);
  const [open, setOpen] = useState(false);

  const ask = useCallback<ConfirmFunction>((options) => {
    return new Promise<boolean>((resolve) => {
      const focused = document.activeElement;
      const entry: Entry = {
        id: (counter.current += 1),
        options,
        resolve,
        opener: focused instanceof HTMLElement && focused !== document.body ? focused : null,
      };
      if (active.current) {
        queue.current.push(entry);
        return;
      }
      active.current = entry;
      setShown(entry);
      setOpen(true);
    });
  }, []);

  function close(entry: Entry) {
    entry.resolve(false);
    // A dialog that was replaced has nothing to say of the question that took its place.
    if (active.current !== entry) return;
    const next = queue.current.shift() ?? null;
    active.current = next;
    if (next) setShown(next);
    else setOpen(false);
  }

  useEffect(
    () => () => {
      for (const entry of [active.current, ...queue.current]) entry?.resolve(false);
      active.current = null;
      queue.current = [];
    },
    [],
  );

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {shown && (
        <ConfirmDialog
          {...shown.options}
          key={shown.id}
          open={open}
          onOpenChange={(next) => {
            if (!next) close(shown);
          }}
          title={shown.options.title ?? labels.question}
          confirmLabel={shown.options.confirmLabel ?? labels.confirm}
          finalFocus={shown.options.finalFocus ?? (() => (shown.opener?.isConnected ? shown.opener : null))}
          onConfirm={() => (shown.options.onConfirm ? act(shown) : shown.resolve(true))}
        />
      )}
    </ConfirmContext.Provider>
  );
}

/**
 * `const confirm = useConfirm(); if (await confirm({ title: "Delete draft?", destructive: true })) remove();`
 * The function keeps its identity. Without a `ConfirmProvider` it is `window.confirm`, so a library can call it unconditionally. Not
 * for synchronous guards (back, forward, unload): those cannot wait for a dialog.
 */
export function useConfirm(): ConfirmFunction {
  return useContext(ConfirmContext) ?? windowConfirm;
}
