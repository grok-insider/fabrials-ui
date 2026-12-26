"use client";
/*! Adapted from the message of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { CopyStatus, IconButton, LocalTime, Tooltip, TooltipContent, TooltipTrigger, useCopy, useLabels, type IconButtonProps } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import { CheckIcon, CopyIcon, OctagonXIcon } from "./chat-icons";

export type ChatRole = "user" | "assistant" | "system";

export type ChatMessageProps = ComponentProps<"div"> & {
  from: ChatRole;
  /** The keys under the message: a `MessageActions`. */
  actions?: ReactNode;
  /**
   * Keeps the actions in view, for the last answer. Without it they come with a pointer over the message or the focus on one of them;
   * a touch screen always shows them.
   */
  pinActions?: boolean;
  bodyClassName?: string;
  /** The answer is still arriving: the message is `aria-busy` and a caret stands after its last word. Turn it off when the stream ends. */
  streaming?: boolean;
  /**
   * The caret of an answer that arrives: solid while words come, blinking when none has for a while. `false` leaves it out, for a
   * renderer that fades each new word in: the caret would stand after words that cannot be seen yet.
   */
  caret?: boolean;
  /** What went wrong with the message, in a sentence: it was not sent, or its answer stopped. */
  error?: ReactNode;
};

/** Where the caret goes: just after the last word of `body`, in its line; at the start while there is none. */
function caretPlace(body: HTMLElement, caret: HTMLElement): { x: number; y: number; height: number } {
  const frame = body.getBoundingClientRect();
  // From the end, so the length of the answer costs nothing. Only what is hidden inside the body does not count: a dialog hides the
  // whole page from a screen reader.
  const last = document
    .createTreeWalker(body, NodeFilter.SHOW_TEXT, (node) => {
      const hidden = node.parentElement?.closest("[aria-hidden='true'], .fui-sr-only");
      return !node.textContent?.trim() || (hidden && body.contains(hidden)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    })
    .lastChild() as Text | null;
  const style = getComputedStyle(body);
  const letters = (Number.parseFloat(style.fontSize) || 14) * 1.3;
  const range = document.createRange();
  // Nothing to stand after, or a document without layout (a test's DOM), which cannot measure text: it waits in the first line.
  if (!last || typeof range.getClientRects !== "function")
    return { x: style.direction === "rtl" ? frame.width - caret.offsetWidth : 0, y: ((Number.parseFloat(style.lineHeight) || letters) - letters) / 2, height: letters };
  const end = last.data.trimEnd().length;
  range.setStart(last, Math.max(0, end - 1));
  range.setEnd(last, end);
  const rects = range.getClientRects();
  const box = rects[rects.length - 1] ?? range.getBoundingClientRect();
  const rtl = getComputedStyle(last.parentElement ?? body).direction === "rtl";
  return {
    x: (rtl ? box.left - caret.offsetWidth - 2 : box.right + 2) - frame.left,
    y: box.top - frame.top,
    height: box.height || letters,
  };
}

/** Keeps the caret after the last word as the body grows, and marks it stalled when nothing has arrived for 700 ms: it blinks only then. */
function useStreamCaret(shown: boolean) {
  const body = useRef<HTMLDivElement | null>(null);
  const caret = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const node = body.current;
    const mark = caret.current;
    if (!shown || !node || !mark) return;
    let frame = 0;
    let stall = 0;
    const place = () => {
      frame = 0;
      const { x, y, height } = caretPlace(node, mark);
      mark.style.translate = `${Math.round(x)}px ${Math.round(y + height * 0.12)}px`;
      mark.style.height = `${Math.round(height * 0.76)}px`;
    };
    const update = () => {
      if (!frame) frame = requestAnimationFrame(place);
      mark.removeAttribute("data-stalled");
      window.clearTimeout(stall);
      stall = window.setTimeout(() => mark.setAttribute("data-stalled", ""), 700);
    };
    place();
    update();
    const mutations = new MutationObserver(update);
    mutations.observe(node, { childList: true, subtree: true, characterData: true });
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    sizes?.observe(node);
    // A font that arrives after the words moves the last of them, and nothing else says so.
    document.fonts?.addEventListener("loadingdone", update);
    return () => {
      mutations.disconnect();
      sizes?.disconnect();
      document.fonts?.removeEventListener("loadingdone", update);
      cancelAnimationFrame(frame);
      window.clearTimeout(stall);
    };
  }, [shown]);
  return { body, caret };
}

export function ChatMessage({
  from,
  actions,
  pinActions = false,
  streaming = false,
  caret = true,
  error,
  className,
  bodyClassName,
  children,
  ...props
}: ChatMessageProps) {
  const hasCaret = streaming && caret;
  const stream = useStreamCaret(hasCaret);
  return (
    <div
      aria-busy={streaming || undefined}
      className={classes("fui-chat-message", className)}
      data-pin-actions={pinActions || undefined}
      data-role={from}
      data-streaming={streaming || undefined}
      {...props}
    >
      <div className={classes("fui-chat-message-body", bodyClassName)} ref={stream.body}>
        {children}
        {hasCaret ? <span aria-hidden="true" className="fui-stream-caret" data-skeleton="hide" ref={stream.caret} /> : null}
      </div>
      {error ? <MessageFailure>{error}</MessageFailure> : null}
      {actions}
    </div>
  );
}

/** What went wrong with one thing of a conversation: its words in ink beside a mark, read out when they appear. Internal. */
export function MessageFailure({ className, children, ...props }: ComponentProps<"p">) {
  return (
    <p className={classes("fui-message-failure", className)} role="alert" {...props}>
      <OctagonXIcon />
      <span>{children}</span>
    </p>
  );
}

export function MessageActions({ className, ...props }: ComponentProps<"div">) {
  return <div className={classes("fui-message-actions", className)} {...props} />;
}

export type MessageActionProps = Omit<IconButtonProps, "tooltip"> & {
  /** What a pointer or the focus reads over the key. Default: its name. */
  tooltip?: ReactNode;
};

/** A key of a message: a mark with a name. 28 px under a pointer, 44 under a finger. */
export function MessageAction({ tooltip, className, ...props }: MessageActionProps) {
  return <IconButton className={classes("fui-message-action", className)} size="icon-xs" tooltip={tooltip ?? true} {...props} />;
}

/** The names of the keys the library draws itself, as a `LabelsProvider` sets them (scope `messageActions`). A key's own props win. */
export type MessageActionsLabels = {
  copy: string;
  copied: string;
  /** What is said when the text could not be copied. */
  copyFailed: string;
  /** The name of `EditMessageAction`. */
  edit: string;
};

export const MESSAGE_ACTIONS_LABELS: MessageActionsLabels = { copy: "Copy", copied: "Copied", copyFailed: "Could not copy", edit: "Edit" };

/**
 * Copies the message. The key keeps its name while its mark shows the copy that just happened, and a live region beside it says it: a
 * key that renames itself is not read out by every screen reader.
 */
export function CopyMessageAction({
  text,
  onCopy,
  label,
  copiedLabel,
  tooltip,
  ...props
}: Omit<MessageActionProps, "label" | "children" | "onClick" | "onCopy"> & {
  text: string | (() => string);
  /** Puts the text somewhere instead of the clipboard; the copy is then not done at all. */
  onCopy?: (text: string) => void | Promise<void>;
  label?: string;
  copiedLabel?: string;
}) {
  const labels = useLabels("messageActions", MESSAGE_ACTIONS_LABELS, { copy: label, copied: copiedLabel });
  const { status, copy } = useCopy({ resetAfter: 2000 });
  return (
    <>
      <MessageAction
        {...props}
        data-copied={status === "copied" || undefined}
        label={labels.copy}
        onClick={() => void copy(text, onCopy)}
        tooltip={tooltip ?? { idle: labels.copy, copied: labels.copied, failed: labels.copyFailed }[status]}
      >
        {status === "copied" ? <CheckIcon /> : <CopyIcon />}
      </MessageAction>
      <CopyStatus labels={{ copied: labels.copied, failed: labels.copyFailed }} status={status} />
    </>
  );
}

export type MessageTimestampProps = Omit<ComponentProps<"time">, "children" | "dateTime" | "prefix" | "title"> & {
  /** The instant as text ("2026-09-27T09:31:00Z"), for a host that formats its own `label`. */
  dateTime?: string;
  /** The words of a ready-made label. */
  label?: string;
  /** A tooltip of your own for the ready-made label. */
  detail?: ReactNode;
  /**
   * When the message was sent. Rendered in the reader's zone and locale, with the server's text hidden until the page has
   * hydrated, so nothing moves and no server time is ever shown. It wins over `dateTime` and `label`.
   */
  date?: Date | string | number | null;
  /** The reader's language for `date`: the provider's, else the browser's. */
  locale?: Intl.LocalesArgument;
  /** Fixes the zone of `date` (a screenshot, a transcript). Default: the reader's own. */
  timeZone?: string;
  /** What `date` shows: "09:31" today and "Sep 26, 09:31" another day (the default), the time, or the whole date and time. */
  format?: "message" | "time" | "dateTime";
};

/** When a message was sent. */
export function MessageTimestamp({ dateTime, label, detail, date, locale, timeZone, format = "message", className, ...props }: MessageTimestampProps) {
  const own = classes("fui-message-time", className);
  if (date !== undefined && date !== null)
    return <LocalTime {...props} className={own} format={format} locale={locale} timeZone={timeZone} titleFormat="dateTime" value={date} />;
  if (dateTime === undefined || label === undefined) return null;
  const time = (
    <time {...props} className={own} dateTime={dateTime}>
      {label}
    </time>
  );
  if (!detail) return time;
  return (
    <Tooltip>
      <TooltipTrigger render={time} />
      <TooltipContent>{detail}</TooltipContent>
    </Tooltip>
  );
}
