"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Button, useLabels } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import { MESSAGE_ACTIONS_LABELS, MessageAction, MessageFailure, type MessageActionProps } from "./chat-message";
import { PencilIcon } from "./chat-icons";
import { MessageField } from "./composer";

export type EditableMessageLabels = {
  /** The field's name. */
  label: string;
  submit: string;
  cancel: string;
  /** Why the send key is off while the field holds nothing. */
  empty: string;
  /** Why it is off while the field holds what was already sent. */
  unchanged: string;
  /** Said while the host is sending. */
  pending: string;
  /** Said when the send failed and the reason carried no words of its own. */
  failed: string;
};

const LABELS: EditableMessageLabels = {
  label: "Edit message",
  submit: "Save and send",
  cancel: "Cancel",
  empty: "Type a message to send.",
  unchanged: "Change the message to send it.",
  pending: "Sending your message.",
  failed: "The message could not be sent.",
};

function reasonOf(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  return fallback;
}

export type EditableMessageProps = Omit<ComponentProps<"form">, "children" | "onSubmit" | "onError" | "onReset"> & {
  /** The message as it was sent: the draft starts from it, and sending it back unchanged is not a change. */
  value: string;
  /**
   * Sends `next`. It may return a promise: the key waits then, and a rejection keeps the draft and says why. The host
   * closes the editor; focus comes back to `returnFocusRef` when it goes.
   */
  onSubmit: (next: string) => void | Promise<void>;
  onCancel: () => void;
  /** The field's name. */
  label?: string;
  /** Under the field, in the host's words: what sending again costs. There is no default. */
  hint?: ReactNode;
  submitLabel?: string;
  cancelLabel?: string;
  /** The host is sending: the key is busy and the field holds still. */
  pending?: boolean;
  /** The most characters the field takes. */
  maxLength?: number;
  /** A failure the host already knows about, shown where a refused send is. */
  error?: ReactNode;
  /** Where focus goes when the editor closes after a cancel or a send. */
  returnFocusRef?: RefObject<HTMLElement | null>;
  /** Takes the focus with the caret at the end when it appears. A host that keeps several editors open turns it off. */
  autoFocus?: boolean;
  /** The words of this one, over the provider's (scope `editableMessage`). `label`, `submitLabel` and `cancelLabel` win over both. */
  labels?: Partial<EditableMessageLabels>;
};

/**
 * A sent message edited where it stands, in a field that grows with the words. Escape cancels and Ctrl or Cmd with Enter sends; Enter
 * is a new line, and a key pressed while an input method is composing does neither. An empty draft, or the message as it was, cannot be
 * sent, and the line under the field says so.
 */
export function EditableMessage({
  value,
  onSubmit,
  onCancel,
  label,
  hint,
  submitLabel,
  cancelLabel,
  pending = false,
  maxLength,
  error,
  returnFocusRef,
  autoFocus = true,
  labels,
  className,
  ...props
}: EditableMessageProps) {
  const text = useLabels("editableMessage", LABELS, labels);
  const field = useRef<HTMLTextAreaElement | null>(null);
  // What was sent and has no answer yet: the same words are not sent twice while the host closes the editor.
  const sent = useRef<string | null>(null);
  const leaving = useRef(false);
  const [draft, setDraft] = useState(value);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const id = useId();
  const working = pending || sending;
  const next = draft.trim();
  const why = working ? text.pending : !next ? text.empty : next === value.trim() ? text.unchanged : null;
  const failed = failure ?? error;

  useLayoutEffect(() => {
    const node = field.current;
    if (!autoFocus || !node) return;
    node.focus();
    node.setSelectionRange(node.value.length, node.value.length);
  }, [autoFocus]);

  // After a send or a cancel the key that opened the editor takes the focus back, once its own ref is attached.
  const target = useRef(returnFocusRef);
  target.current = returnFocusRef;
  useEffect(
    () => () => {
      if (leaving.current) target.current?.current?.focus();
    },
    [],
  );

  // The host's own wait is over and the editor is still open: the same words may be sent again.
  useEffect(() => {
    if (!pending) sent.current = null;
  }, [pending]);

  const send = async () => {
    if (why || (sent.current === next && !failed)) return;
    sent.current = next;
    leaving.current = true;
    setFailure(null);
    setSending(true);
    try {
      await onSubmit(next);
    } catch (reason) {
      leaving.current = false;
      setFailure(reasonOf(reason, text.failed));
    } finally {
      setSending(false);
    }
  };

  const cancel = () => {
    leaving.current = true;
    onCancel();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Safari sends the key that ends a composition once it is over, as key 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void send();
    }
  };

  return (
    <form
      {...props}
      aria-busy={working || undefined}
      className={classes("fui-editable-message", className)}
      data-slot="editable-message"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <MessageField
        aria-describedby={hint || why ? id : undefined}
        aria-label={label ?? text.label}
        dir="auto"
        maxLength={maxLength}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onKeyDown={onKeyDown}
        readOnly={working}
        ref={field}
        value={draft}
      />
      {failed ? <MessageFailure>{failed}</MessageFailure> : null}
      <div className="fui-editable-message-bar">
        {hint || why ? (
          <p className="fui-editable-message-hint" id={id}>
            {hint}
            {hint && why ? " " : null}
            {why}
          </p>
        ) : null}
        <div className="fui-editable-message-keys">
          <Button onClick={cancel} size="sm" type="button" variant="ghost">
            {cancelLabel ?? text.cancel}
          </Button>
          <Button disabled={why !== null} focusableWhenDisabled loading={working} size="sm" type="submit">
            {submitLabel ?? text.submit}
          </Button>
        </div>
      </div>
    </form>
  );
}

export type EditMessageActionProps = Omit<MessageActionProps, "label" | "children"> & {
  /** The key's name. Default: `edit` of the scope `messageActions`. */
  label?: string;
};

/** The key of a message's action row that opens the editor in place. */
export function EditMessageAction({ label, ...props }: EditMessageActionProps) {
  const labels = useLabels("messageActions", MESSAGE_ACTIONS_LABELS);
  return (
    <MessageAction {...props} label={label ?? labels.edit}>
      <PencilIcon />
    </MessageAction>
  );
}
