// Writes crates/fabrials-theme/src/tokens.rs, the house look for native apps, from the token sheet.
// Run `node scripts/theme-rs.mjs` after a change of tokens.css; tests/unit/native-theme.test.ts fails while the file is stale.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { readTokens } from "./tokens.mjs";

const sheet = new URL("../packages/ui/src/tokens.css", import.meta.url);
const target = new URL("../crates/fabrials-theme/src/tokens.rs", import.meta.url);

/** Each role of `ThemePalette`, the token it takes (or a mix of two) and what it is for. */
const ROLES = [
  ["page", "background", "The ground of a window."],
  ["sidebar", "sidebar", "The rail beside it."],
  ["surface", "card", "A plate, one step from the page."],
  ["raised", "color-mix(in oklab, var(--accent) 50%, var(--card))", "Half way from a plate to a chosen row: a row under the pointer."],
  ["active", "accent", "A chosen row, a quiet solid fill."],
  ["overlay", "popover", "What floats: a menu, a dialog, a dictation pill."],
  ["sunken", "fui-field", "A well: a field, an editor."],
  ["segment", "fui-segment", "The chosen part of a track."],
  ["border", "border", "The edge of what floats."],
  ["separator", "fui-separator", "A hairline between groups."],
  ["control_border", "fui-control-border", "The edge of a field and of an outline button."],
  ["control_border_strong", "fui-control-border-strong", "3:1 on every ground: a check box, a radio, a switch, a field under the pointer."],
  ["hover", "fui-fill", "Ink over whatever is below: something under the pointer, a quiet button at rest."],
  ["press", "fui-fill-hover", "One step more: something held, a quiet button under the pointer."],
  ["hold", "fui-fill-press", "The last step: a quiet button while it is held."],
  ["ink", "foreground", "Words."],
  ["ink_muted", "muted-foreground", "Words that can wait."],
  ["brand", "brand", "Stormlight as a fill: a checked control, a selection."],
  ["brand_ink", "brand-ink", "Stormlight as ink: a link, the focus ring."],
  ["on_brand", "brand-foreground", "Ink on a Stormlight fill."],
  ["success", "fui-success-ink", "A state, as ink or as a small mark."],
  ["warning", "fui-warning-ink", "A state, as ink or as a small mark."],
  ["danger", "fui-danger-ink", "A state, as ink or as a small mark."],
  ["light_ink", "fui-light-ink", "Words in the light of what is alive."],
  ["scrim", "fui-scrim", "What covers the window under a dialog."],
];
const LIGHT = ["fui-light-1", "fui-light-2", "fui-light-3"];

const NUMBERS = [
  ["radii", "Corners, in logical pixels.", [
    [["MARK"], "1px", "The square of 6 px that says a state beside its word."],
    [["KEY", "TAG", "CHECK", "THUMB", "BAR"], "fui-radius-xs"],
    [["PLATE", "POSTER", "COVER"], "fui-radius-plate"],
    [["CONTROL", "MENU"], "fui-radius-md"],
    [["DIALOG"], "fui-radius-2xl"],
  ]],
  ["heights", "Heights of a control, in logical pixels. A finger needs `LARGE`.", [
    [["SMALL"], "fui-control-height-sm"],
    [["DEFAULT"], "fui-control-height"],
    [["LARGE"], "fui-control-height-lg"],
  ]],
  ["motion", "Times, in seconds. Under reduced motion only the fade of what comes over the window is left.", [
    [["FAST"], "fui-duration-fast", "A colour, a press, anything that leaves."],
    [["BASE"], "fui-duration", "What fades in."],
    [["SLOW"], "fui-duration-slow", "What changes place or size."],
    [["SPRING"], "fui-duration-spring", "The settling time of a critically damped spring: a size that follows live data."],
    [["LOOP"], "fui-duration-loop", "One beat of what repeats while something works; the light of what is alive takes two."],
  ]],
];

/** A Rust `f32` literal without the noise of binary fractions. */
const float = (number) => { const text = String(Number(number.toFixed(4))); return text.includes(".") ? text : `${text}.0`; };
/** A length in pixels, or a time in seconds, of a token or written out. */
function measure(value) {
  if (!/^[\d.]+(px|rem|ms|s)$/.test(value)) throw new Error(`Not a measure this script can write: ${value}`);
  return float(parseFloat(value) * (value.endsWith("rem") ? 16 : value.endsWith("ms") ? 0.001 : 1));
}

/** A colour as `[lightness, a, b, alpha]` of Oklab: `oklch()`, or `color-mix()` of one with another or with `transparent`. */
function colour(value, tokens) {
  const token = /^var\(--([\w-]+)\)$/.exec(value);
  if (token) return colour(tokens[token[1]], tokens);
  const mix = /^color-mix\(in oklab, (.+) ([\d.]+)%, (.+)\)$/.exec(value);
  if (mix) {
    const [first, share] = [colour(mix[1], tokens), Number(mix[2]) / 100];
    if (mix[3] === "transparent") return [...first.slice(0, 3), first[3] * share];
    return colour(mix[3], tokens).map((part, index) => part + (first[index] - part) * share);
  }
  const [, l, c, h, alpha = "100"] = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+)%)?\)$/.exec(value) ?? [];
  if (l === undefined) throw new Error(`Not a colour this script can write: ${value}`);
  const angle = (Number(h) * Math.PI) / 180;
  return [Number(l), Number(c) * Math.cos(angle), Number(c) * Math.sin(angle), Number(alpha) / 100];
}
function rust([l, a, b, alpha]) {
  const chroma = Math.hypot(a, b);
  const hue = chroma ? ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 : 0;
  return alpha === 1 ? `oklch(${[l, chroma, hue].map(float).join(", ")})` : `oklcha(${[l, chroma, hue, alpha].map(float).join(", ")})`;
}

export function nativeTheme(css) {
  const palette = (name, theme) => {
    const tokens = readTokens(css, theme);
    const of = (token) => rust(colour(tokens[token] ?? token, tokens));
    return [
      `/// The ${theme} theme.`,
      `pub const ${name}: ThemePalette = ThemePalette {`,
      `    dark: ${theme === "dark"},`,
      ...ROLES.map(([role, token]) => `    ${role}: ${of(token)},`),
      "    light: [",
      ...LIGHT.map((token) => `        ${of(token)},`),
      "    ],",
      "};",
      "",
    ];
  };
  const root = readTokens(css, "light");
  return [
    "// Written by scripts/theme-rs.mjs from packages/ui/src/tokens.css: change the sheet and run the script.",
    "",
    "use crate::{Oklch, oklch, oklcha};",
    "",
    "/// The colours of one theme, by role. Each says which token of the web it is.",
    "#[derive(Clone, Copy, Debug, PartialEq)]",
    "pub struct ThemePalette {",
    "    pub dark: bool,",
    ...ROLES.flatMap(([role, token, note]) => [`    /// ${note}${token.startsWith("color-mix") ? "" : ` \`--${token}\``}`, `    pub ${role}: Oklch,`]),
    "    /// The filament, for what is alive now and only while it is: its body, its hot core and its cool tail. A light that runs",
    "    /// goes third, first, second. `--fui-light-1` to `-3`",
    "    pub light: [Oklch; 3],",
    "}",
    "",
    ...palette("CARBON", "dark"),
    ...palette("PAPER", "light"),
    ...NUMBERS.flatMap(([name, words, rows]) => [
      `/// ${words}`,
      `pub mod ${name} {`,
      ...rows.flatMap(([names, token, note]) => [
        ...(note ? [`    /// ${note}`] : []),
        ...names.map((constant) => `    pub const ${constant}: f32 = ${measure(root[token] ?? token)};`),
      ]),
      "}",
      "",
    ]),
  ].join("\n").trimEnd() + "\n";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeFile(target, nativeTheme(await readFile(sheet, "utf8")));
  console.log("Wrote crates/fabrials-theme/src/tokens.rs");
}
