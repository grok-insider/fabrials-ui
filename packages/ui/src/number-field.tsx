"use client";

import { useId, type ReactNode } from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { Minus, Plus } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { classes, type StyledProps } from "./shared";

export type NumberFieldProps = StyledProps<BaseNumberField.Root.Props> & {
  decrementLabel?: string;
  incrementLabel?: string;
  /** A unit after the value ("ms", "credits"). It is read with the field; prefer `format` when Intl has the unit. */
  unit?: ReactNode;
  placeholder?: string;
  size?: SizeWord;
  inputClassName?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
};

/**
 * A number with steppers. The keyboard is Base UI's: arrows step, Shift steps by `largeStep`, Alt by `smallStep`,
 * Page Up/Down step large, Home/End go to `min`/`max`; held buttons repeat. The value is tabular mono, so digits do
 * not jump while it changes.
 */
export function NumberField({
  className,
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  unit,
  placeholder,
  size = "default",
  inputClassName,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}: NumberFieldProps) {
  const generated = useId();
  const base = id ?? generated;
  const ids = [describedBy, unit ? `${base}-unit` : undefined].filter(Boolean).join(" ");
  return (
    <BaseNumberField.Root {...props} id={base} className={classes("fui-number-field", className)} data-size={canonicalSize(size, "default") ?? "default"}>
      <BaseNumberField.Group className="fui-number-field-group" data-invalid={invalid === true || invalid === "true" ? "" : undefined}>
        <BaseNumberField.Input
          className={classes("fui-number-field-input", inputClassName)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={ids || undefined}
          aria-invalid={invalid}
        />
        {unit ? (
          <span className="fui-number-field-unit" id={`${base}-unit`}>
            {unit}
          </span>
        ) : null}
        <BaseNumberField.Decrement className="fui-number-field-step" aria-label={decrementLabel}>
          <Minus aria-hidden="true" />
        </BaseNumberField.Decrement>
        <BaseNumberField.Increment className="fui-number-field-step" aria-label={incrementLabel}>
          <Plus aria-hidden="true" />
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
