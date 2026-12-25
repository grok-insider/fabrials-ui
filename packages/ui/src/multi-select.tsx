"use client";

import { X } from "lucide-react";
import { Button } from "./button";
import type { SizeWord } from "./canonical-size";
import { useLabels, useLocale } from "./labels";
import { formatCount } from "./format";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select";
import { classes } from "./shared";

export type MultiSelectOption = { value: string; label: string };

export type MultiSelectLabels = {
  /** The closed field with nothing chosen. */
  placeholder: string;
  /** What follows the first name for assistive technology: "and 2 more". The eye reads "+2". */
  more: (count: number, locale: Intl.LocalesArgument) => string;
  /** The clear key under the list, given the field's label. The English default lowercases the label ("Clear status"). */
  clear: (label: string) => string;
};

const MULTI_SELECT_LABELS: MultiSelectLabels = {
  placeholder: "Any",
  more: (count, locale) => `and ${formatCount(count, locale)} more`,
  clear: (label) => `Clear ${label.toLocaleLowerCase("en")}`,
};

/**
 * A filter that takes several values: a `Select multiple` with its name over it, a summary of what is chosen (the
 * placeholder, one name, or the first and how many more) and a key under the list that clears it. A chosen value that is no
 * longer among the options still shows, and with no options it is off.
 */
export function MultiSelect({
  id,
  label,
  options,
  value,
  onValueChange,
  placeholder,
  size,
  disabled,
  labels: ownLabels,
  locale: ownLocale,
  className,
}: {
  id: string;
  label: string;
  options: readonly MultiSelectOption[];
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  placeholder?: string;
  /** `sm` is 32 px, `default` 40, `lg` 44. */
  size?: SizeWord;
  disabled?: boolean;
  /** The words of the summary and the clear key. A `LabelsProvider` sets them for every field (scope `multiSelect`). */
  labels?: Partial<MultiSelectLabels>;
  /** The locale of the count beside the first name. */
  locale?: Intl.LocalesArgument;
  className?: string;
}) {
  const labels = useLabels("multiSelect", MULTI_SELECT_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const labelId = `${id}-label`;
  const chosen = options.filter((option) => value.includes(option.value));
  const unknown = value.filter((item) => !options.some((option) => option.value === item));
  const names = [...chosen.map((option) => option.label), ...unknown];
  const more = names.length - 1;

  return (
    <div className={classes("fui-multi-select", className)}>
      <span className="fui-multi-select-label" id={labelId}>
        {label}
      </span>
      <Select multiple value={value} onValueChange={onValueChange} disabled={disabled || options.length === 0 || undefined}>
        <SelectTrigger aria-labelledby={labelId} className="fui-multi-select-trigger" id={id} size={size}>
          <span className="fui-multi-select-summary">
            <span className="fui-multi-select-first">{names[0] ?? placeholder ?? labels.placeholder}</span>
            {more > 0 ? (
              <>
                <span aria-hidden="true" className="fui-multi-select-more">
                  +{formatCount(more, locale)}
                </span>
                <span className="fui-sr-only">{` ${labels.more(more, locale)}`}</span>
              </>
            ) : null}
          </span>
        </SelectTrigger>
        <SelectContent
          aria-labelledby={labelId}
          footer={
            value.length > 0 ? (
              <Button onClick={() => onValueChange([])} size="sm" variant="ghost">
                <X aria-hidden />
                {labels.clear(label)}
              </Button>
            ) : null
          }
        >
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
