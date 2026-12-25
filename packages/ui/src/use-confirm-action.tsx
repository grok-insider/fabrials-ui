"use client";

// What ConfirmDialog and InlineConfirm share: the props of a question, the run of its action, its box to tick and its two answers. Internal.
import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import type { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { CircleAlert } from "lucide-react";
import { Button } from "./button";
import { useLabels } from "./labels";
import { NativeCheckbox } from "./native-checkbox";

export type ConfirmResult = { ok: true } | { ok: false; error: string };

/** Whether the question closed because the action ran and succeeded, or was dismissed with Cancel or Escape. */
export type ConfirmOutcome = "confirmed" | "dismissed";

type CloseType = Parameters<Extract<BaseDialog.Popup.Props["finalFocus"], (...args: never[]) => unknown>>[0];

/**
 * Where the focus goes when the question closes: Base UI's `finalFocus` (`false` for nowhere, a ref, or a function that returns an
 * element), with the outcome as a second argument. An action that removes its trigger names the element that now holds the result,
 * and a dismissed question still goes back to the trigger: a function that returns nothing keeps the default.
 */
export type ConfirmFinalFocus =
  | boolean
  | RefObject<HTMLElement | null>
  | ((closeType: CloseType, outcome: ConfirmOutcome) => boolean | HTMLElement | null | void);

export type ConfirmAcknowledgement = {
  /** The sentence beside the box: what the person agrees to. */
  label: ReactNode;
  /** The answer is refused until the box is ticked. On by default. */
  required?: boolean;
  /** Said when the answer is pressed with the box empty. */
  error?: ReactNode;
  onCheckedChange?: (checked: boolean) => void;
};

export type ConfirmLabels = {
  /** The safe answer. */
  cancel: ReactNode;
  /** The answer of a `useConfirm` that is given no `confirmLabel`. */
  confirm: ReactNode;
  /** The question of a `useConfirm` that is given no `title`. */
  question: string;
  /** Said of an action that failed without a reason. */
  failed: string;
  /** Said when the answer is pressed with the box empty. */
  acknowledge: ReactNode;
};
export const CONFIRM_LABELS: ConfirmLabels = {
  cancel: "Cancel",
  confirm: "Confirm",
  question: "Continue?",
  failed: "Something went wrong",
  acknowledge: "Tick the box to continue",
};
export const useConfirmLabels = () => useLabels("confirm", CONFIRM_LABELS);

type ConfirmActionProps = {
  /**
   * The action. A promise keeps the question open with the answer at work and deaf to a second press. It closes when the promise
   * settles, unless that is a rejection or `{ ok: false, error }`: the question says why it failed and stays open to try again.
   */
  onConfirm: (state: { acknowledged: boolean }) => Promise<ConfirmResult | void> | ConfirmResult | void;
  /** The host is carrying the action out: as a pending promise, when the host owns the request. */
  pending?: boolean;
  /** A failure the host knows of. */
  error?: ReactNode;
  fallbackError?: string;
  /** A box that must be ticked. Pressing the answer without it says what is missing and moves to the box; nothing is disabled. */
  acknowledgement?: ConfirmAcknowledgement;
  /** A new value empties the box: what is agreed to has changed. */
  acknowledgementKey?: string | number;
};

type ConfirmAnswersProps = {
  confirmLabel: ReactNode;
  /** What the answer says while it works. */
  pendingLabel?: ReactNode;
  cancelLabel?: ReactNode;
  /** The answer destroys something, and is the one solid red button. */
  destructive?: boolean;
};

export type ConfirmQuestionProps = ConfirmActionProps &
  ConfirmAnswersProps & {
    title: ReactNode;
    description?: ReactNode;
    /** Between the question and its answers: the records it touches, a reason to choose. */
    details?: ReactNode;
    finalFocus?: ConfirmFinalFocus;
  };

/** `confirm` runs the action, once at a time, and says whether the question may close. `notes` go between the question and its answers. */
export function useConfirmAction({ onConfirm, pending = false, error, fallbackError, acknowledgement, acknowledgementKey }: ConfirmActionProps) {
  const id = useId();
  const labels = useConfirmLabels();
  const box = useRef<HTMLInputElement>(null);
  // What an action answers late is not for a question that closed or was asked again meanwhile.
  const run = useRef<object | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [asked, setAsked] = useState<{ key?: string | number } | null>(null);
  const working = pending || busy;
  const failed = error ?? failure;
  const required = acknowledgement !== undefined && acknowledgement.required !== false;
  const missing = asked !== null && asked.key === acknowledgementKey;

  const reset = useCallback(() => {
    run.current = null;
    setBusy(false);
    setFailure(null);
    setAsked(null);
  }, []);
  useEffect(() => {
    return () => {
      run.current = null;
    };
  }, []);

  async function confirm() {
    if (working || run.current) return false;
    const acknowledged = box.current?.checked ?? false;
    if (required && !acknowledged) {
      setAsked({ key: acknowledgementKey });
      box.current?.focus();
      return false;
    }
    const own = (run.current = {});
    let reason: string | null = null;
    setFailure(null);
    try {
      const answer = onConfirm({ acknowledged });
      if (answer && "then" in answer) setBusy(true);
      const result = await answer;
      if (result && !result.ok) reason = result.error || (fallbackError ?? labels.failed);
    } catch (cause) {
      reason = cause instanceof Error && cause.message ? cause.message : (fallbackError ?? labels.failed);
    }
    if (run.current !== own) return false;
    run.current = null;
    setBusy(false);
    setFailure(reason);
    return reason === null;
  }

  const notes = (acknowledgement || failed) && (
    <>
      {acknowledgement && (
        <div className="fui-confirm-acknowledgement">
          <NativeCheckbox
            key={acknowledgementKey}
            ref={box}
            label={acknowledgement.label}
            disabled={working}
            aria-required={required || undefined}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? id : undefined}
            onChange={(event) => {
              setAsked(null);
              acknowledgement.onCheckedChange?.(event.currentTarget.checked);
            }}
          />
          {missing && <Fault id={id}>{acknowledgement.error ?? labels.acknowledge}</Fault>}
        </div>
      )}
      {failed && <Fault>{failed}</Fault>}
    </>
  );
  return { working, confirm, reset, notes };
}

function Fault({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p className="fui-confirm-error" id={id} role="alert">
      <CircleAlert aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** The safe answer, then the one that acts. */
export function ConfirmAnswers({
  confirmLabel,
  pendingLabel,
  cancelLabel,
  destructive,
  working,
  safe,
  onCancel,
  onConfirm,
}: ConfirmAnswersProps & { working: boolean; safe: Ref<HTMLButtonElement>; onCancel: () => void; onConfirm: () => void }) {
  const { cancel } = useConfirmLabels();
  return (
    <>
      <Button ref={safe} variant="outline" disabled={working} focusableWhenDisabled onClick={onCancel}>
        {cancelLabel ?? cancel}
      </Button>
      <Button variant={destructive ? "destructive" : "default"} loading={working} loadingLabel={pendingLabel} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </>
  );
}
