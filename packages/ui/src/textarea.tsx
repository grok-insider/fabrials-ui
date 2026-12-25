"use client";

import { useEffect, useId, useRef, type ComponentProps, type CSSProperties } from "react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { useFieldControl } from "./field-context";
import { FieldCount, countId, countLimit, useCountedValue, type CountProps } from "./field-count";
import { assignRef, classes, idList } from "./shared";

export type TextareaProps = ComponentProps<"textarea"> & {
  /** Only its text and its padding: `sm` is 13 px. The height is `rows`, or `autoResize`. */
  size?: SizeWord;
  /** Grow with the text, between `minRows` and `maxRows`, then scroll. CSS `field-sizing` where the browser has it; a
   * measured height elsewhere. */
  autoResize?: boolean;
  minRows?: number;
  maxRows?: number;
  /**
   * The counter under the field: `count={true}` shows how much it holds, `{ max, unit, soft }` adds the limit. A soft limit
   * (the default) never truncates and says when the text is past it.
   */
  count?: CountProps;
};

const fieldSizing = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("field-sizing", "content");

/** Several lines of text. Without `count` it is a `<textarea>` and nothing else. */
export function Textarea(own: TextareaProps) {
  const {
    className,
    size,
    autoResize = false,
    minRows,
    maxRows,
    style,
    ref,
    onInput,
    count,
    id,
    value,
    defaultValue,
    "aria-describedby": describedBy,
    maxLength,
    ...props
  } = useFieldControl(own);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const counted = useCountedValue(count ? value : "", defaultValue);
  const generated = useId();
  const measure = () => {
    const node = area.current;
    if (!autoResize || fieldSizing || !node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight + node.offsetHeight - node.clientHeight}px`;
  };
  useEffect(measure);
  const field = (
    <textarea
      className={classes("fui-input", "fui-textarea", className)}
      data-size={canonicalSize(size, "default")}
      data-autoresize={autoResize ? "" : undefined}
      style={
        autoResize
          ? ({ ...style, "--fui-textarea-min-rows": minRows ?? 2, "--fui-textarea-max-rows": maxRows ?? 12 } as CSSProperties)
          : style
      }
      id={id}
      value={value}
      defaultValue={defaultValue}
      maxLength={countLimit(count).maxLength ?? maxLength}
      aria-describedby={count ? idList(describedBy, countId(id, generated)) : describedBy}
      ref={(node) => {
        area.current = node;
        return assignRef(ref, node);
      }}
      onInput={(event) => {
        if (count) counted.track(event.currentTarget.value);
        measure();
        onInput?.(event);
      }}
      {...props}
    />
  );
  if (!count) return field;
  return (
    <div className="fui-count-field">
      {field}
      <FieldCount count={count} id={countId(id, generated)} value={counted.shown} />
    </div>
  );
}
