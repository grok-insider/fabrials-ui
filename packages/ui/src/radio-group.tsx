"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Choice, type ChoiceWords } from "./choice";
import { FieldContext, useFieldControl } from "./field-context";
import { classes, type StyledProps } from "./shared";

/** One of several, all in view. The arrow keys move and choose. Its name comes from the `Field` around it, or from `aria-label`. */
export function RadioGroup({ className, ...props }: StyledProps<BaseRadioGroup.Props>) {
  return (
    // The group is the field's control: what is written among its choices belongs to them.
    <FieldContext value={null}>
      <BaseRadioGroup data-slot="radio-group" className={classes("fui-radio-group", className)} {...useFieldControl(props, { byId: true })} />
    </FieldContext>
  );
}

export type RadioProps = StyledProps<BaseRadio.Root.Props> & ChoiceWords;

/** One choice of a `RadioGroup`. With a `label` the words and the mark are one target. */
export function Radio({ className, label, description, labelClassName, ...props }: RadioProps) {
  return (
    <Choice control={props} description={description} label={label} labelClassName={labelClassName}>
      {(control) => (
        <BaseRadio.Root data-slot="radio" className={classes("fui-radio", className)} {...control}>
          <BaseRadio.Indicator className="fui-radio-indicator" />
        </BaseRadio.Root>
      )}
    </Choice>
  );
}

/** shadcn's name for `Radio`. */
export const RadioGroupItem = Radio;
