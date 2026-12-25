"use client";
// The parts of a field: `Field` draws them from its props, and a place that composes one writes them out.

import { useContext, useEffect, useMemo, type ComponentProps, type ReactNode } from "react";
import { FieldContext, type FieldPart } from "./field-context";
import { useLabels } from "./labels";
import { classes } from "./shared";

export type FieldLabels = {
  /** Read after the asterisk of a required field, and only by a screen reader. */
  required: string;
  /** The word after the label of a field that may be left empty. */
  optional: string;
};

export const FIELD_LABELS: FieldLabels = {
  required: "required",
  optional: "optional",
};

/** The id of a part, and its place in the field for as long as it is rendered, so the control is named and described by what is there. */
function usePart(part: FieldPart, own: string | undefined) {
  const field = useContext(FieldContext);
  const claim = field?.claim;
  useEffect(() => (claim && !own ? claim(part) : undefined), [claim, part, own]);
  return own ?? field?.[`${part}Id`];
}

export type FieldLabelProps = ComponentProps<"label"> & {
  required?: boolean;
  /** The word "optional", after the label. `required` wins when both are given. */
  optional?: boolean;
  labels?: Partial<FieldLabels>;
};

/** The name of a field, pointing at the control's `id`; a required one carries an asterisk and the word for a reader. */
export function FieldLabel({ className, id, required, optional, labels: ownLabels, children, ...props }: FieldLabelProps) {
  const field = useContext(FieldContext);
  const own = useMemo(() => (field ? { ...field.labels, ...ownLabels } : ownLabels), [field, ownLabels]);
  const labels = useLabels("field", FIELD_LABELS, own);
  return (
    <label className={classes("fui-label", className)} id={usePart("label", id)} htmlFor={field?.id} {...props}>
      {children}
      {(required ?? field?.required) ? <FieldRequired label={labels.required} /> : optional ? <FieldOptional label={labels.optional} /> : null}
    </label>
  );
}

/** The mark of a required field on its own, when the label is drawn elsewhere. */
export function FieldRequiredMark({ label }: { label?: string }) {
  const labels = useLabels("field", FIELD_LABELS);
  return <FieldRequired label={label ?? labels.required} />;
}

/** The word of an optional field on its own, when the label is drawn elsewhere. */
export function FieldOptionalMark({ label }: { label?: string }) {
  const labels = useLabels("field", FIELD_LABELS);
  return <FieldOptional label={label ?? labels.optional} />;
}

function FieldRequired({ label }: { label: string }) {
  return (
    <>
      <span aria-hidden="true" className="fui-field-required">
        *
      </span>
      <span className="fui-sr-only">{label}</span>
    </>
  );
}

function FieldOptional({ label }: { label: string }) {
  return <span className="fui-field-optional">{` ${label}`}</span>;
}

/** Holds the control and what belongs with it, so a field can put a description between two pieces. */
export function FieldContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={classes("fui-field-content", className)} {...props} />;
}

/** A title over a group of fields, or a field whose name is not a form label. */
export function FieldTitle({ className, ...props }: ComponentProps<"div">) {
  return <div className={classes("fui-label", "fui-field-title", className)} {...props} />;
}

export function FieldDescription({ className, id, ...props }: ComponentProps<"p">) {
  return <p className={classes("fui-description", className)} id={usePart("description", id)} {...props} />;
}

/** What went wrong, said when it appears: an error is a live region of its own. */
export function FieldError({ className, id, ...props }: ComponentProps<"p">) {
  return <p className={classes("fui-field-error", className)} id={usePart("error", id)} role="alert" {...props} />;
}

/** A rule between two groups of fields, optionally with a word in the middle of it. */
export function FieldSeparator({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div className={classes("fui-field-separator", className)} data-slot="field-separator" role="none" {...props}>
      {children != null ? <span className="fui-field-separator-word">{children as ReactNode}</span> : null}
    </div>
  );
}
