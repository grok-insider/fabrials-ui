import type { ComponentProps, ReactNode } from "react";
import type { Tone } from "./variants";
import { classes } from "./shared";

/** The mark of a state. A Badge with a dot draws the same one. */
export function StatusMark({ hollow, pulse }: { hollow?: boolean; pulse?: boolean }) {
  return <span aria-hidden className="fui-status-dot" data-hollow={hollow || undefined} data-pulse={pulse || undefined} />;
}

export function StatusDot({
  tone = "neutral",
  label,
  hideLabel = false,
  hollow = false,
  pulse = false,
  size = "default",
  className,
  ...props
}: Omit<ComponentProps<"span">, "children"> & {
  /** Colours the mark. A colour that is data (a label's, a calendar's) goes in `--fui-status-color`, in the element's own `style`. */
  tone?: Tone;
  /** The state in words. Required, because the mark says nothing on its own; hide them from the eye with `hideLabel`. */
  label: ReactNode;
  hideLabel?: boolean;
  /** The mark is an outline: paused, archived, not started. */
  hollow?: boolean;
  /** The mark breathes while the state is happening (syncing, recording), and is still under reduced motion. */
  pulse?: boolean;
  /** `default` is the text around it; `sm` is 11 px in the ink of its tone, for a dense row or the corner of a card. */
  size?: "sm" | "default";
}) {
  return (
    <span data-slot="status" data-tone={tone} data-size={size === "sm" ? "sm" : undefined} className={classes("fui-status", className)} {...props}>
      <StatusMark hollow={hollow} pulse={pulse} />
      <span className={hideLabel ? "fui-sr-only" : "fui-status-label"}>{label}</span>
    </span>
  );
}
