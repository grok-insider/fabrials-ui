import type { ComponentProps } from "react";
import { AlertRetry, AlertReveal } from "./alert-live";
import { classes } from "./shared";
import { TONE_GLYPHS } from "./tone-glyphs";

export type AlertTone = "neutral" | "info" | "success" | "warning" | "danger";
export type AlertVariant = "default" | "info" | "success" | "warning" | "destructive";

export type AlertLabels = {
  /** The key that asks again. */
  retry: string;
  /** What it says while it does. */
  retrying: string;
};

export type AlertProps = ComponentProps<"div"> & {
  /**
   * What kind of news it is, said by a glyph: an icon passed as a child takes its place, and `neutral` has none. `danger`
   * interrupts a screen reader; the others wait for a pause.
   */
  tone?: AlertTone;
  /** @deprecated The old names of `tone`, which wins: `destructive` is `danger` and `default` is `neutral`. */
  variant?: AlertVariant;
  /**
   * `inline` is a slim notice for the top of a page or a pane. It fills its container, and from 48rem of its own width the title,
   * the description and the action share a line. Not for a status that changes by itself: a notice is said once.
   */
  layout?: "stacked" | "inline";
  /** Draws the key that asks again, in the place of the action. A promise keeps it at work until it settles. */
  onRetry?: () => void | Promise<void>;
  /** The host is asking again. */
  retrying?: boolean;
  /** For a notice that arrives after the page: it scrolls itself into view, clear of a sticky header and of an `ActionBar`. */
  revealOnMount?: boolean;
  labels?: Partial<AlertLabels>;
};

export function Alert({
  tone: asked,
  variant = "default",
  layout = "stacked",
  onRetry,
  retrying,
  revealOnMount,
  labels,
  className,
  children,
  ...props
}: AlertProps) {
  const tone = asked ?? (variant === "destructive" ? "danger" : variant === "default" ? "neutral" : variant);
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      data-slot="alert"
      data-variant={tone === "danger" ? "destructive" : tone === "neutral" ? "default" : tone}
      data-tone={asked}
      data-layout={layout === "inline" ? layout : undefined}
      data-reveal={revealOnMount || undefined}
      className={classes("fui-alert", className)}
      {...props}
    >
      <div className="fui-alert-body">
        {tone !== "neutral" && TONE_GLYPHS[tone]}
        {children}
        {onRetry && <AlertRetry labels={labels} onRetry={onRetry} retrying={retrying} />}
      </div>
      {revealOnMount && <AlertReveal />}
    </div>
  );
}

export function AlertTitle({ className, ...props }: ComponentProps<"div">) {
  return <div className={classes("fui-alert-title", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: ComponentProps<"div">) {
  return <div className={classes("fui-description", "fui-alert-description", className)} {...props} />;
}

export function AlertAction({ className, ...props }: ComponentProps<"div">) {
  return <div className={classes("fui-actions", "fui-alert-action", className)} {...props} />;
}
