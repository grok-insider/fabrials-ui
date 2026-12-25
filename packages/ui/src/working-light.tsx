import type { ComponentProps } from "react";
import { classes } from "./shared";

export type WorkingLightProps = Omit<ComponentProps<"span">, "children"> & {
  /** `failed`: the light gutters once and goes out (under a second). Take the piece away afterwards or leave it, it draws nothing. */
  state?: "working" | "failed";
};

/**
 * The working light: a warm band that turns along the edge of the surface it sits in. It is the only light in the system and it
 * means one thing, that something is working now, so render it only then, once per answer. It is decorative: say the state in
 * words as well. Put it last inside a positioned surface; it takes the surface's corners. Under reduced motion it is a still
 * edge, and forced colors hide it.
 */
export function WorkingLight({ state = "working", className, ...props }: WorkingLightProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="working-light"
      data-state={state === "failed" ? "failed" : undefined}
      className={classes("fui-working-light", className)}
      {...props}
    />
  );
}
