"use client";
/*! Adapted from the prompt input of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from "react";
import {
  Button,
  IconButton,
  Spinner,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  WorkingLight,
  useLabels,
  useMediaQuery,
  type ButtonProps,
} from "@fabrials/ui";
import { assignRef, classes } from "@fabrials/ui/internal";
import { ArrowUpIcon, SquareIcon } from "./chat-icons";

export type ChatComposerStatus = "ready" | "submitting" | "streaming";

/** The composer's words, as a `LabelsProvider` sets them (scope `composer`). The props of the same meaning win over them. */
export type ChatComposerLabels = {
  /** The field's name. */
  label: string;
  placeholder: string;
  send: string;
  queue: string;
  stop: string;
};

const COMPOSER_LABELS: ChatComposerLabels = {
  label: "Message",
  placeholder: "Message",
  send: "Send message",
  queue: "Queue message",
  stop: "Stop",
};

export type ChatComposerProps = Omit<ComponentProps<"form">, "children" | "defaultValue" | "onSubmit"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Sends what is written, as it is written. The field is empty then, or the host's to empty when the host holds the `value`. */
  onSubmit: (value: string) => void;
  /** With it, a stop key stands in the send key's place while the host is busy, or beside it with `queueWhileBusy`. */
  onStop?: () => void;
  /** `submitting` while the message is on its way, `streaming` while its answer arrives. */
  status?: ChatComposerStatus;
  /** Whether a message can be sent while an answer arrives. The host keeps it until its turn. */
  queueWhileBusy?: boolean;
  /**
   * Whether Enter sends. By default it does where the first pointer is a mouse or a trackpad, and writes a line where it is a finger,
   * as the keyboard of a phone expects. Shift with Enter always writes a line, and Ctrl or Cmd with Enter always sends.
   */
  submitOnEnter?: boolean;
  disabled?: boolean;
  /** Nothing can be sent yet (a file is still going up), and the field can be written in. */
  submitDisabled?: boolean;
  /** Whether an empty field can be sent, for a message that is only files. */
  allowEmptySubmit?: boolean;
  placeholder?: string;
  /** The field's name. */
  label?: string;
  sendLabel?: string;
  /** The send key's name while the host is busy and the message would wait. */
  queueLabel?: string;
  stopLabel?: string;
  /** Over the field: the files that go with the message (`Attachments`). */
  attachments?: ReactNode;
  /** Under the field, at the start: `ComposerButton`, `ComposerToggle`, `ComposerSelect`, `ComposerMenu`, and last a `VoiceInputButton`. */
  tools?: ReactNode;
  /** Beside the send key, before it. */
  trailing?: ReactNode;
  /** A line under everything: what it costs, what it may read. */
  footer?: ReactNode;
  onPasteFiles?: (files: File[]) => void;
  /** Called by Backspace in an empty field. */
  onRemoveLastAttachment?: () => void;
  textareaRef?: Ref<HTMLTextAreaElement>;
  textareaProps?: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange" | "placeholder" | "disabled">;
  /** How tall the field grows before it scrolls. */
  maxHeight?: string;
  /**
   * The working light along the composer's edge. By default it is on only while the message is being sent: while the answer arrives, the
   * answer shows that it works, and here the stop key does.
   */
  working?: boolean;
};

/**
 * The field a message is written in, as tall as its words, which run their own way; an empty one runs as the page does, with its
 * placeholder. The composer's, and that of an `EditableMessage`. Internal.
 */
export function MessageField({ value, dir = value ? "auto" : undefined, className, ref, ...props }: ComponentProps<"textarea">) {
  const field = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const node = field.current;
    if (!node || typeof CSS === "undefined" || CSS.supports?.("field-sizing", "content")) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      rows={1}
      {...props}
      className={classes("fui-composer-input", className)}
      dir={dir}
      ref={(node) => {
        field.current = node;
        return assignRef(ref, node);
      }}
      value={value}
    />
  );
}

/**
 * Where a message is written: one plate that grows with its text, with the files over it, the tools under it and one key to send. The
 * host owns the draft, the files and the request.
 */
export function ChatComposer({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSubmit,
  onStop,
  status = "ready",
  queueWhileBusy = false,
  submitOnEnter,
  disabled = false,
  submitDisabled = false,
  allowEmptySubmit = false,
  placeholder,
  label,
  sendLabel,
  queueLabel,
  stopLabel,
  attachments,
  tools,
  trailing,
  footer,
  onPasteFiles,
  onRemoveLastAttachment,
  textareaRef,
  textareaProps,
  maxHeight = "min(40vh, 16rem)",
  working = status === "submitting",
  className,
  ...props
}: ChatComposerProps) {
  const labels = useLabels("composer", COMPOSER_LABELS);
  const byFinger = useMediaQuery("(pointer: coarse)");
  const enterSends = submitOnEnter ?? !byFinger;
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const local = useRef<HTMLTextAreaElement | null>(null);
  const composing = useRef(false);
  const busy = status !== "ready";
  const empty = value.trim().length === 0;
  const blocked = disabled || submitDisabled || (empty && !allowEmptySubmit) || (busy && !queueWhileBusy);

  const setValue = useCallback(
    (next: string) => {
      if (valueProp === undefined) setInner(next);
      onValueChange?.(next);
    },
    [valueProp, onValueChange],
  );

  // The key that sends turns off with an empty field and the one that stops goes away, and the focus would go with them. Who pressed
  // one from the keyboard is back in the field.
  const handBack = (key: Element | null | undefined) => {
    if (key?.matches(":focus-visible")) local.current?.focus();
  };

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (blocked) return;
    handBack((event?.nativeEvent as SubmitEvent | undefined)?.submitter);
    onSubmit(value);
    if (valueProp === undefined) setValue("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    textareaProps?.onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Enter" && !event.shiftKey) {
      // The Enter that ends a composition belongs to the input method. Safari sends it once the composition is over, as key 229.
      if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (!enterSends && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      submit();
      return;
    }
    // A Backspace that is held down empties the field and stops there.
    if (event.key === "Backspace" && !event.repeat && event.currentTarget.value === "" && onRemoveLastAttachment) {
      event.preventDefault();
      onRemoveLastAttachment();
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    textareaProps?.onPaste?.(event);
    if (event.defaultPrevented || !onPasteFiles) return;
    const files = Array.from(event.clipboardData?.items ?? [], (item) => (item.kind === "file" ? item.getAsFile() : null)).filter((file) => file !== null);
    if (files.length > 0) {
      event.preventDefault();
      onPasteFiles(files);
    }
  };

  return (
    <form
      {...props}
      aria-busy={status === "submitting" || undefined}
      className={classes("fui-composer", className)}
      data-disabled={disabled || undefined}
      data-status={status}
      data-working={working || undefined}
      onSubmit={submit}
    >
      {attachments ? <div className="fui-composer-attachments">{attachments}</div> : null}
      <MessageField
        enterKeyHint={enterSends ? "send" : "enter"}
        name="message"
        {...textareaProps}
        aria-label={label ?? labels.label}
        disabled={disabled}
        onChange={(event) => setValue(event.currentTarget.value)}
        onCompositionEnd={(event) => {
          composing.current = false;
          textareaProps?.onCompositionEnd?.(event);
        }}
        onCompositionStart={(event) => {
          composing.current = true;
          textareaProps?.onCompositionStart?.(event);
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        placeholder={placeholder ?? labels.placeholder}
        ref={(node) => {
          local.current = node;
          return assignRef(textareaRef, node);
        }}
        style={{ maxHeight, ...textareaProps?.style }}
        value={value}
      />
      <div className="fui-composer-toolbar">
        <div className="fui-composer-tools">{tools}</div>
        <div className="fui-composer-actions">
          {trailing}
          {busy && onStop ? (
            <IconButton
              className="fui-composer-stop"
              label={stopLabel ?? labels.stop}
              onClick={(event) => {
                handBack(event.currentTarget);
                onStop();
              }}
              size="sm"
              variant="outline"
            >
              <SquareIcon />
            </IconButton>
          ) : null}
          {busy && onStop && !queueWhileBusy ? null : (
            <Button
              aria-label={busy ? (queueLabel ?? labels.queue) : (sendLabel ?? labels.send)}
              className="fui-composer-send"
              data-busy={busy || undefined}
              disabled={blocked}
              size="icon-sm"
              type="submit"
            >
              {status === "submitting" && !onStop ? <Spinner aria-hidden /> : <ArrowUpIcon />}
            </Button>
          )}
        </div>
      </div>
      {footer ? <div className="fui-composer-footer">{footer}</div> : null}
      {working ? <WorkingLight /> : null}
    </form>
  );
}

export type ComposerButtonProps = Omit<ButtonProps, "aria-label" | "loading" | "loadingLabel" | "size" | "variant"> & {
  /** The key's name. */
  label: string;
  icon?: ReactNode;
  /** Words beside the mark. Without them the key is a square with the mark alone. */
  children?: ReactNode;
  /** What a pointer or the focus reads over the key. */
  tooltip?: ReactNode;
};

/** A key under the field: a mark, words, or both. */
export function ComposerButton({ label, icon, children, tooltip, className, ...props }: ComposerButtonProps) {
  const key = (
    <Button {...props} aria-label={label} className={classes("fui-composer-pill", className)} size={children ? "sm" : "icon-sm"} variant="ghost">
      {icon}
      {children}
    </Button>
  );
  if (!tooltip) return key;
  return (
    <Tooltip>
      <TooltipTrigger render={key} />
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export type ComposerToggleProps = Omit<ComposerButtonProps, "onClick"> & {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
};

/** A key that stays on: something the next message is sent with. */
export function ComposerToggle({ pressed, onPressedChange, ...props }: ComposerToggleProps) {
  return <ComposerButton {...props} aria-pressed={pressed} data-state={pressed ? "on" : "off"} onClick={() => onPressedChange(!pressed)} />;
}
