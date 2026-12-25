"use client";
// What a field says to the control inside it. Every control reads this module, so it brings nothing with it.

import { createContext, createElement, useContext, type AriaAttributes, type ReactNode } from "react";
import type { FieldLabels } from "./field-parts";

export type FieldPart = "label" | "description" | "error";

export type FieldContextValue = {
  /** The control's id, which the field's label points at. */
  id: string;
  labelId: string;
  descriptionId: string;
  errorId: string;
  /** The id of the label, while there is one: the name of what a `<label for>` cannot name, such as a group. */
  labelledBy: string | undefined;
  /** The ids of the description and the error that are there: the control's `aria-describedby`. */
  describedBy: string | undefined;
  /** Whether the field says what went wrong: the control's `aria-invalid`. */
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  labels: FieldLabels;
  claim: (part: FieldPart) => () => void;
  /** The ids went to a function child, which puts them on the control it means. */
  handed: boolean;
};

export const FieldContext = createContext<FieldContextValue | null>(null);

/**
 * What the field around it says: the ids of its parts, `describedBy` for the parts that are there, and whether it is
 * `invalid`, `required` or `disabled`. For a control of your own; the library's controls read it by themselves.
 */
export function useField() {
  const field = useContext(FieldContext);
  if (!field) throw new Error("useField must be called inside a Field.");
  return field;
}

/**
 * What a `FieldSet` says to the controls in it: whether it is off, and whether the one outside it is. The browser turns off its
 * own controls; ours read it here, and what stands in the legend reads the outer one, as the browser has it.
 */
const NO_FIELD_SET = { off: false, outside: false };
export const FieldSetContext = createContext(NO_FIELD_SET);

/** What opens over the page is not in the field it was opened from: its controls have no label there, and are not off with it. */
export function OutOfField({ children }: { children?: ReactNode }) {
  return createElement(FieldContext, { value: null }, createElement(FieldSetContext, { value: NO_FIELD_SET }, children));
}

type ControlProps = {
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  required?: boolean;
  disabled?: boolean;
};

type Taken = "id" | "aria-describedby" | "aria-invalid" | "required" | "disabled";

const ALL: readonly Taken[] = ["id", "aria-describedby", "aria-invalid", "required", "disabled"];

/** For what holds the value (the root of a select) and for the element a person operates (its trigger), when they are two. */
export const HOLDS_VALUE: readonly Taken[] = ["required", "disabled"];
export const IS_OPERATED: readonly Taken[] = ["id", "aria-describedby", "aria-invalid"];

/** Whether what is around it is off, the field or the fieldset: for a piece that takes nothing else from them. */
export function useAroundOff() {
  const field = useContext(FieldContext);
  return useContext(FieldSetContext).off || (field?.disabled ?? false);
}

/**
 * A control's props, with what they leave out filled in by the field around it. What the control was given wins, except inside
 * a fieldset that is off, which turns everything off. One with a name of its own (an `aria-label`, or the words beside it:
 * `named`) does not take the id, so the field's label names the other one; the rest goes for every control in the field. `byId`
 * is for a control that a `<label for>` does not name on its own, or not before it hydrates. `takes` is for one that has no use
 * for the rest: a slider is never empty, and never wrong.
 */
export function useFieldControl<Props extends ControlProps>(
  props: Props,
  { named = false, byId = false, takes = ALL }: { named?: boolean; byId?: boolean; takes?: readonly Taken[] } = {},
): Props {
  const field = useContext(FieldContext);
  const { off } = useContext(FieldSetContext);
  if (off && takes.includes("disabled")) props = { ...props, disabled: true };
  if (!field) return props;
  const own = named || props["aria-label"] != null || props["aria-labelledby"] != null;
  // A function child has put the ids where it means them. That the field is required or off still goes for what is inside.
  const said: Record<Taken, unknown> = {
    id: own || field.handed ? undefined : field.id,
    "aria-describedby": field.handed ? undefined : field.describedBy,
    "aria-invalid": (!field.handed && field.invalid) || undefined,
    required: field.required || undefined,
    disabled: field.disabled || undefined,
  };
  const filled: Record<string, unknown> = { ...props };
  for (const name of takes) filled[name] ??= said[name];
  if (byId && !own && filled.id === field.id) filled["aria-labelledby"] = field.labelledBy;
  return filled as Props;
}
