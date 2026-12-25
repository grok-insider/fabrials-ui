"use client";

import { useCallback, useId, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { FieldContext, type FieldContextValue, type FieldPart } from "./field-context";
import { FIELD_LABELS, FieldDescription, FieldError, FieldLabel, type FieldLabels } from "./field-parts";
import { useLabels } from "./labels";
import { classes } from "./shared";

/** What a function child puts on its control. */
export type FieldRenderProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  required?: true;
  disabled?: true;
};

export type FieldProps = Omit<ComponentProps<"div">, "children" | "id"> & {
  /** The name of the field. In the composable form, `FieldLabel` carries it instead. */
  label?: ReactNode;
  description?: ReactNode;
  /** What went wrong and how to put it right. The control becomes invalid, and a screen reader says it as it appears. */
  error?: ReactNode;
  /** The control's id; one is generated when it is not given. */
  id?: string;
  /** The control has to be filled in: an asterisk after the label, the word itself for a screen reader, and `required` on the control. */
  required?: boolean;
  /** The word "optional" after the label, in muted ink. `required` wins when both are given. */
  optional?: boolean;
  /** Turns the control off; the words around it stay readable. */
  disabled?: boolean;
  /** The words of the two marks. A `LabelsProvider` sets them (scope `field`). */
  labels?: Partial<FieldLabels>;
  /** The control. One of the library's needs nothing else; a function receives the props to put on a control of your own. */
  children?: ((props: FieldRenderProps) => ReactNode) | ReactNode;
};

/**
 * One field: its name, the control, a description under it and what went wrong. The control inside takes its `id`, its
 * description, `aria-invalid`, `required` and `disabled` from here, and its own props win. The parts can also be written out
 * (`FieldLabel`, `FieldContent`, `FieldDescription`, `FieldError`), and `useField()` gives a control of your own the same.
 */
export function Field({
  label,
  description,
  error,
  id: ownId,
  required = false,
  optional,
  disabled = false,
  labels: ownLabels,
  children,
  className,
  ...props
}: FieldProps) {
  const labels = useLabels("field", FIELD_LABELS, ownLabels);
  const generated = useId();
  const id = ownId ?? generated;
  const [labelId, descriptionId, errorId] = [`${id}-label`, `${id}-description`, `${id}-error`];
  // The parts a host wrote out, which say they are there once they are mounted. The field's own are known before.
  const [claimed, setClaimed] = useState<readonly FieldPart[]>([]);
  const claim = useCallback((part: FieldPart) => {
    setClaimed((parts) => [...parts, part]);
    return () => setClaimed((parts) => parts.filter((_, index) => index !== parts.indexOf(part)));
  }, []);
  const named = !!label || claimed.includes("label");
  const described = !!description || claimed.includes("description");
  const invalid = !!error || claimed.includes("error");
  const handed = typeof children === "function";
  const field = useMemo<FieldContextValue>(
    () => ({
      id,
      labelId,
      descriptionId,
      errorId,
      labelledBy: named ? labelId : undefined,
      describedBy: [described && descriptionId, invalid && errorId].filter(Boolean).join(" ") || undefined,
      invalid,
      required,
      disabled,
      labels,
      claim,
      handed,
    }),
    [id, labelId, descriptionId, errorId, named, described, invalid, required, disabled, labels, claim, handed],
  );
  return (
    <FieldContext value={field}>
      <div className={classes("fui-field", className)} data-slot="field" {...props}>
        {label ? (
          <FieldLabel id={labelId} optional={optional}>
            {label}
          </FieldLabel>
        ) : null}
        {typeof children === "function"
          ? children({
              id,
              "aria-describedby": field.describedBy,
              "aria-invalid": invalid || undefined,
              required: required || undefined,
              disabled: disabled || undefined,
            })
          : children}
        {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
        {error ? <FieldError id={errorId}>{error}</FieldError> : null}
      </div>
    </FieldContext>
  );
}
