"use client";

import { useContext, useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type SyntheticEvent } from "react";
import { Pencil } from "lucide-react";
import { commitDecision } from "./editable-text-logic";
import { FieldContext, useAroundOff } from "./field-context";
import { IconButton } from "./icon-button";
import { Input } from "./input";
import { useLabels } from "./labels";
import { Spinner } from "./spinner";
import { classes } from "./shared";
import { TruncatedText } from "./truncated-text";

const LABELS = { trigger: "Rename", pending: "Saving" };

export type EditableTextProps = Omit<ComponentProps<"span">, "children" | "onChange" | "onError" | "onBlur"> & {
  value: string;
  /** Called with the trimmed text, when it changed. A promise keeps the field pending until it settles. */
  onCommit: (next: string) => void | Promise<void>;
  /** A commit the host refused: the old text comes back and this hears why. */
  onError?: (error: unknown) => void;
  /** A host that owns the request says its commit has not settled yet, the same as a promise it returned. */
  pending?: boolean;
  /** Controlled editing; `defaultEditing` and `onEditingChange` otherwise. */
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  /** How the text itself starts an edit: nothing (a trigger only, the default), a double click, a single one. */
  startOn?: "none" | "doubleClick" | "click";
  /** A pencil beside the text that starts an edit. */
  showTrigger?: boolean;
  /** The pencil's name ("Rename"). */
  triggerLabel?: string;
  /** The field's name for a screen reader ("Rename chat"). Left out, it is the label of the `Field` around it, or `triggerLabel`. */
  label?: string;
  placeholder?: string;
  maxLength?: number;
  /** Select everything as the field takes focus (the default). */
  selectOnEdit?: boolean;
  /** The text's own direction: any script reads the right way round with the ellipsis at its end. */
  dir?: "auto" | "ltr" | "rtl";
  /** A tooltip with the whole text while it is cut short (the default). */
  truncate?: boolean;
  /** What is announced while a commit is in flight ("Saving"). */
  pendingLabel?: string;
  fieldClassName?: string;
};

/**
 * A title renamed where it is read: Enter commits, Escape cancels, leaving the field commits, and a text that did not
 * change or came out empty calls nobody. The pencil or the text itself (`startOn`) opens the field, which takes focus with
 * its text selected; Enter and Escape give the focus back to what opened it. Put it inside a row that is a link and it keeps
 * the row from navigating while it is edited.
 */
export function EditableText({
  value,
  onCommit,
  onError,
  pending: pendingProp,
  editing: editingProp,
  defaultEditing = false,
  onEditingChange,
  startOn = "none",
  showTrigger = false,
  triggerLabel,
  label,
  placeholder,
  maxLength,
  selectOnEdit = true,
  dir = "auto",
  truncate = true,
  pendingLabel,
  className,
  fieldClassName,
  ...props
}: EditableTextProps) {
  const labels = useLabels("editableText", LABELS, { trigger: triggerLabel, pending: pendingLabel });
  const [uncontrolled, setUncontrolled] = useState(defaultEditing);
  const editing = editingProp ?? uncontrolled;
  const [draft, setDraft] = useState(value);
  const [pendingValue, setPendingValue] = useState<string | null>(null);
  const waiting = pendingProp === true || pendingValue !== null;
  const field = useRef<HTMLInputElement>(null);
  const display = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLSpanElement>(null);
  const ignoreBlur = useRef(false);
  const settled = useRef(0);
  /** The edit began here, so the pencil or the text gets the focus back when a key ends it. */
  const goBack = useRef(false);
  const text = pendingValue ?? value;
  const around = useContext(FieldContext);
  const off = useAroundOff();
  // With no pencil beside it the text is the keyboard's way in: a button that says what it does. Otherwise it is only text.
  const textIsKey = startOn !== "none" && !showTrigger && !off;

  const setEditing = (next: boolean) => {
    if (editingProp === undefined) setUncontrolled(next);
    onEditingChange?.(next);
  };

  useEffect(() => {
    if (!editing) return;
    const node = field.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    if (selectOnEdit) node.select();
  }, [editing, selectOnEdit]);

  // What opened the field is drawn again when editing ends, so the focus goes back after that render.
  useEffect(() => {
    if (editing || !goBack.current) return;
    goBack.current = false;
    (root.current?.querySelector<HTMLElement>('[data-slot="editable-text-trigger"]') ?? display.current)?.focus({ preventScroll: true });
  }, [editing]);

  const start = (event: SyntheticEvent) => {
    // What opens the field is the field's, not the row's: a link around it stays put.
    event.preventDefault();
    event.stopPropagation();
    goBack.current = true;
    ignoreBlur.current = false;
    setDraft(value);
    setEditing(true);
  };

  const cancel = () => {
    ignoreBlur.current = true;
    setDraft(value);
    setEditing(false);
  };

  const commit = () => {
    if (!editing) return;
    const decision = commitDecision(draft, value);
    ignoreBlur.current = true;
    setEditing(false);
    if (decision.kind !== "commit") {
      setDraft(value);
      return;
    }
    const next = decision.value;
    const generation = ++settled.current;
    setDraft(next);
    setPendingValue(next);
    let result: void | Promise<void>;
    try {
      result = onCommit(next);
    } catch (error) {
      if (settled.current === generation) setPendingValue(null);
      onError?.(error);
      return;
    }
    if (result && typeof result.then === "function") {
      result.then(
        () => {
          if (settled.current === generation) setPendingValue(null);
        },
        (error: unknown) => {
          if (settled.current === generation) setPendingValue(null);
          onError?.(error);
        },
      );
    } else setPendingValue(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // An input method's Enter chooses a candidate; it is not the end of the edit.
    if (event.nativeEvent.isComposing) {
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      commit();
      return;
    }
    event.stopPropagation();
  };

  // While the field is open the row around it (a link, a menu row) stays out of the way. A press keeps its default, which puts
  // the caret where the pointer is.
  const own = (event: SyntheticEvent) => event.stopPropagation();

  return (
    <span
      ref={root}
      data-slot="editable-text"
      data-editing={editing || undefined}
      data-pending={waiting || undefined}
      aria-busy={waiting || undefined}
      className={classes("fui-editable-text", className)}
      {...props}
    >
      {editing ? (
        <Input
          ref={field}
          aria-label={label ?? (around?.labelledBy ? undefined : labels.trigger)}
          className={classes("fui-editable-text-field", fieldClassName)}
          dir={dir}
          maxLength={maxLength}
          placeholder={placeholder}
          value={draft}
          onBlur={() => {
            if (ignoreBlur.current) {
              ignoreBlur.current = false;
              return;
            }
            // The person has gone somewhere else: the text is kept and the focus stays with them.
            goBack.current = false;
            commit();
          }}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onKeyDown={onKeyDown}
          onMouseDown={own}
          onPointerDown={own}
        />
      ) : (
        <span
          ref={display}
          className="fui-editable-text-value"
          dir={dir}
          {...(textIsKey ? { role: "button", tabIndex: 0, "aria-description": label ?? labels.trigger } : undefined)}
          onClick={
            startOn === "none" || off
              ? undefined
              : (event) => {
                  if (event.detail === 1 && startOn === "doubleClick") return;
                  start(event);
                }
          }
          onKeyDown={
            textIsKey
              ? (event) => {
                  if (event.key === "Enter" || event.key === " " || event.key === "F2") start(event);
                }
              : undefined
          }
        >
          {truncate ? <TruncatedText>{text}</TruncatedText> : text}
        </span>
      )}
      {showTrigger && !editing ? (
        <IconButton
          className="fui-editable-text-trigger"
          data-slot="editable-text-trigger"
          disabled={off}
          label={labels.trigger}
          onClick={start}
          size="icon-xs"
          variant="ghost"
        >
          {waiting ? <Spinner aria-hidden className="fui-editable-text-spinner" /> : <Pencil aria-hidden size={14} />}
        </IconButton>
      ) : null}
      {waiting ? (
        <>
          {showTrigger && !editing ? null : <Spinner aria-hidden className="fui-editable-text-spinner" />}
          <span className="fui-sr-only" role="status">
            {labels.pending}
          </span>
        </>
      ) : null}
    </span>
  );
}
