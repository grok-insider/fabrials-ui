"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from "react";
import type { HeadingLevel } from "./page-header";
import { assignRef, classes } from "./shared";
import {
  ConfirmAnswers,
  useConfirmAction,
  type ConfirmAcknowledgement,
  type ConfirmOutcome,
  type ConfirmQuestionProps,
} from "./use-confirm-action";

export type InlineConfirmAcknowledgement = ConfirmAcknowledgement;

type QuestionProps = ConfirmQuestionProps &
  Omit<ComponentProps<"div">, keyof ConfirmQuestionProps> & {
    /** Makes the title a heading. Without it the title is a paragraph that names the group. */
    headingLevel?: HeadingLevel;
    /** The safe answer was given: the cancel button or Escape. */
    onCancel?: () => void;
    /** `false` shows the question without moving the focus or scrolling: one that is already on the page when it loads. */
    autoFocus?: boolean;
    /** @deprecated The name is `finalFocus`. */
    returnFocusRef?: RefObject<HTMLElement | null>;
    /** @deprecated The name is `details`. */
    children?: ComponentProps<"div">["children"];
  };

export type InlineConfirmProps = QuestionProps & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * A confirmation asked in place, not in a dialog: the page stays usable around it. It is a group named by its question
 * (an `alertdialog` would promise a modal that is not there). When it opens the safe answer takes focus and the block
 * scrolls clear of a sticky `ActionBar`; Escape is the safe answer; when it closes focus goes back to the control that
 * asked. For a question that must stop everything, use `ConfirmDialog`.
 */
export function InlineConfirm({ open, defaultOpen = false, onOpenChange, ...props }: InlineConfirmProps) {
  const [own, setOwn] = useState(defaultOpen);
  if (!(open ?? own)) return null;
  return (
    <Question
      {...props}
      onClose={() => {
        if (open === undefined) setOwn(false);
        onOpenChange?.(false);
      }}
    />
  );
}

function Question({
  title,
  description,
  details,
  headingLevel,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  destructive,
  onConfirm,
  onCancel,
  pending,
  error,
  fallbackError,
  acknowledgement,
  acknowledgementKey,
  returnFocusRef,
  finalFocus = returnFocusRef,
  autoFocus = true,
  onClose,
  className,
  children,
  onKeyDown,
  ref,
  ...props
}: QuestionProps & { onClose: () => void }) {
  const id = useId();
  const { working, confirm, notes } = useConfirmAction({ onConfirm, pending, error, fallbackError, acknowledgement, acknowledgementKey });
  const root = useRef<HTMLDivElement | null>(null);
  const safe = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const outcome = useRef<ConfirmOutcome>("dismissed");
  const target = useRef(finalFocus);
  useEffect(() => {
    target.current = finalFocus;
  });

  useLayoutEffect(() => {
    const node = root.current;
    return () => {
      // Runs before the block leaves the document, while focus is still inside it. The frame is waited for so a trigger
      // that was unmounted while the question was open is back; a block that is still there (React's strict mode
      // rehearsing an unmount) keeps its focus.
      if (!node?.contains(document.activeElement)) return;
      requestAnimationFrame(() => {
        if (node.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
        const wanted = typeof target.current === "function" ? target.current("", outcome.current) : target.current;
        if (wanted === false) return;
        const named = wanted && typeof wanted === "object" ? ("current" in wanted ? wanted.current : wanted) : null;
        [named, opener.current].find((element) => element?.isConnected)?.focus();
      });
    };
  }, []);

  useEffect(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !root.current?.contains(active)) opener.current = active;
    if (autoFocus) {
      // Focus first, without the browser's own jump; then one scroll that keeps the whole block clear of a sticky bar.
      safe.current?.focus({ preventScroll: true });
      root.current?.scrollIntoView({ block: "nearest" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on opening: a host that flips `autoFocus` later does not move the focus
  }, []);

  const cancel = () => {
    if (working) return;
    onCancel?.();
    onClose();
  };

  const Title = headingLevel ? (`h${headingLevel}` as "h2") : "p";
  return (
    <div
      data-slot="inline-confirm"
      role="group"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      {...props}
      // One that is on the page when it loads has nothing to arrive for.
      className={classes("fui-inline-confirm", autoFocus && "fui-rise", className)}
      data-destructive={destructive || undefined}
      data-pending={working || undefined}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
        // Escape answers this question only: a sheet or a dialog around it stays open.
        event.stopPropagation();
        cancel();
      }}
      ref={(node) => {
        root.current = node;
        return assignRef(ref, node);
      }}
    >
      <div className="fui-inline-confirm-text">
        <Title className="fui-inline-confirm-title" id={`${id}-title`}>
          {title}
        </Title>
        {description && (
          <p className="fui-inline-confirm-description" id={`${id}-description`}>
            {description}
          </p>
        )}
      </div>
      {details}
      {children}
      {notes}
      <div className="fui-inline-confirm-actions">
        <ConfirmAnswers
          confirmLabel={confirmLabel}
          pendingLabel={pendingLabel}
          cancelLabel={cancelLabel}
          destructive={destructive}
          working={working}
          safe={safe}
          onCancel={cancel}
          onConfirm={async () => {
            if (!(await confirm())) return;
            outcome.current = "confirmed";
            onClose();
          }}
        />
      </div>
    </div>
  );
}

export type UseInlineConfirmResult = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** For the control that asks: it opens the question, says whether it is open, and takes focus back when it closes. */
  triggerProps: {
    ref: RefObject<HTMLButtonElement | null>;
    onClick: () => void;
    "aria-expanded": boolean;
  };
  /** For `InlineConfirm`, wherever on the page it is rendered. */
  confirmProps: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    finalFocus: RefObject<HTMLElement | null>;
  };
};

/**
 * The open state of an `InlineConfirm` and the wiring to the control that asks, for the usual case where the two are in
 * different places: `<Button {...confirm.triggerProps}>` in a bar and `<InlineConfirm {...confirm.confirmProps} />` above it.
 */
export function useInlineConfirm({ defaultOpen = false }: { defaultOpen?: boolean } = {}): UseInlineConfirmResult {
  const [open, setOpen] = useState(defaultOpen);
  const trigger = useRef<HTMLButtonElement | null>(null);
  return {
    open,
    setOpen,
    triggerProps: { ref: trigger, onClick: () => setOpen(true), "aria-expanded": open },
    confirmProps: { open, onOpenChange: setOpen, finalFocus: trigger },
  };
}
