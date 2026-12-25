"use client";

import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { useLabels } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import { useArrivals } from "./work-time";

export type SuggestionItem = {
  id: string;
  /** What the chip says. */
  label: string;
  /** What the host sends when it is chosen; the label when there is none. */
  value?: string;
  /** The language of the label, when it is not the page's. */
  lang?: string;
};

export type SuggestionChipsLabels = {
  /** The group's name. */
  label?: string;
  /** What a screen reader hears when the chips change under an answer. Nothing by default. */
  added?: (count: number) => string;
};

const LABELS: SuggestionChipsLabels & { label: string } = { label: "Follow-ups" };

export type SuggestionChipsProps = Omit<ComponentProps<"div">, "children" | "onSelect"> & {
  items: readonly SuggestionItem[];
  /** Called with the chosen item. */
  onSelect: (item: SuggestionItem) => void;
  disabled?: boolean;
  /** The group's name. */
  label?: string;
  /** The words of this one, over the provider's (scope `suggestionChips`). `label` wins over both. */
  labels?: SuggestionChipsLabels;
  /** Drawn before each chip's words. */
  icon?: (item: SuggestionItem) => ReactNode;
};

/** The follow-ups offered under an answer: a wrapping row of keys, each in the tab order. One that arrives later rises into place. */
export function SuggestionChips({ items, onSelect, disabled = false, label, labels: own, icon, className, ...props }: SuggestionChipsProps) {
  const labels = useLabels("suggestionChips", LABELS, own);
  const arrivals = useArrivals(items.map((item) => item.id));
  if (!items.length) return null;
  return (
    <div aria-label={label ?? labels.label} role="group" {...props} className={classes("fui-suggestion-chips", className)} data-slot="suggestion-chips">
      {items.map((item) => {
        const arrival = arrivals.get(item.id);
        return (
          <button
            className={classes("fui-suggestion-chip", arrival !== undefined && "fui-rise")}
            data-slot="suggestion-chip"
            dir="auto"
            disabled={disabled}
            key={item.id}
            lang={item.lang}
            onClick={() => onSelect(item)}
            style={arrival === undefined ? undefined : ({ "--fui-stagger": arrival } as CSSProperties)}
            type="button"
          >
            {icon?.(item)}
            <span>{item.label}</span>
          </button>
        );
      })}
      {labels.added ? (
        <span className="fui-sr-only" role="status">
          {labels.added(items.length)}
        </span>
      ) : null}
    </div>
  );
}
