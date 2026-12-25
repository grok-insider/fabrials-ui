"use client";

import type { ComponentProps } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLabels } from "./labels";
import { classes } from "./shared";

export type BreadcrumbLabels = {
  /** What the landmark is called. */
  label: string;
  /** What a screen reader hears where steps are folded. */
  more: string;
};

const BREADCRUMB_LABELS: BreadcrumbLabels = { label: "Breadcrumb", more: "More pages" };

export function Breadcrumb({ className, "aria-label": label, ...props }: ComponentProps<"nav">) {
  const labels = useLabels("breadcrumb", BREADCRUMB_LABELS);
  return <nav data-slot="breadcrumb" aria-label={label ?? labels.label} className={classes("fui-breadcrumb", className)} {...props} />;
}

export function BreadcrumbList({ className, ...props }: ComponentProps<"ol">) {
  return <ol className={classes("fui-breadcrumb-list", className)} {...props} />;
}

export function BreadcrumbItem({ className, ...props }: ComponentProps<"li">) {
  return <li className={classes("fui-breadcrumb-item", className)} {...props} />;
}

export function BreadcrumbLink({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">({ className: classes("fui-breadcrumb-link", className) }, props),
    render,
  });
}

export function BreadcrumbPage({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      aria-current="page"
      className={classes("fui-breadcrumb-page", className)}
      {...props}
    />
  );
}

export function BreadcrumbSeparator({
  className,
  children,
  ...props
}: ComponentProps<"li">) {
  return (
    <li
      role="presentation"
      aria-hidden="true"
      className={classes("fui-breadcrumb-separator", className)}
      {...props}
    >
      {children ?? "/"}
    </li>
  );
}

export function BreadcrumbEllipsis({
  className,
  label,
  ...props
}: ComponentProps<"span"> & { label?: string }) {
  const labels = useLabels("breadcrumb", BREADCRUMB_LABELS);
  return (
    <span className={classes("fui-breadcrumb-ellipsis", className)} {...props}>
      <span aria-hidden>…</span>
      <span className="fui-sr-only">{label ?? labels.more}</span>
    </span>
  );
}

export type PaginationLabels = {
  /** What the landmark is called. */
  label: string;
  previous: string;
  next: string;
  /** What a screen reader hears for the pages left out. */
  more: string;
};

const PAGINATION_LABELS: PaginationLabels = { label: "Pagination", previous: "Previous", next: "Next", more: "More pages" };

export function Pagination({ className, "aria-label": label, ...props }: ComponentProps<"nav">) {
  const labels = useLabels("pagination", PAGINATION_LABELS);
  return <nav data-slot="pagination" aria-label={label ?? labels.label} className={classes("fui-pagination", className)} {...props} />;
}

export function PaginationContent({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul className={classes("fui-pagination-content", className)} {...props} />
  );
}

export function PaginationItem(props: ComponentProps<"li">) {
  return <li {...props} />;
}

export function PaginationLink({
  className,
  isActive = false,
  render,
  ...props
}: useRender.ComponentProps<"a"> & { isActive?: boolean }) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: classes("fui-pagination-link", className),
        "aria-current": isActive ? "page" : undefined,
      },
      props,
    ),
    render,
  });
}

export function PaginationPrevious({
  className,
  label,
  ...props
}: useRender.ComponentProps<"a"> & { label?: string }) {
  const labels = useLabels("pagination", PAGINATION_LABELS);
  return (
    <PaginationLink
      className={classes("fui-pagination-step", className)}
      {...props}
    >
      <ChevronLeft aria-hidden />
      <span>{label ?? labels.previous}</span>
    </PaginationLink>
  );
}

export function PaginationNext({
  className,
  label,
  ...props
}: useRender.ComponentProps<"a"> & { label?: string }) {
  const labels = useLabels("pagination", PAGINATION_LABELS);
  return (
    <PaginationLink
      className={classes("fui-pagination-step", className)}
      {...props}
    >
      <span>{label ?? labels.next}</span>
      <ChevronRight aria-hidden />
    </PaginationLink>
  );
}

export function PaginationEllipsis({
  className,
  label,
  ...props
}: ComponentProps<"span"> & { label?: string }) {
  const labels = useLabels("pagination", PAGINATION_LABELS);
  return (
    <span className={classes("fui-pagination-ellipsis", className)} {...props}>
      <span aria-hidden>…</span>
      <span className="fui-sr-only">{label ?? labels.more}</span>
    </span>
  );
}
