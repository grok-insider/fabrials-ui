"use client";

import { useId, type ComponentProps } from "react";
import { FieldCount, countId, countLimit, mergeDescribedBy, useCountedValue, type CountProps } from "./field-count";
import { classes } from "./shared";

export type InputProps = ComponentProps<"input"> & {
  /**
   * The counter under the field: `count={true}` shows how much it holds, `{ max, unit, soft }` adds the limit. A soft limit
   * (the default) never truncates and says when the text is past it.
   */
  count?: CountProps;
};

/** One line of text. Without `count` it is an `<input>` and nothing else. */
export function Input({ count, ...props }: InputProps) {
  if (count) return <CountedInput count={count} {...props} />;
  const { className, ...rest } = props;
  return <input className={classes("fui-input", className)} {...rest} />;
}

function CountedInput({ className, count, id, value, defaultValue, onChange, "aria-describedby": describedBy, maxLength, ...props }: InputProps & { count: CountProps }) {
  const counted = useCountedValue(value, defaultValue);
  const generated = useId();
  const { maxLength: hardMax } = countLimit(count);
  const input = (
    <input
      className={classes("fui-input", className)}
      id={id}
      value={value}
      defaultValue={defaultValue}
      maxLength={hardMax ?? maxLength}
      aria-describedby={count ? mergeDescribedBy(describedBy, countId(id, generated)) : describedBy}
      onChange={(event) => {
        counted.track(event.currentTarget.value);
        onChange?.(event);
      }}
      {...props}
    />
  );
  return (
    <div className="fui-count-field">
      {input}
      <FieldCount count={count} id={countId(id, generated)} value={counted.shown} />
    </div>
  );
}
