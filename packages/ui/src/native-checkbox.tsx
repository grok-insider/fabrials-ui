"use client";

import { useEffect, useRef } from "react";
import { NativeChoice, type NativeChoiceProps } from "./native-controls";
import { assignRef } from "./shared";

export type NativeCheckboxProps = NativeChoiceProps & {
  type?: "checkbox";
  /** Mixed state (some of a group are ticked). It is a property of the element, never an attribute, so
   * it is applied after mount and again after every render and change: a click clears it in the browser
   * even when the host's state does not change. */
  indeterminate?: boolean;
};

export function NativeCheckbox({
  indeterminate,
  onChange,
  ref,
  ...props
}: NativeCheckboxProps) {
  const own = useRef<HTMLInputElement | null>(null);
  const wanted = useRef(indeterminate);
  useEffect(() => {
    wanted.current = indeterminate;
    if (own.current && indeterminate !== undefined) own.current.indeterminate = indeterminate;
  });
  return (
    <NativeChoice
      {...props}
      type="checkbox"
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
  );
}
