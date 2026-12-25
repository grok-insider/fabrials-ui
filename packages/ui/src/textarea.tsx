"use client";

import { useEffect, useId, useRef, type ComponentProps, type CSSProperties } from "react";
import { FieldCount, countId, countLimit, mergeDescribedBy, useCountedValue, type CountProps } from "./field-count";
import { assignRef, classes } from "./shared";

export type TextareaProps = ComponentProps<"textarea"> & {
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
export function Textarea({
  className,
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
}: TextareaProps) {
  const own = useRef<HTMLTextAreaElement | null>(null);
  const counted = useCountedValue(value, defaultValue);
  const generated = useId();
  const measure = () => {
    const node = own.current;
    if (!autoResize || fieldSizing || !node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight + node.offsetHeight - node.clientHeight}px`;
  };
  useEffect(measure);
  const area = (
    <textarea
      className={classes("fui-input", "fui-textarea", className)}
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
      aria-describedby={count ? mergeDescribedBy(describedBy, countId(id, generated)) : describedBy}
      ref={(node) => {
        own.current = node;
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
  if (!count) return area;
  return (
    <div className="fui-count-field">
      {area}
      <FieldCount count={count} id={countId(id, generated)} value={counted.shown} />
    </div>
  );
}
