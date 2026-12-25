"use client";

import type { ComponentProps } from "react";
import { Choice, type ChoiceWords } from "./choice";
import { useFieldControl } from "./field-context";
import { classes } from "./shared";

export type NativeRadioProps = Omit<ComponentProps<"input">, "type"> & ChoiceWords;

/** The browser's own radio: it posts with the form, keeps the arrow keys of its `name` group and goes off with its fieldset. Use `NativeRadioGroup`. */
export function NativeRadio({ className, label, description, labelClassName, ...props }: NativeRadioProps) {
  return (
    <Choice
      // Never the field's one control: a radio alone names an option, not the field.
      control={useFieldControl(props, { named: true })}
      description={description}
      label={label}
      labelClassName={classes("fui-native-choice", labelClassName)}
    >
      {(control) => <input className={classes("fui-native-radio", className)} {...control} type="radio" />}
    </Choice>
  );
}
