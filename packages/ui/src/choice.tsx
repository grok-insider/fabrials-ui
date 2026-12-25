"use client";
// A mark and its words: what Checkbox, Radio and Switch, the browser's or ours, do with a `label`.

import { useId, type ReactNode } from "react";
import { classes, idList } from "./shared";

export type ChoiceWords = {
  /** The words beside the mark: its name, and part of its target. */
  label?: ReactNode;
  /** A line under the label, read after the name. */
  description?: ReactNode;
  /** On the label around the mark and its words; `className` goes to the mark. */
  labelClassName?: string;
};

type Named = { "aria-labelledby"?: string; "aria-describedby"?: string };

/** One `<label>` around both, so the words answer too. Without a `label` it is the mark alone. */
export function Choice<Control extends Named>({
  label,
  description,
  labelClassName,
  start = false,
  control,
  children: mark,
}: ChoiceWords & { /** The words go before the mark. */ start?: boolean; control: Control; children: (control: Control) => ReactNode }) {
  const id = useId();
  if (label == null) return mark(control);
  const descriptionId = description ? `${id}-description` : undefined;
  const words = (
    <span className="fui-choice-words">
      <span id={`${id}-label`}>{label}</span>
      {description ? (
        <span className="fui-description" id={descriptionId}>
          {description}
        </span>
      ) : null}
    </span>
  );
  return (
    <label className={classes("fui-choice", labelClassName)} data-words={start ? "start" : undefined}>
      {start ? words : null}
      {/* Named by id: everything inside a <label> is its name, and the description is not. */}
      {mark({ ...control, "aria-labelledby": `${id}-label`, "aria-describedby": idList(control["aria-describedby"], descriptionId) })}
      {start ? null : words}
    </label>
  );
}
