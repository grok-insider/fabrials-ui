"use client";

import { useId, type ComponentProps } from "react";
import { fieldSize, type SizeWord } from "./canonical-size";
import { useFieldControl } from "./field-context";
import { FieldCount, countId, countLimit, useCountedValue, type CountProps } from "./field-count";
import { classes, idList } from "./shared";

export type InputProps = Omit<ComponentProps<"input">, "size"> & {
  /** `sm` is 32 px, `default` 40, `lg` 44. A number is the browser's own `size`, how many characters wide the field is. */
  size?: SizeWord | number;
  /**
   * The counter under the field: `count={true}` shows how much it holds, `{ max, unit, soft }` adds the limit. A soft limit
   * (the default) never truncates and says when the text is past it.
   */
  count?: CountProps;
};

/** One line of text. Without `count` it is an `<input>` and nothing else. */
export function Input({ count, size, className, ...props }: InputProps) {
  const field = { className: classes("fui-input", className), ...fieldSize(size), ...useFieldControl(props) };
  return count ? <CountedInput count={count} {...field} /> : <input {...field} />;
}

function CountedInput({ count, className, id, value, defaultValue, onChange, "aria-describedby": describedBy, maxLength, ...props }: ComponentProps<"input"> & { count: CountProps }) {
  const counted = useCountedValue(value, defaultValue);
  const counter = countId(id, useId());
  return (
    <div className="fui-count-field">
      <input
        className={className}
        id={id}
        value={value}
        defaultValue={defaultValue}
        maxLength={countLimit(count).maxLength ?? maxLength}
        aria-describedby={idList(describedBy, counter)}
        onChange={(event) => {
          counted.track(event.currentTarget.value);
          onChange?.(event);
        }}
        {...props}
      />
      <FieldCount count={count} id={counter} value={counted.shown} />
    </div>
  );
}
