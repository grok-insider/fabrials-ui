// The name and the role are shadcn/ui's Spinner; the drawing is a ring of eight square cells with a light that goes round it.
import type { ComponentProps } from "react";
import { classes } from "./shared";

export type SpinnerProps = Omit<ComponentProps<"span">, "children"> & {
  /** What is being waited for, said to a screen reader. */
  label?: string;
};

/** The one busy mark. It says its label as a status; with `aria-hidden` it is a mark only, for where words already say what is happening. */
export function Spinner({ className, label = "Loading", ...props }: SpinnerProps) {
  const spoken = props["aria-hidden"] ? undefined : { role: "status", "aria-label": label };
  return <span data-slot="spinner" {...spoken} className={classes("fui-spinner", className)} {...props} />;
}
