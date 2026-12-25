import type { ComponentProps, ReactNode, Ref } from "react";
import { CollectionControls } from "./page-words";
import { classes } from "./shared";

/** Where a heading stands in the page's outline. The look of a piece is the same at every level. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
/** What a caller may set on the heading element itself: `tabIndex={-1}` so code can focus it, an `id`, a `data-*`. */
export type HeadingProps = Omit<ComponentProps<"h1">, "children" | "className" | "ref">;

export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
  eyebrow,
  headingLevel = 1,
  headingRef,
  headingProps,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** At the end of the title's line, and under the words where there is no room. */
  actions?: ReactNode;
  /** The way back, on a line of its own above the title: a `Breadcrumb`. */
  breadcrumb?: ReactNode;
  /**
   * @deprecated The way back goes in `breadcrumb`, a fact (a date, a count) in `description`, and the name of a section that the
   * navigation already shows goes away.
   */
  eyebrow?: ReactNode;
  /** The heading element (default 1). The look is the page title's at every level. */
  headingLevel?: HeadingLevel;
  /** The heading element, for code that moves focus to it (give it `headingProps={{ tabIndex: -1 }}`). */
  headingRef?: Ref<HTMLHeadingElement>;
  headingProps?: HeadingProps;
  className?: string;
}) {
  const Heading = `h${headingLevel}` as "h1";
  return (
    <header className={classes("fui-page-header", className)}>
      {breadcrumb ? <div className="fui-page-breadcrumb">{breadcrumb}</div> : null}
      <div className="fui-page-heading">
        {eyebrow && <div className="fui-eyebrow">{eyebrow}</div>}
        <Heading {...headingProps} ref={headingRef} className="fui-page-title">
          {title}
        </Heading>
        {description && <p className="fui-description">{description}</p>}
      </div>
      {actions && <div className="fui-actions">{actions}</div>}
    </header>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
  aside,
  headingLevel = 2,
  headingRef,
  headingProps,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /**
   * A tag beside the title (a count, a status: "Connected mailboxes" `3 of 10`), outside the heading element so the
   * heading's accessible name stays the title. It sits on the title's line and wraps below it when the header is
   * narrow. Nothing changes without it (`false`, `null` and `""` mean no aside; a count of `0` is a tag).
   */
  aside?: ReactNode;
  /** The heading element (default 2). The look is the section title's at every level. */
  headingLevel?: HeadingLevel;
  /** The heading element, for code that moves focus to it (give it `headingProps={{ tabIndex: -1 }}`). */
  headingRef?: Ref<HTMLHeadingElement>;
  headingProps?: HeadingProps;
  className?: string;
}) {
  const Heading = `h${headingLevel}` as "h2";
  return (
    <header className={classes("fui-section-header", className)}>
      <div className="fui-section-heading">
        {aside || aside === 0 ? (
          <div className="fui-section-heading-row">
            <Heading {...headingProps} ref={headingRef} className="fui-section-title">
              {title}
            </Heading>
            <span className="fui-section-aside">{aside}</span>
          </div>
        ) : (
          <Heading {...headingProps} ref={headingRef} className="fui-section-title">
            {title}
          </Heading>
        )}
        {description && <p className="fui-description">{description}</p>}
      </div>
      {actions && <div className="fui-actions">{actions}</div>}
    </header>
  );
}

export type CollectionToolbarLabels = {
  /** What the group of controls is called. */
  label: string;
};

export function CollectionToolbar({
  search,
  filters,
  actions,
  label,
}: {
  search?: ReactNode;
  filters?: ReactNode;
  actions?: ReactNode;
  /** What the group is called. Default "Collection controls", or what `LabelsProvider` says (scope `collectionToolbar`). */
  label?: string;
}) {
  return (
    <CollectionControls label={label}>
      {search && <div className="fui-search">{search}</div>}
      {filters && <div className="fui-filters">{filters}</div>}
      {actions && <div className="fui-actions">{actions}</div>}
    </CollectionControls>
  );
}
