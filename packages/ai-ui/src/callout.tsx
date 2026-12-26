"use client";

import { useId, type ComponentProps, type ComponentType, type ReactNode } from "react";
import { useLabels } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import {
  AlertIcon,
  BookOpenIcon,
  CircleHelpIcon,
  InfoIcon,
  KeyRoundIcon,
  LightbulbIcon,
  OctagonAlertIcon,
  PencilRulerIcon,
  TriangleAlertIcon,
} from "./chat-icons";
import { calloutKind, type CalloutKind } from "./markdown";

const ICONS: Record<CalloutKind, ComponentType> = {
  note: InfoIcon,
  tip: LightbulbIcon,
  important: AlertIcon,
  warning: TriangleAlertIcon,
  caution: OctagonAlertIcon,
  example: PencilRulerIcon,
  definition: BookOpenIcon,
  summary: KeyRoundIcon,
  question: CircleHelpIcon,
};

/** The title a kind carries when the document gives none. */
export type MarkdownCalloutLabels = Record<CalloutKind, string>;

const LABELS: MarkdownCalloutLabels = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
  example: "Example",
  definition: "Definition",
  summary: "Summary",
  question: "Question",
};

export type MarkdownCalloutProps = Omit<ComponentProps<"aside">, "title"> & {
  /** What the quote announces, from GitHub's five kinds and the four a lesson adds. An alias ("info", "key-idea") is accepted. */
  kind: CalloutKind;
  /** In place of the kind's own title. Its words name the callout for a screen reader too. */
  title?: ReactNode;
  /** A mark of your own; `false` for none. */
  icon?: ReactNode | false;
  /** The words of every title, over the provider's and under `title`. */
  labels?: Partial<MarkdownCalloutLabels>;
};

/**
 * A note, a tip or a warning in an answer: a neutral plate with the mark of its kind, read as a note (`role="note"`) named by its
 * title. The words inside keep the markdown's own typography. A host that renders markdown itself writes the same markup: `.fui-callout`
 * with its `data-kind`, and in it `.fui-callout-title` (with `.fui-callout-icon`) and `.fui-callout-body`.
 */
export function MarkdownCallout({ kind, title, icon: own, labels, className, children, role = "note", ...props }: MarkdownCalloutProps) {
  const resolved = calloutKind(kind) ?? "note";
  const text = useLabels("markdownCallout", LABELS, labels);
  const id = useId();
  const Icon = ICONS[resolved];
  return (
    <aside
      {...props}
      aria-labelledby={props["aria-labelledby"] ?? id}
      className={classes("fui-callout", className)}
      data-kind={resolved}
      role={role}
    >
      {/* The answer's own title reads its own way; the word of a kind is the page's, and reads as the page does. */}
      <p className="fui-callout-title" dir={title ? "auto" : undefined} id={id}>
        {own === false ? null : (
          <span aria-hidden="true" className="fui-callout-icon">
            {own ?? <Icon />}
          </span>
        )}
        <span>{title ?? text[resolved]}</span>
      </p>
      {children == null ? null : <div className="fui-callout-body">{children}</div>}
    </aside>
  );
}
