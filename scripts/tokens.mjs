// The design tokens as data, read from packages/ui/src/tokens.css: what each one is in the light theme and in the dark one.
// The registry's palette and the crate for native apps are written from it, so neither can say something the web does not.

/** Splits `a, b` at the first comma outside brackets. */
function pair(text) {
  let depth = 0;
  const comma = [...text].findIndex((character) => {
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    return character === "," && depth === 0;
  });
  return [text.slice(0, comma).trim(), text.slice(comma + 1).trim()];
}

/** `value` with every `light-dark(light, dark)` in it answered for one theme. */
export function inTheme(value, theme) {
  const start = value.indexOf("light-dark(");
  if (start < 0) return value;
  let end = start + "light-dark(".length;
  for (let depth = 1; depth > 0; end += 1) depth += value[end] === "(" ? 1 : value[end] === ")" ? -1 : 0;
  const [light, dark] = pair(value.slice(start + "light-dark(".length, end - 1));
  return inTheme(value.slice(0, start) + (theme === "light" ? light : dark) + value.slice(end), theme);
}

/**
 * Every token of the root in one theme, by name without the dashes. What a media query or a density changes is left out.
 * @param {string} css
 * @param {"light" | "dark"} theme
 */
export function readTokens(css, theme) {
  /** @type {Record<string, string>} */
  const tokens = {};
  for (const [, body] of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/^:root,[^{]*\{([\s\S]*?)^\}/gm))
    for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g))
      tokens[name] ??= inTheme(value.replace(/\s+/g, " ").trim(), theme);
  return tokens;
}

/**
 * A colour as `[lightness, a, b, alpha]` of Oklab: `oklch()`, or `color-mix()` of one with another or with `transparent`.
 * @param {string} value
 * @param {Record<string, string>} tokens
 * @returns {number[]}
 */
export function colour(value, tokens) {
  const token = /^var\(--([\w-]+)\)$/.exec(value);
  if (token) return colour(tokens[token[1]], tokens);
  const mix = /^color-mix\(in oklab, (.+) ([\d.]+)%, (.+)\)$/.exec(value);
  if (mix) {
    const [first, share] = [colour(mix[1], tokens), Number(mix[2]) / 100];
    if (mix[3] === "transparent") return [...first.slice(0, 3), first[3] * share];
    return colour(mix[3], tokens).map((part, index) => part + (first[index] - part) * share);
  }
  const [, l, c, h, alpha = "100"] = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+)%)?\)$/.exec(value) ?? [];
  if (l === undefined) throw new Error(`Not a colour these scripts can read: ${value}`);
  const angle = (Number(h) * Math.PI) / 180;
  return [Number(l), Number(c) * Math.cos(angle), Number(c) * Math.sin(angle), Number(alpha) / 100];
}
