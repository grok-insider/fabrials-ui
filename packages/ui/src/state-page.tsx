"use client";
// Origin: Radiant's missing page, route error and history back button (the behaviour only).

import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { ArrowLeft } from "lucide-react";
import { buttonVariants, type ButtonStyleProps } from "./button-variants";
import { Button } from "./button";
import { useLabels } from "./labels";
import type { HeadingLevel } from "./page-header";
import { classes } from "./shared";
import { CopyButton } from "./snippet";
import { StateBody } from "./state-body";
import { StatePanel, type StatePanelProps } from "./state-panel";

export type StatePageProps = Omit<ComponentProps<"main">, "title"> & {
  /** The page's landmark. A host that already renders a `<main>` passes `"div"`. */
  as?: "main" | "div" | "section";
  /** The product's mark as a link home, at the top start. */
  brand?: ReactNode;
  title: ReactNode;
  /** A short code after the title, in muted ink: "404". */
  code?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** More under the description and before the actions, as in `StatePanel`. */
  children?: ReactNode;
  headingLevel?: HeadingLevel;
  /** `start` anchors the content to the page gutter, as every page; `center` is for a product that centres its states. */
  align?: "start" | "center";
};

/**
 * A whole-page state outside the app shell: not found, gone, a root error, offline. It fills the viewport, keeps clear of
 * the device's safe areas, and sets the content in the upper third, anchored to the page gutter.
 */
export function StatePage({
  as = "main",
  brand,
  title,
  code,
  description,
  actions,
  headingLevel = 1,
  align = "start",
  className,
  children,
  ...props
}: StatePageProps) {
  // One element type for the compiler: the three share every prop that is passed on.
  const Tag = as as "main";
  return (
    <Tag data-slot="state-page" {...props} className={classes("fui-state-page", className)} data-align={align}>
      {brand ? <div className="fui-state-page-brand">{brand}</div> : null}
      <StateBody
        title={
          <>
            {title}
            {code ? <span className="fui-state-page-code"> {code}</span> : null}
          </>
        }
        description={description}
        actions={actions}
        headingLevel={headingLevel}
      >
        {children}
      </StateBody>
    </Tag>
  );
}

export type ErrorStateLabels = {
  title: string;
  description: string;
  retry: string;
  home: string;
  /** The line that carries the reference: `reference("abc123")` is "Reference abc123". */
  reference: (id: string) => string;
  copyReference: string;
  copied: string;
};

const ERROR_LABELS: ErrorStateLabels = {
  title: "Something went wrong",
  description: "This page could not load. Try again.",
  retry: "Try again",
  home: "Go home",
  reference: (id) => `Reference ${id}`,
  copyReference: "Copy reference",
  copied: "Copied",
};

export type ErrorStateProps = Omit<StatePanelProps, "state" | "title" | "description" | "actions"> & {
  /** The error that was caught. Only its `digest` is shown (the reference a server logs); its message never is. */
  error?: unknown;
  /** A reference to quote to support, when it does not come from `error.digest`. */
  reference?: string;
  title?: ReactNode;
  description?: ReactNode;
  /** Shows "Try again". */
  onRetry?: () => void;
  retrying?: boolean;
  /** Shows a link home. */
  homeHref?: string;
  /** What that link says, when it goes somewhere with a better name than home. */
  homeLabel?: ReactNode;
  /** More actions, after the two above. */
  actions?: ReactNode;
  labels?: Partial<ErrorStateLabels>;
};

function digestOf(error: unknown) {
  if (typeof error !== "object" || error === null || !("digest" in error)) return undefined;
  return typeof error.digest === "string" && error.digest ? error.digest : undefined;
}

/** A route or a region that failed: what happened, a way to try again, a way out, and the reference to quote. */
export function ErrorState({
  error,
  reference,
  title,
  description,
  onRetry,
  retrying = false,
  homeHref,
  homeLabel,
  actions,
  labels,
  className,
  children,
  ...props
}: ErrorStateProps) {
  const text = useLabels("errorState", ERROR_LABELS, labels);
  const id = reference ?? digestOf(error);
  // Only the id is there to be copied exactly, so only the id is in the mono face. A host's words may shorten it.
  const words = id ? text.reference(id) : "";
  const at = id ? words.lastIndexOf(id) : -1;
  return (
    <StatePanel
      {...props}
      className={classes("fui-error-state", className)}
      state="error"
      title={title ?? text.title}
      description={description ?? text.description}
      actions={
        onRetry || homeHref || actions ? (
          <>
            {onRetry ? (
              <Button loading={retrying} onClick={() => onRetry()} type="button">
                {text.retry}
              </Button>
            ) : null}
            {homeHref ? (
              <a className={buttonVariants({ variant: "outline" })} href={homeHref}>
                {homeLabel ?? text.home}
              </a>
            ) : null}
            {actions}
          </>
        ) : undefined
      }
    >
      {id ? (
        <>
          <span className="fui-error-state-reference">
            <span>
              {at < 0 ? (
                words
              ) : (
                <>
                  {words.slice(0, at)}
                  <code>{id}</code>
                  {words.slice(at + id.length)}
                </>
              )}
            </span>
            <CopyButton copiedLabel={text.copied} label={text.copyReference} size="icon-xs" value={id} />
          </span>
          {children}
        </>
      ) : (
        children
      )}
    </StatePanel>
  );
}

export type BackButtonLabels = {
  back: string;
};

const BACK_LABELS: BackButtonLabels = { back: "Go back" };

export type BackButtonProps = Omit<useRender.ComponentProps<"button">, "children"> &
  Omit<ButtonStyleProps, "className"> & {
    /** Where to go when there is no history to go back to (a page opened in a new tab). */
    fallbackHref?: string;
    /** Follows the fallback with the host's router instead of a full page load. */
    onNavigate?: (href: string) => void;
    /** What it says. Default "Go back". */
    children?: ReactNode;
  };

/**
 * Goes back in history, and to `fallbackHref` when there is none. It knows no router: `onNavigate` hands the fallback to
 * one. With `render={<a href="…" />}` it is a link whose own href is the fallback. The arrow follows the direction.
 */
export function BackButton({
  fallbackHref = "/",
  onNavigate,
  children,
  variant = "outline",
  size = "default",
  className,
  render,
  ...props
}: BackButtonProps) {
  const text = useLabels("backButton", BACK_LABELS);
  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented) return;
    const target = event.currentTarget;
    const link = target instanceof HTMLAnchorElement && target.hasAttribute("href");
    // A modified click on a link is the browser's: a new tab, a download.
    if (link && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    if (window.history.length > 1) {
      event.preventDefault();
      window.history.back();
      return;
    }
    if (onNavigate) {
      event.preventDefault();
      onNavigate(fallbackHref);
      return;
    }
    if (!link) window.location.assign(fallbackHref);
  };
  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">(
      {
        ...(render ? {} : { type: "button" as const }),
        className: classes("fui-button", "fui-back-button", className),
        onClick,
        children: (
          <>
            <ArrowLeft aria-hidden className="fui-back-button-icon" />
            {children ?? text.back}
          </>
        ),
      },
      { "data-slot": "back-button", "data-variant": variant, "data-size": size } as ComponentProps<"button">,
      props,
    ),
  });
}
