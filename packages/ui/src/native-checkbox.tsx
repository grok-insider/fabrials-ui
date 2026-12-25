"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { Choice, type ChoiceWords } from "./choice";
import { useFieldControl } from "./field-context";
import { assignRef, classes } from "./shared";

export type NativeCheckboxProps = Omit<ComponentProps<"input">, "type"> &
  ChoiceWords & {
    type?: "checkbox";
    /** Mixed state (some of a group are ticked). It is a property of the element, never an attribute, so
     * it is applied after mount and again after every render and change: a click clears it in the browser
     * even when the host's state does not change. */
    indeterminate?: boolean;
  };

/** The browser's own check box: it posts with the form and goes off with its fieldset. A `label` makes a whole row the target. */
export function NativeCheckbox({ className, type = "checkbox", indeterminate, label, description, labelClassName, onChange, ref, ...props }: NativeCheckboxProps) {
  const own = useRef<HTMLInputElement | null>(null);
  const wanted = useRef(indeterminate);
  useEffect(() => {
    wanted.current = indeterminate;
    if (own.current && indeterminate !== undefined) own.current.indeterminate = indeterminate;
  });
  return (
    <Choice
      control={useFieldControl(props, { named: label != null })}
      description={description}
      label={label}
      labelClassName={classes("fui-native-choice", labelClassName)}
    >
      {(control) => (
        <input
          className={classes("fui-native-checkbox", className)}
          {...control}
          type={type}
          data-indeterminate={indeterminate ? "" : undefined}
          ref={(node) => {
            own.current = node;
            return assignRef(ref, node);
          }}
          onChange={(event) => {
            onChange?.(event);
            if (indeterminate === undefined) return;
            // The browser cleared the mixed state on the click; the host's state decides after it has rendered.
            queueMicrotask(() => {
              if (own.current) own.current.indeterminate = !!wanted.current;
            });
          }}
        />
      )}
    </Choice>
  );
}
