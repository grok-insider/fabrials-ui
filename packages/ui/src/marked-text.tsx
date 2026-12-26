"use client";

import { useMemo, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { numberFormat } from "./intl";
import { useLabels, useLocale } from "./labels";
import { classes, focusStart } from "./shared";
import { diffWords, segmentText, type DiffPart, type TextRange, type TextRangeSeverity } from "./text-ranges";

export type MarkLabels = Record<TextRangeSeverity, (number: string) => string>;

export type AnnotationLabels = {
  /** Spoken before the passage as it was written. */
  before: string;
  /** Spoken before what is suggested instead. */
  after: string;
};

const LABELS: MarkLabels & AnnotationLabels = {
  error: (number) => `Mistake ${number}`,
  warning: (number) => `Warning ${number}`,
  note: (number) => `Note ${number}`,
  before: "Written",
  after: "Suggested",
};

const useDigits = (locale?: Intl.LocalesArgument) => numberFormat(useLocale(locale), { useGrouping: false });

/**
 * A link to a place on this page that takes the focus there and leaves the address alone, which an app may route by. A press with
 * a modifier is the browser's: a new tab.
 */
const linkTo = (id: string) => ({
  href: `#${id}`,
  onClick(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const place = document.getElementById(id);
    if (place) focusStart(place);
  },
});

const markId = (noteId: string) => `${noteId}-mark`;

export type MarkedTextProps = Omit<ComponentProps<"p">, "children"> & {
  /** The text as it was written. Give it its own `lang` and `dir`: it keeps the language and direction of its writer. */
  text: string;
  /**
   * The passages to mark, as offsets into `text` (UTF-16 code units). A mark's number is its range's place in this list, so it
   * matches the note of the same place in `AnnotationList`. Ranges out of the text are clamped, a range is widened to whole characters,
   * and where two overlap the later one keeps what is left; a range with nothing left draws no mark.
   */
  ranges: readonly TextRange[];
  /** What a screen reader hears before each marked passage, by severity: "Mistake 1", "Warning 2", "Note 3". A `LabelsProvider` sets them (scope `markedText`). */
  labels?: Partial<MarkLabels>;
  /** The language and direction of those spoken words, when the text is in another (`lang="ar"` text on an English page). */
  labelLang?: string;
  labelDir?: "ltr" | "rtl";
  /** The digits of the numbers. Default: the locale of `LabelsProvider`, else `"en"`. */
  locale?: Intl.LocalesArgument;
};

/**
 * A text with passages marked in place. Each mark carries a small number that matches the note under the text (`AnnotationList`),
 * a spoken prefix before the passage, and a line whose style says how serious it is (solid, dashed, dotted), so it reads
 * without colour. A range with an `id` is a link to the note of that id, and is described by it.
 */
export function MarkedText({ className, text, ranges, labels, labelLang, labelDir, locale, ...props }: MarkedTextProps) {
  const words = useLabels("markedText", LABELS, labels);
  const digits = useDigits(locale);
  // By where the marks stand and not by the array: a host that writes the list in place hands over a new one each time.
  const places = ranges.map(({ start, end }) => `${start} ${end}`).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `places` is what it reads of `ranges`
  const segments = useMemo(() => segmentText(text, ranges), [text, places]);
  return (
    <p data-slot="marked-text" className={classes("fui-marked-text", className)} {...props}>
      {segments.map((segment) => {
        if (segment.index == null) return <span key={segment.start}>{segment.text}</span>;
        const { id, label, severity = "error" } = ranges[segment.index]!;
        const number = digits.format(segment.index + 1);
        const passage = (
          <>
            <span className="fui-sr-only" dir={labelDir} lang={labelLang}>
              {`${label ?? words[severity](number)}: `}
            </span>
            {segment.text}
            <sup aria-hidden="true" className="fui-mark-number">
              {number}
            </sup>
          </>
        );
        return id ? (
          <a aria-describedby={id} className="fui-mark" data-severity={severity} id={markId(id)} key={segment.start} role="doc-noteref" {...linkTo(id)}>
            <mark>{passage}</mark>
          </a>
        ) : (
          <mark className="fui-mark" data-severity={severity} key={segment.start}>
            {passage}
          </mark>
        );
      })}
    </p>
  );
}

export type Annotation = {
  /** The id its range has: the mark leads to this note, and its number leads back to the mark. */
  id?: string;
  /** The number its mark carries. Default: its place in `items`, from 1. */
  number?: number;
  severity?: TextRangeSeverity;
  /** A short name for the kind of problem ("Agreement"). */
  title?: ReactNode;
  /** The passage as it was written. */
  before?: ReactNode;
  /** What to write instead; with `before`, shown as "old, an arrow, new". */
  after?: ReactNode;
  /** The explanation. */
  children?: ReactNode;
};

export type AnnotationListProps = Omit<ComponentProps<"ol">, "children"> & {
  /** One note per mark, in the order of the ranges. */
  items: readonly Annotation[];
  /** The spoken name of each note, by severity, and the words before a quoted passage. A `LabelsProvider` sets them with those of the marks (scope `markedText`). */
  labels?: Partial<MarkLabels & AnnotationLabels>;
  /** The language and direction of the quoted passages (`before`, `after`): those of the marked text. */
  textLang?: string;
  textDir?: "ltr" | "rtl";
  /** The digits of the numbers. Default: the locale of `LabelsProvider`, else `"en"`. */
  locale?: Intl.LocalesArgument;
  /** More list items after the notes. */
  children?: ReactNode;
};

/**
 * The notes under a `MarkedText`, one per mark, each with the number its mark carries. A passage and its correction are quoted
 * in their own language and direction, with an arrow that follows the page's direction between them.
 */
export function AnnotationList({ className, items, labels, textLang, textDir, locale, children, ...props }: AnnotationListProps) {
  const words = useLabels("markedText", LABELS, labels);
  const digits = useDigits(locale);
  return (
    <ol data-slot="annotation-list" className={classes("fui-annotation-list", className)} {...props}>
      {items.map(({ id, number: own, severity = "error", title, before, after, children: note }, index) => {
        const number = digits.format(own ?? index + 1);
        const name = words[severity](number);
        return (
          <li className="fui-annotation" data-severity={severity} id={id} key={id ?? index}>
            {id ? (
              <a aria-label={name} className="fui-annotation-number" data-hit="44" role="doc-backlink" {...linkTo(markId(id))}>
                {number}
              </a>
            ) : (
              <span aria-hidden="true" className="fui-annotation-number">
                {number}
              </span>
            )}
            <div className="fui-annotation-body">
              {id ? null : <span className="fui-sr-only">{`${name}. `}</span>}
              {title != null ? <p className="fui-annotation-title">{title}</p> : null}
              {before != null || after != null ? (
                <p className="fui-annotation-change">
                  {before != null ? (
                    <>
                      <span className="fui-sr-only">{`${words.before}: `}</span>
                      <bdi className="fui-annotation-fragment" data-kind={after != null ? "before" : undefined} dir={textDir} lang={textLang}>
                        {before}
                      </bdi>
                    </>
                  ) : null}
                  {before != null && after != null ? <ArrowRight aria-hidden="true" className="fui-annotation-arrow" focusable="false" /> : null}
                  {after != null ? (
                    <>
                      <span className="fui-sr-only">{`${words.after}: `}</span>
                      <bdi className="fui-annotation-fragment" data-kind="after" dir={textDir} lang={textLang}>
                        {after}
                      </bdi>
                    </>
                  ) : null}
                </p>
              ) : null}
              {note != null ? <div className="fui-annotation-note">{note}</div> : null}
            </div>
          </li>
        );
      })}
      {children}
    </ol>
  );
}

export type TextDiffLabels = {
  /** Spoken before, and shown in the legend for, what the first text had and the second has not. */
  removed: string;
  /** The same for what the second text adds. */
  added: string;
};

const DIFF_LABELS: TextDiffLabels = { removed: "Removed", added: "Added" };

export type TextDiffProps = Omit<ComponentProps<"div">, "children" | "lang" | "dir"> & {
  /** The text as it was. With `after`, the difference is worked out word by word. */
  before?: string;
  /** The text as it should be. */
  after?: string;
  /** The difference, worked out elsewhere (a letter-level diff from a server): it wins over `before` and `after`. */
  parts?: readonly DiffPart[];
  /** A key under the text: how a removal and an addition look. */
  legend?: boolean;
  /** The words for a removal and an addition. A `LabelsProvider` sets them for every difference (scope `textDiff`). */
  labels?: Partial<TextDiffLabels>;
  /** The language and direction of the compared text; the legend stays in the page's. */
  lang?: string;
  dir?: "ltr" | "rtl";
  /** Where words end, for the word diff. Default: `lang`, else the locale of `LabelsProvider`. */
  locale?: Intl.LocalesArgument;
};

/**
 * Two texts as one, with what changed marked: a removal is struck through, an addition underlined, and a screen reader hears
 * "Removed" or "Added" before each, so the difference reads without colour.
 */
export function TextDiff({ className, before = "", after = "", parts, legend = false, labels, lang, dir, locale: ownLocale, ...props }: TextDiffProps) {
  const words = useLabels("textDiff", DIFF_LABELS, labels);
  const locale = useLocale(ownLocale ?? lang);
  const changes = useMemo(() => parts ?? diffWords(before, after, locale), [parts, before, after, locale]);
  let at = 0;
  return (
    <div data-slot="text-diff" className={classes("fui-text-diff", className)} {...props}>
      <p className="fui-text-diff-text" dir={dir} lang={lang}>
        {changes.map((part) => {
          const key = `${at}-${part.type}`;
          at += part.text.length;
          if (part.type === "equal") return <span key={key}>{part.text}</span>;
          const Tag = part.type === "delete" ? "del" : "ins";
          return (
            <Tag key={key}>
              <span className="fui-sr-only">{`${part.type === "delete" ? words.removed : words.added}: `}</span>
              {part.text}
            </Tag>
          );
        })}
      </p>
      {legend ? (
        <p aria-hidden="true" className="fui-text-diff-legend">
          <del>{words.removed}</del>
          <ins>{words.added}</ins>
        </p>
      ) : null}
    </div>
  );
}
