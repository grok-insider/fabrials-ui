"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { Choice, type ChoiceWords } from "./choice";
import { useFieldControl } from "./field-context";
import { classes, type StyledProps } from "./shared";

export type SwitchProps = StyledProps<BaseSwitch.Root.Props> &
  ChoiceWords & {
    /** Where the words go: after the switch (`end`), or before it with the switch at the end of the row (`start`), as in a list of settings. */
    labelPosition?: "start" | "end";
  };

/** Turns one thing on or off, at once. With a `label` the words and the switch are one target. */
export function Switch({ className, label, description, labelClassName, labelPosition = "end", ...props }: SwitchProps) {
  return (
    <Choice
      control={useFieldControl(props, { named: label != null, byId: true })}
      description={description}
      label={label}
      labelClassName={labelClassName}
      start={labelPosition === "start"}
    >
      {(control) => (
        <BaseSwitch.Root className={classes("fui-switch", className)} {...control}>
          <BaseSwitch.Thumb className="fui-switch-thumb" />
        </BaseSwitch.Root>
      )}
    </Choice>
  );
}
