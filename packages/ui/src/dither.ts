/**
 * Ordered (Bayer 8×8) dithering for decorative backgrounds: brightness onto
 * a short colour ramp, or per-channel quantisation that keeps hues. Pure and
 * server-safe (no DOM), so hosts and tests can use it without React. The
 * canvas component is DitherCanvas.
 */

export {
  DITHER_BACKGROUND,
  STORM_RAMP,
  fbm,
  stormBandField,
  stormField,
  valueNoise,
  type StormOptions,
  type ThemeRamp,
} from "./dither-presets";

export type Rgb = [number, number, number];

/** 8×8 Bayer thresholds, normalised to (0, 1). */
export const BAYER_8 = (() => {
  const m = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
  ];
  return Float32Array.from(m.flat(), (v) => (v + 0.5) / 64);
})();

export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

/** Linear mix of two #rrggbb colours, `t` of the way from `a` to `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(x.map((v, i) => v + (y[i]! - v) * t) as Rgb);
}

/** Integer brightness 0–255, weighted toward green like the eye. Either a colour or three channels. */
export function luma(color: Rgb | number, green?: number, blue?: number): number {
  const [r, g, b] = Array.isArray(color) ? color : [color, green ?? 0, blue ?? 0];
  return (r * 2 + g * 5 + b) >> 3;
}

/** Bayer thresholds as integer ranks 0–63, for the per-pixel comparison. */
const BAYER_RANK = Uint8Array.from(BAYER_8, (v) => Math.floor(v * 64));

/**
 * Per-channel ordered dithering for images that keep their hues: each
 * channel is mapped into `lo…hi` (0–255), then quantised to `levels` evenly
 * spaced values, with the Bayer threshold choosing between the two nearest.
 * Transparency has two levels: a dot is there or it is not.
 */
export function ditherChannels(data: Uint8ClampedArray, width: number, levels: number, lo: number, hi: number): void {
  const steps = Math.max(2, Math.round(levels)) - 1;
  const span = hi - lo;
  const lower = new Uint8Array(256);
  const toward = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    const t = (v / 255) * steps;
    const base = Math.min(steps - 1, Math.floor(t));
    lower[v] = base;
    toward[v] = Math.round((t - base) * 64);
  }
  const value = Uint8Array.from({ length: steps + 1 }, (_, k) => Math.round(lo + (span * k) / steps));
  const height = data.length / 4 / width;
  for (let y = 0, i = 0; y < height; y++) {
    const row = (y & 7) << 3;
    for (let x = 0; x < width; x++, i += 4) {
      const rank = BAYER_RANK[row | (x & 7)]!;
      for (let c = 0; c < 3; c++) {
        const v = data[i + c]!;
        data[i + c] = value[lower[v]! + (toward[v]! > rank ? 1 : 0)]!;
      }
      data[i + 3] = data[i + 3]! > rank * 4 ? 255 : 0;
    }
  }
}

/** Small deterministic PRNG (mulberry32): the same seed paints the same picture. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 32-bit seed from any string (an id, a handle). */
export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The brightness (0–1) at a place of the canvas, across and down from 0 to 1. */
export type BrightnessField = (u: number, v: number) => number;

const unit = (value: number, fallback: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback);

/** Writes a ramp colour on every dot: its brightness (0–1) falls between two of them, and the Bayer threshold says which. */
function paintDots(data: Uint8ClampedArray, width: number, height: number, ramp: Rgb[], brightness: (x: number, y: number, at: number) => number): void {
  if (ramp.length < 2) throw new Error("A dither ramp needs at least two colours");
  const last = ramp.length - 1;
  for (let y = 0, i = 0; y < height; y++) {
    const row = (y & 7) << 3;
    for (let x = 0; x < width; x++, i += 4) {
      const t = unit(brightness(x, y, i), 0) * last;
      const lo = Math.min(last - 1, Math.floor(t));
      const [r, g, b] = ramp[t - lo > BAYER_8[row | (x & 7)]! ? lo + 1 : lo]!;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
}

/** Paints a field onto a ramp: a brightness of 0 is `ramp[0]` (the surface behind the canvas), of 1 the last colour (the brightest light). */
export function paintRampField(data: Uint8ClampedArray, width: number, height: number, field: BrightnessField, ramp: Rgb[]): void {
  paintDots(data, width, height, ramp, (x, y) => field(width > 1 ? x / (width - 1) : 0, height > 1 ? y / (height - 1) : 0));
}

/** The same for a picture, whose pixels arrive as grey: 0 is `ramp[0]` and 255 the last colour. */
export function ditherLumaToRamp(data: Uint8ClampedArray, width: number, ramp: Rgb[]): void {
  paintDots(data, width, data.length / 4 / width, ramp, (_x, _y, at) => data[at]! / 255);
}

export type DitherSize = { width: number; height: number };

/**
 * The brightness a picture is mapped into before it is dithered, so that
 * text over it keeps its contrast. `min` and `max` go from 0 (the first
 * colour of the ramp) to 255 (the last), or are the least and the most of
 * each channel in the colour mode; `contrast` stretches (above 1) or
 * flattens (below 1) around the middle first. `desaturate` (0–1) is how far
 * the colour mode pulls every pixel toward its own grey.
 */
export type DitherTone = {
  min?: number;
  max?: number;
  contrast?: number;
  desaturate?: number;
};

/** One luminance through a `DitherTone`. With no tone it is the value itself. */
export function toneLuma(value: number, tone: DitherTone = {}): number {
  const min = tone.min ?? 0;
  const max = tone.max ?? 255;
  const contrast = Number.isFinite(tone.contrast) ? (tone.contrast as number) : 1;
  const t = unit(value / 255, 0);
  return Math.round(min + (max - min) * unit(0.5 + (t - 0.5) * contrast, 0));
}

/** A colour pulled `amount` (0–1) of the way toward its own grey: a vivid photo would fight the text on top. */
export function desaturate([r, g, b]: Rgb, amount: number): Rgb {
  const gray = luma([r, g, b]);
  const t = unit(amount, 0);
  return [r + (gray - r) * t, g + (gray - g) * t, b + (gray - b) * t];
}

/** The part of a picture to draw so it covers a box, cropping the overflow evenly (CSS `object-fit: cover`). */
export function coverFit(source: DitherSize, target: DitherSize): { sx: number; sy: number; sw: number; sh: number } {
  if (!(source.width > 0 && source.height > 0 && target.width > 0 && target.height > 0)) return { sx: 0, sy: 0, sw: 0, sh: 0 };
  const scale = Math.max(target.width / source.width, target.height / source.height);
  const sw = target.width / scale;
  const sh = target.height / scale;
  return { sx: (source.width - sw) / 2, sy: (source.height - sh) / 2, sw, sh };
}

/** Where a whole picture sits inside a box, letterboxed (CSS `object-fit: contain`). */
export function containFit(source: DitherSize, target: DitherSize): { dx: number; dy: number; dw: number; dh: number } {
  if (!(source.width > 0 && source.height > 0 && target.width > 0 && target.height > 0)) return { dx: 0, dy: 0, dw: 0, dh: 0 };
  const scale = Math.min(target.width / source.width, target.height / source.height);
  const dw = source.width * scale;
  const dh = source.height * scale;
  return { dx: (target.width - dw) / 2, dy: (target.height - dh) / 2, dw, dh };
}
