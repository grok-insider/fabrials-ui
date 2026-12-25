"use client";

import { useId, type ReactNode } from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { Minus, Plus } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { useFieldControl } from "./field-context";
import { useLabels, useProvidedLocale } from "./labels";
import { classes, idList, isInvalid, type StyledProps } from "./shared";

const LABELS = { decrement: "Decrease", increment: "Increase" };

export type NumberFieldProps = StyledProps<BaseNumberField.Root.Props> & {
  decrementLabel?: string;
  incrementLabel?: string;
  /** A unit after the value ("ms", "credits"). It is read with the field; prefer `format` when Intl has the unit. */
  unit?: ReactNode;
  placeholder?: string;
  /** `sm` is 32 px, `default` 40, `lg` 44. */
  size?: SizeWord;
  inputClassName?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
};

/**
 * A number with steppers. The keyboard is Base UI's: arrows step, Shift steps by `largeStep`, Alt by `smallStep`,
 * Page Up/Down step large, Home/End go to `min`/`max`; held buttons repeat. The figures are tabular, so digits do not
 * jump while the value changes.
 */
export function NumberField({
  className,
  decrementLabel,
  incrementLabel,
  unit,
  placeholder,
  size,
  inputClassName,
  locale: ownLocale,
  ...props
}: NumberFieldProps) {
  const labels = useLabels("numberField", LABELS, { decrement: decrementLabel, increment: incrementLabel });
  // With nobody to say which, the reader's own: a comma they type is a decimal to some and a group to others.
  const locale = useProvidedLocale(ownLocale);
  const {
    id,
    "aria-label": ariaLabel,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    ...control
  } = useFieldControl(props);
  const generated = useId();
  const base = id ?? generated;
  return (
    <BaseNumberField.Root
      {...control}
      id={base}
      locale={locale}
      className={classes("fui-number-field", className)}
      data-size={canonicalSize(size, "default")}
    >
      <BaseNumberField.Group aria-disabled={control.disabled || undefined} className="fui-number-field-group" data-invalid={isInvalid(invalid) ? "" : undefined}>
        <BaseNumberField.Input
          className={classes("fui-number-field-input", inputClassName)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={idList(describedBy, !!unit && `${base}-unit`)}
          aria-invalid={invalid}
        />
        {unit ? (
          <span className="fui-number-field-unit" id={`${base}-unit`}>
            {unit}
          </span>
        ) : null}
        <BaseNumberField.Decrement className="fui-number-field-step" aria-label={labels.decrement}>
          <Minus aria-hidden="true" />
        </BaseNumberField.Decrement>
        <BaseNumberField.Increment className="fui-number-field-step" aria-label={labels.increment}>
          <Plus aria-hidden="true" />
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
