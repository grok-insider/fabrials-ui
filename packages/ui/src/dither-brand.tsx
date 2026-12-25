"use client";

import { useMemo, type ComponentProps } from "react";
import type { BrightnessField } from "./dither";
import { DitherCanvas, type DitherFieldFactory } from "./dither-canvas";
import { STORM_RAMP, stormBandField, stormClouds, stormFront } from "./dither-presets";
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

const STORMS = { hero: { front: [0.12, 0.62], seed: 7 }, full: { front: [-0.05, 0.7], seed: 21 } } as const;

/** A field that is worked out once for each dot of a canvas, when the dot is first asked for. */
function keep(field: BrightnessField, width: number, height: number): BrightnessField {
  const known = new Float64Array(width * height).fill(Number.NaN);
  return (u, v) => {
    const at = Math.round(v * (height - 1)) * width + Math.round(u * (width - 1));
    if (Number.isNaN(known[at])) known[at] = field(u, v);
    return known[at]!;
  };
}

/** While the front rolls in the clouds are kept, so that a frame works out only those it uncovers. */
function storm(front: readonly [number, number], seed: number): DitherFieldFactory {
  let kept: { size: string; clouds: BrightnessField } | undefined;
  return (_theme, { width, height }, progress) => {
    const size = `${width} ${height}`;
    let clouds = kept?.size === size ? kept.clouds : stormClouds(width / height, { seed });
    if (progress === 1) kept = undefined;
    else if (kept?.size !== size) kept = { size, clouds: (clouds = keep(clouds, width, height)) };
    return stormFront(clouds, progress, front);
  };
}

/**
 * An optional static storm illustration. It fills
 * its box (position the box, the scene is absolute) and fades into the
 * surface behind it. Keep text off the dense part: put it on the calm side or
 * on a solid surface.
 */
export function DitherScene({ variant = "hero", seed = STORMS[variant].seed, reveal = 0, cell = 3, className, ...props }: DitherSceneProps) {
  const field = useMemo(() => storm(STORMS[variant].front, seed), [variant, seed]);
  return (
    <div aria-hidden data-slot="dither-scene" data-variant={variant} className={classes("fui-dither-scene", className)} {...props}>
      <DitherCanvas ramp={STORM_RAMP} order="ramp" field={field} cell={cell} reveal={reveal || undefined} paintKey={`${variant}:${seed}`} />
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
