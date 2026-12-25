// The frames of a page: an application, a public site, a sign-in.
import type { ComponentProps, ReactNode } from "react";
import type { HeadingLevel } from "./page-header";
import { SkipLink } from "./page-words";
import { classes } from "./shared";

export type WorkspaceShellLabels = {
  /** The first link of the page, past the navigation. */
  skip: string;
};

export function WorkspaceShell({
  navigation,
  header,
  children,
  contentId = "main-content",
  skipLabel,
  className,
  ...props
}: ComponentProps<"div"> & {
  navigation?: ReactNode;
  header?: ReactNode;
  /** The id of the `<main>`, where the skip link goes. */
  contentId?: string;
  /** The words of that link. Default "Skip to content", or what `LabelsProvider` says (scope `workspaceShell`). */
  skipLabel?: string;
}) {
  return (
    <div className={classes("fui-workspace", className)} {...props}>
      <SkipLink href={`#${contentId}`}>{skipLabel}</SkipLink>
      {navigation}
      <div className="fui-workspace-body">
        {header && <header className="fui-workspace-header">{header}</header>}
        <main className="fui-workspace-content" id={contentId} tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function SiteHeader({
  brand,
  navigation,
  actions,
  mobileMenu,
  sticky = true,
  className,
  ...props
}: Omit<ComponentProps<"header">, "children"> & {
  brand: ReactNode;
  navigation?: ReactNode;
  actions?: ReactNode;
  /** Shown instead of the navigation below 768px, e.g. a Sheet trigger. */
  mobileMenu?: ReactNode;
  sticky?: boolean;
}) {
  return (
    <header
      data-slot="site-header"
      data-sticky={sticky || undefined}
      className={classes("fui-site-header", className)}
      {...props}
    >
      <div className="fui-site-header-inner">
        <div className="fui-site-brand">{brand}</div>
        {navigation ? <div className="fui-site-nav">{navigation}</div> : null}
        <div className="fui-site-actions">
          {actions}
          {mobileMenu ? <div className="fui-site-mobile-menu">{mobileMenu}</div> : null}
        </div>
      </div>
    </header>
  );
}

export function AuthLayout({
  brand,
  title,
  description,
  children,
  footer,
  aside,
  actions,
  align = "auto",
  headingLevel = 1,
  as: Landmark = "main",
  className,
  ...props
}: Omit<ComponentProps<"main">, "title" | "children" | "className" | "ref"> & {
  brand?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** A short note about what the session can and cannot do. */
  footer?: ReactNode;
  /** Optional editorial panel shown beside the card on wide screens. */
  aside?: ReactNode;
  /**
   * A corner control for the page (an appearance and language menu). It sits at the inline end of the top edge, above the aside,
   * and comes AFTER the card in the DOM, so the first tab stop is the sign-in action, not the menu. It is part of the page's
   * column (inside the landmark), positioned against the whole layout.
   */
  actions?: ReactNode;
  /**
   * Where the card sits in its column. `auto` (default) follows DESIGN.md: with an `aside` the card anchors to the inline start
   * of its column, next to the supporting content (from 1024 px; below it the aside is gone and the card centres), without one it centres.
   * `start` anchors it at every width, `center` centres it even beside an aside.
   */
  align?: "auto" | "start" | "center";
  headingLevel?: HeadingLevel;
  /**
   * The element of the page's column. A sign-in page is a `<main>` landmark, so that is the default, and the aside sits outside it
   * (a complementary landmark must be top level). Pass `"div"` where the host already renders its own `<main>` around the layout:
   * two of them are invalid and axe reports them.
   */
  as?: "main" | "div";
  /** The class of the layout's root, not of the landmark. */
  className?: string;
}) {
  const Heading = `h${headingLevel}` as "h1";
  return (
    <div
      data-slot="auth-layout"
      data-aside={aside ? "" : undefined}
      data-align={align === "auto" ? undefined : align}
      className={classes("fui-auth", className)}
    >
      {aside ? <aside className="fui-auth-aside">{aside}</aside> : null}
      {/* The rest of the props (id for a skip link, aria-label, tabIndex) go to the landmark. */}
      <Landmark {...props} className="fui-auth-main">
        {brand ? <div className="fui-auth-brand">{brand}</div> : null}
        <section className="fui-auth-card">
          <header className="fui-auth-header">
            <Heading className="fui-auth-title">{title}</Heading>
            {description ? <p className="fui-description">{description}</p> : null}
          </header>
          {children}
        </section>
        {footer ? <p className="fui-auth-footer">{footer}</p> : null}
        {actions ? <div className="fui-auth-actions">{actions}</div> : null}
      </Landmark>
    </div>
  );
}
