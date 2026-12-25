"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";
import { Choice, type ChoiceWords } from "./choice";
import { useFieldControl } from "./field-context";
import { classes, type StyledProps } from "./shared";

export type CheckboxProps = StyledProps<BaseCheckbox.Root.Props> & ChoiceWords;

/** A check box. With a `label` the words and the box are one target; `NativeCheckbox` is the browser's own, for a form that posts. */
export function Checkbox({ className, indeterminate, label, description, labelClassName, ...props }: CheckboxProps) {
  const Mark = indeterminate ? Minus : Check;
  return (
    <Choice control={useFieldControl(props, { named: label != null, byId: true })} description={description} label={label} labelClassName={labelClassName}>
      {(control) => (
        <BaseCheckbox.Root className={classes("fui-checkbox", className)} indeterminate={indeterminate} {...control}>
          <BaseCheckbox.Indicator className="fui-control-indicator">
            <Mark aria-hidden size={12} strokeWidth={3} />
          </BaseCheckbox.Indicator>
        </BaseCheckbox.Root>
      )}
    </Choice>
  );
}
