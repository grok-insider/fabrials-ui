"use client";

import type { ComponentProps } from "react";
import { DitherCanvas, type DitherFieldFactory } from "./dither-canvas";
import { STORM_RAMP, stormBandField, stormField } from "./dither-presets";
import { classes } from "./shared";

export type DitherSceneProps = Omit<ComponentProps<"div">, "children"> & {
  /** `hero`: the front covers the right of the box. `full`: it covers nearly all of it. */
  variant?: "hero" | "full";
  seed?: number;
  /** One-time reveal in ms when the scene first paints; off by default. */
  reveal?: number;
  /** CSS pixels per dither dot. */
  cell?: number;
};

const FRONTS = { hero: [0.12, 0.62], full: [-0.05, 0.7] } as const;

/**
 * An optional static storm illustration. It fills
 * its box (position the box, the scene is absolute) and fades into the
 * surface behind it. Keep text off the dense part: put it on the calm side or
 * on a solid surface.
 */
export function DitherScene({ variant = "hero", seed, reveal = 0, cell = 3, className, ...props }: DitherSceneProps) {
  const front = FRONTS[variant];
  const field: DitherFieldFactory = (_theme, { width, height }, progress) =>
    stormField(width / height, progress, { front: [front[0], front[1]], seed: seed ?? (variant === "hero" ? 7 : 21) });
  return (
    <div aria-hidden data-slot="dither-scene" data-variant={variant} className={classes("fui-dither-scene", className)} {...props}>
      <DitherCanvas ramp={STORM_RAMP} order="ramp" field={field} cell={cell} reveal={reveal || undefined} paintKey={`${variant}:${seed ?? ""}`} />
    </div>
  );
}

export type DitherBandProps = Omit<ComponentProps<"div">, "children"> & {
  seed?: number;
  cell?: number;
};

/** Optional narrow storm illustration. Keep text outside the band. */
export function DitherBand({ seed = 33, cell = 3, className, ...props }: DitherBandProps) {
  const field: DitherFieldFactory = (_theme, { width, height }) => stormBandField(width / height, seed);
  return (
    <div aria-hidden data-slot="dither-band" className={classes("fui-dither-band", className)} {...props}>
      <DitherCanvas ramp={STORM_RAMP} order="ramp" field={field} cell={cell} paintKey={seed} />
    </div>
  );
}
