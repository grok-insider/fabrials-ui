/*! Adapted from the shimmer of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import type { ComponentPropsWithoutRef, ElementType } from "react";
import { classes } from "./shared";

export type ShimmerTextProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  children: string;
  as?: ElementType;
  /** `ink` (default): the words breathe in ink. `light`: in the colour of the working light, for the line that names an agent at work. */
  tone?: "ink" | "light";
};

/** Words that name what is happening now. They breathe while it happens; under reduced motion they are still. */
export function ShimmerText({ as: Component = "p", className, tone = "ink", ...props }: ShimmerTextProps) {
  return <Component className={classes("fui-shimmer-text", className)} data-tone={tone === "light" ? "light" : undefined} {...props} />;
}
