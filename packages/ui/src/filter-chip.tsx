"use client";

import { useEffect, useRef, type ComponentProps, type MouseEvent, type ReactNode, type Ref } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { X } from "lucide-react";
import { useLabels } from "./labels";
import { classes } from "./shared";

export type FilterChipLabels = {
  /** The name of the clear key, given the filter's label and value. The English default lowercases the label. */
  clear: (label: string, value: string) => string;
};

const FILTER_CHIP_LABELS: FilterChipLabels = {
  clear: (label, value) => `Clear ${label.toLowerCase()} filter (${value})`,
};

type FilterChipBase = {
  label: string;
  value: string;
  /** The accessible name of the clear key. `Clear <label> filter (<value>)` by default. */
  clearLabel?: string;
  /** The clear key's name as a function of the label and value. A `LabelsProvider` sets it for every chip (scope `filterChip`). */
  labels?: Partial<FilterChipLabels>;
  /** On the chip; the other props go to its clear key. */
  className?: string;
};

export type FilterChipLinkProps = FilterChipBase &
  Omit<useRender.ComponentProps<"a">, "children" | "className"> & {
    href?: string;
    onRemove?: undefined;
  };

export type FilterChipButtonProps = FilterChipBase &
  Omit<ComponentProps<"button">, "children" | "className" | "onClick" | "type" | "value"> & {
    onRemove: () => void;
    href?: undefined;
    render?: undefined;
  };

export type FilterChipProps = FilterChipLinkProps | FilterChipButtonProps;

function Chip({ label, value, className, leaving, chipRef, children }: {
  label: string;
  value: string;
  className?: string;
  leaving?: boolean;
  chipRef?: Ref<HTMLSpanElement>;
  children: ReactNode;
}) {
  return (
    <span className={classes("fui-filter-chip", className)} data-leaving={leaving || undefined} ref={chipRef}>
      <span className="fui-filter-chip-text" title={`${label}: ${value}`}>
        <span className="fui-filter-chip-label">{label}:</span>
        <span className="fui-filter-chip-value">{value}</span>
      </span>
      {children}
    </span>
  );
}

function FilterChipLink({ label, value, clearLabel, labels: ownLabels, className, render, ...props }: FilterChipLinkProps) {
  const labels = useLabels("filterChip", FILTER_CHIP_LABELS, ownLabels);
  const key = useRender({
    defaultTagName: "a",
    render,
    props: mergeProps<"a">(
      {
        className: "fui-filter-chip-remove",
        "aria-label": clearLabel ?? labels.clear(label, value),
        children: <X aria-hidden />,
      },
      props,
    ),
  });
  return (
    <Chip className={className} label={label} value={value}>
      {key}
    </Chip>
  );
}

/** The clear key of the next chip in the same row (or list), else the previous one: where focus goes when a chip leaves. */
function neighbour(chip: HTMLElement) {
  const parent = chip.parentElement;
  const scope = parent?.tagName === "LI" ? parent.parentElement : parent;
  if (!scope) return null;
  const keys = [...scope.querySelectorAll<HTMLElement>(".fui-filter-chip:not([data-leaving]) > .fui-filter-chip-remove")];
  const at = keys.findIndex((key) => chip.contains(key));
  if (at < 0) return null;
  return keys[at + 1] ?? keys[at - 1] ?? null;
}

/** How a chip leaves, from the motion tokens. Nothing where there are no animations or the reader wants none (the length is 0 then). */
function exitTiming(chip: HTMLElement) {
  if (typeof chip.animate !== "function" || typeof getComputedStyle !== "function") return undefined;
  const style = getComputedStyle(chip);
  const length = style.getPropertyValue("--fui-duration-fast").trim();
  const duration = Number.parseFloat(length) * (length.endsWith("ms") ? 1 : 1000);
  return duration > 0 ? { duration, easing: style.getPropertyValue("--fui-ease-out").trim() || "ease-out", fill: "forwards" as const } : undefined;
}

function FilterChipButton({ label, value, clearLabel, labels: ownLabels, className, onRemove, ...props }: FilterChipButtonProps) {
  const labels = useLabels("filterChip", FILTER_CHIP_LABELS, ownLabels);
  const chip = useRef<HTMLSpanElement | null>(null);
  const mounted = useRef(true);
  const restore = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The exit ends after a render or two: it calls the onRemove of the latest render, not of the one that was clicked.
  const latest = useRef(onRemove);
  useEffect(() => {
    latest.current = onRemove;
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(restore.current);
    };
  }, []);
  const remove = (event: MouseEvent) => {
    const node = chip.current;
    if (!node) return onRemove();
    if (node.dataset.leaving !== undefined) return;
    // Focus moves on to the next chip before this one goes, so a keyboard user keeps their place in the row.
    if (node.contains(document.activeElement)) neighbour(node)?.focus();
    // What a key takes away is gone at once (a click that no pointer made has no detail).
    const timing = event.detail === 0 ? undefined : exitTiming(node);
    if (!timing) return onRemove();
    node.dataset.leaving = "";
    const exit = node.animate([{ opacity: 1, scale: "1" }, { opacity: 0, scale: "0.9" }], timing);
    const finish = () => {
      if (!mounted.current) return;
      latest.current();
      // A host that keeps the filter (a navigation that was refused) gets its chip back.
      restore.current = setTimeout(() => {
        if (!mounted.current) return;
        exit.cancel();
        delete node.dataset.leaving;
      }, 1500);
    };
    exit.finished.then(finish, finish);
  };
  return (
    <Chip chipRef={chip} className={className} label={label} value={value}>
      <button
        type="button"
        className="fui-filter-chip-remove"
        aria-label={clearLabel ?? labels.clear(label, value)}
        {...props}
        onClick={remove}
      >
        <X aria-hidden />
      </button>
    </Chip>
  );
}

/**
 * An active filter: its name and value, and a key that clears it. The key is a link (`href`, or `render` for a router link)
 * or a button (`onRemove`). A chip removed with a pointer fades out first, and focus moves on to the next chip in its row.
 */
export function FilterChip(props: FilterChipProps) {
  if (props.onRemove) return <FilterChipButton {...props} />;
  return <FilterChipLink {...(props as FilterChipLinkProps)} />;
}
