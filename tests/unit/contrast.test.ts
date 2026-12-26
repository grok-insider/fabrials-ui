import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { colour, readTokens } from "../../scripts/tokens.mjs";

const sheet = readFileSync(new URL("../../packages/ui/src/tokens.css", import.meta.url), "utf8");
const themes = (["light", "dark"] as const).map((theme) => [theme, readTokens(sheet, theme)] as const);

type Lab = readonly number[];
type Light = readonly [red: number, green: number, blue: number];

/** Linear light of an Oklab colour, without its alpha. */
const light = ([l = 0, a = 0, b = 0]: Lab): Light => {
  const [x, y, z] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((part) => part ** 3) as [number, number, number];
  const inside = (part: number) => Math.min(1, Math.max(0, part));
  return [inside(4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z), inside(-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z), inside(-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z)];
};
const encode = (part: number) => (part <= 0.0031308 ? 12.92 * part : 1.055 * part ** (1 / 2.4) - 0.055);
const decode = (part: number) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
/** What a colour looks like over an opaque one: a browser mixes the two as they are encoded. */
const over = (top: Lab, below: Light) => light(top).map((part, index) => decode(encode(part) * top[3]! + encode(below[index]!) * (1 - top[3]!))) as unknown as Light;
const luminance = ([red, green, blue]: Light) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;
const contrast = (one: Light, other: Light) => {
  const [low, high] = [luminance(one), luminance(other)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

/** Back to Oklab, for a colour that went through `DICHROMACY`. */
const oklab = (seen: Light): Lab => {
  const [red, green, blue] = seen.map((part) => Math.min(1, Math.max(0, part))) as unknown as Light;
  const x = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const y = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const z = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z, 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z];
};
/** How linear light is seen without one kind of cone (Machado, Oliveira and Fernandes, 2009, at full strength). */
const DICHROMACY = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
/** A colour as it is seen without those cones. */
const without = (cones: number[][], lab: Lab) => {
  const parts = light(lab);
  return oklab(cones.map((row) => row.reduce((sum, share, index) => sum + share * parts[index]!, 0)) as unknown as Light);
};

const GROUNDS = ["background", "sidebar", "card", "popover", "fui-field"];
const INKS = ["foreground", "muted-foreground", "brand-ink", "fui-success-ink", "fui-warning-ink", "fui-danger-ink", "fui-light-ink"];
const SERIES = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "chart-6"];

/** Every pair of a theme under `least`, as "ink on ground 4.31". */
function weak(tokens: Record<string, string>, inks: string[], grounds: [name: string, light: Light][], least: number) {
  return inks.flatMap((ink) => grounds.map(([ground, below]) => [`${ink} on ${ground}`, contrast(over(colour(`var(--${ink})`, tokens), below), below)] as const))
    .filter(([, ratio]) => ratio < least).map(([pair, ratio]) => `${pair} ${ratio.toFixed(2)}`);
}
const opaque = (tokens: Record<string, string>, names: string[]) => names.map((name): [string, Light] => [name, light(colour(`var(--${name})`, tokens))]);

for (const [theme, tokens] of themes) {
  const grounds = opaque(tokens, GROUNDS);
  const under = (fill: string) => grounds.map(([name, below]): [string, Light] => [`${fill} on ${name}`, over(colour(`var(--${fill})`, tokens), below)]);

  test(`${theme}: words are 4.5 to 1 on every surface, on a chosen row and on the fill of a quiet control`, () => {
    assert.deepEqual(weak(tokens, INKS, [...grounds, ...opaque(tokens, ["accent"]), ...under("fui-fill")], 4.5), []);
    assert.deepEqual(weak(tokens, ["foreground"], [...under("fui-fill-hover"), ...under("fui-fill-press"), ...opaque(tokens, ["fui-segment"])], 4.5), []);
    for (const solid of ["primary", "brand", "destructive"]) assert.deepEqual(weak(tokens, [`${solid}-foreground`], opaque(tokens, [solid]), 4.5), []);
  });

  test(`${theme}: what is seen without words is 3 to 1: the edge of a box to check, its fill, the focus ring and the series of a chart`, () => {
    assert.deepEqual(weak(tokens, ["fui-control-border-strong", "brand", "ring"], grounds, 3), []);
    assert.deepEqual(weak(tokens, SERIES, opaque(tokens, ["background", "card"]), 3), []);
  });

  test(`${theme}: a series is told from the next one, also by who sees red and green alike`, () => {
    const difference = (one: Lab, other: Lab) => 100 * Math.hypot(one[0]! - other[0]!, one[1]! - other[1]!, one[2]! - other[2]!);
    const close = SERIES.slice(1).flatMap((name, index) => {
      const pair: [Lab, Lab] = [colour(`var(--${SERIES[index]})`, tokens), colour(`var(--${name})`, tokens)];
      const [seen = 0, ...alike] = [pair, ...Object.values(DICHROMACY).map((cones): [Lab, Lab] => [without(cones, pair[0]), without(cones, pair[1])])].map((both) => Number(difference(...both).toFixed(1)));
      return seen < 15 || Math.min(...alike) < 8 ? [`${SERIES[index]} and ${name}: ${seen}, ${alike}`] : [];
    });
    assert.deepEqual(close, []);
  });
}
