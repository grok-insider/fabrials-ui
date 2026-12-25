/**
 * Optional storm front and cloud band for DitherScene and DitherBand.
 * Ramps run from the surface behind the canvas ("background", resolved by
 * DitherCanvas) to the brightest light, for `order="ramp"`.
 */
import type { BrightnessField } from "./dither";

/** Resolved by DitherCanvas to the surface behind it (`--fui-dither-bg`, else `--background`). */
export const DITHER_BACKGROUND = "background";

export type ThemeRamp = { light: string[]; dark: string[] };

/** Neutral carbon obsidian and paper clouds with Stormlight at the core. */
export const STORM_RAMP: ThemeRamp = {
  dark: [DITHER_BACKGROUND, "#121212", "#1c1c1c", "#2c2c2c", "#424242", "#6e7a8c", "#a9c3e8", "#dbe8ff"],
  light: [DITHER_BACKGROUND, "#e6e6e6", "#cecece", "#a8a8a8", "#7d7d7d", "#545454", "#383838", "#2a63c4"],
};

function hash(x: number, y: number, s: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth value noise, 0–1. */
export function valueNoise(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Five octaves of value noise, 0–1. */
export function fbm(x: number, y: number, seed = 0): number {
  let total = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < 5; i++) {
    total += amplitude * valueNoise(x * frequency, y * frequency, seed + i * 17);
    frequency *= 2.03;
    amplitude *= 0.5;
  }
  return total / 0.96875;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export type StormOptions = {
  /** Where the front starts and is fully in, across the width (0–1). */
  front?: [number, number];
  seed?: number;
  /** Fade the top and bottom edges so the scene sits in a band without hard cuts. */
  fadeEdges?: boolean;
};

/** What stays still in a storm: the clouds, the light in them and the soft top and bottom edges. */
export function stormClouds(aspect: number, { seed = 7, fadeEdges = true }: StormOptions = {}): BrightnessField {
  return (u, v) => {
    // Cloud size follows the height, capped so a very wide hero does not turn into speckle.
    const billow = Math.pow(smooth(0.2, 0.85, fbm(u * 2.6 * Math.min(aspect, 2.4), v * 2.6, seed)), 1.25);
    const lit = 0.55 + 0.9 * (1 - v) * u;
    const shaft = Math.exp(-Math.pow((u - 0.72 - v * 0.14) / 0.04, 2)) * (1 - v) * 0.3;
    return (billow * lit * 1.35 + shaft) * (fadeEdges ? smooth(0, 0.14, v) * smooth(1, 0.84, v) : 1);
  };
}

/** The front that uncovers them from the right. Where it has not come, nobody asks for a cloud. */
export function stormFront(clouds: BrightnessField, progress: number, [start, full]: readonly [number, number] = [0.12, 0.62]): BrightnessField {
  const shift = (1 - progress) * 0.75;
  return (u, v) => {
    const cover = smooth(start + shift, full + shift, u + (0.5 - v) * 0.3);
    // Capped below 1: the core dithers Stormlight into the palest stop instead of flat white.
    return cover && Math.min(0.9, cover * clouds(u, v));
  };
}

/**
 * A storm front rolling in from the right. `progress` (0–1) slides the front
 * in for a one-time reveal; 1 is the resting picture. `aspect` is width/height.
 */
export function stormField(aspect: number, progress = 1, options: StormOptions = {}): BrightnessField {
  return stormFront(stormClouds(aspect, options), progress, options.front);
}

/** A low cloud band that brightens to the right, for section headers. */
export function stormBandField(aspect: number, seed = 33): BrightnessField {
  return (u, v) => Math.pow(fbm(u * aspect * 0.9, v * 1.4, seed), 1.5) * (0.25 + 1.1 * u);
}
