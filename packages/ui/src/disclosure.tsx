"use client";
import type { ComponentProps, ReactNode } from "react";
import { canonicalSize } from "./canonical-size";
import { classes, instantOnKey } from "./shared";

export function DisclosureChevron() {
  return (
    <svg aria-hidden="true" className="fui-disclosure-chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3,4.5 6,7.5 9,4.5" />
    </svg>
  );
}

/**
 * A native `details` element. It opens and closes with Enter and Space on its summary without any script, is
 * server-rendered exactly as it hydrates, keeps its panel mounted (form values, a search and the browser's
 * find-in-page all see closed content) and takes `open`, `onToggle` and `name` (an exclusive group) as usual.
 *
 * When a field inside a closed disclosure fails validation the disclosure opens itself, so the browser can
 * focus the field and show its message instead of failing silently; turn it off with `revealInvalid={false}`.
 */
export function Disclosure({
  className,
  revealInvalid = true,
  onInvalidCapture,
  onClickCapture,
  ...props
}: ComponentProps<"details"> & { revealInvalid?: boolean }) {
  return (
    <details
      data-slot="disclosure"
      className={classes("fui-disclosure", className)}
      onClickCapture={instantOnKey(onClickCapture)}
      onInvalidCapture={(event) => {
        onInvalidCapture?.(event);
        const details = event.currentTarget;
        if (!revealInvalid || details.open) return;
        // The browser points at the field right after this event, so the field has to be there already.
        details.toggleAttribute("data-instant", true);
        details.open = true;
        // Safari does not lay out what has just opened before it asks whether the field can take the focus: reading a size does.
        void details.offsetHeight;
      }}
      {...props}
    />
  );
}

/**
 * The always-visible line of a `Disclosure`: a row with its chevron at the end, a target of at least 44 px. `size="sm"` is a
 * quiet line as wide as its words, and its target grows past it without taking room. `count` sits after the label inside the
 * summary, so it is part of the control's name and a screen reader reads "Conversation 12".
 */
export function DisclosureSummary({
  className,
  children,
  count,
  size = "md",
  ...props
}: ComponentProps<"summary"> & {
  count?: ReactNode;
  /** `md` is the middle size; `default` names it too. */
  size?: "sm" | "md" | "default" | "lg";
}) {
  return (
    <summary
      data-slot="disclosure-summary"
      data-size={canonicalSize(size, "md")}
      data-hit={size === "sm" ? "44" : undefined}
      className={classes("fui-disclosure-summary", className)}
      {...props}
    >
      <span className="fui-disclosure-label">{children}</span>
      {count != null && count !== false ? <span className="fui-disclosure-count">{count}</span> : null}
      <DisclosureChevron />
    </summary>
  );
}

/** The content of a `Disclosure`, with the house spacing under the summary. */
export function DisclosurePanel({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="disclosure-panel" className={classes("fui-disclosure-panel", className)} {...props} />;
}
