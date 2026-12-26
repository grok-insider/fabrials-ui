import { readFileSync } from "node:fs";

const cache = new Map<string, string>();

/**
 * A package's stylesheet as it ships: the families of `src/styles/`, concatenated in the
 * order of `src/styles/order.json`. That text is what `dist/styles.css` carries, so a
 * test that reads it sees the same rules in the same order as a product.
 */
function concatenate(packageName: string): string {
  const cached = cache.get(packageName);
  if (cached !== undefined) return cached;
  const directory = new URL(`../../packages/${packageName}/src/styles/`, import.meta.url);
  const order = JSON.parse(readFileSync(new URL("order.json", directory), "utf8")) as string[];
  const text = order.map((file) => readFileSync(new URL(file, directory), "utf8")).join("");
  cache.set(packageName, text);
  return text;
}

export const uiStyles = () => concatenate("ui");
export const aiStyles = () => concatenate("ai-ui");

/** One family of a package's stylesheet: `family("ui", "button")` is `packages/ui/src/styles/button.css`. */
export const family = (packageName: "ui" | "ai-ui", name: string) =>
  readFileSync(new URL(`../../packages/${packageName}/src/styles/${name}.css`, import.meta.url), "utf8");

/** A colour written out, or a picture in a `url()`, which cannot read a token either. */
export const LITERAL_COLOUR = /(?:#|%23)[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|data:image/i;

export type StyleRule = {
  /** The selectors of the rule's list, whitespace collapsed. A nested rule carries its parent's selector in front. */
  selectors: string[];
  /** The at-rules around it, outermost first; `@layer` is left out, since everything is in one. */
  at: string[];
  declarations: [property: string, value: string][];
};

/** Splits a selector list on the commas that are not inside brackets or a string. */
export function selectorList(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let current = "";
  for (const char of text) {
    if (quote) quote = char === quote ? "" : quote;
    else if (char === '"' || char === "'") quote = char;
    else if (char === "(" || char === "[") depth += 1;
    else if (char === ")" || char === "]") depth -= 1;
    if (char === "," && depth === 0 && !quote) {
      parts.push(current);
      current = "";
    } else current += char;
  }
  return [...parts, current].map(oneLine).filter(Boolean);
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").trim();

const parsed = new Map<string, StyleRule[]>();

/** Every style rule of a sheet, in order. Keyframes, `@property` and `@font-face` are not style rules. */
export function styleRules(css: string): StyleRule[] {
  const known = parsed.get(css);
  if (known) return known;
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const found: StyleRule[] = [];
  const stack: { kind: "rule" | "at" | "skip"; head: string; rule?: StyleRule }[] = [];
  let buffer = "";
  let quote = "";
  let brackets = 0;
  const declare = () => {
    const rule = stack.at(-1)?.rule;
    const colon = buffer.indexOf(":");
    if (rule && colon > 0) rule.declarations.push([buffer.slice(0, colon).trim(), oneLine(buffer.slice(colon + 1))]);
    buffer = "";
  };
  for (const char of text) {
    if (quote) {
      buffer += char;
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      quote = char;
      buffer += char;
    } else if (char === "(" || char === ")") {
      brackets += char === "(" ? 1 : -1;
      buffer += char;
    } else if (char === "{") {
      const head = oneLine(buffer);
      buffer = "";
      const skipped = stack.at(-1)?.kind === "skip" || /^@(?:-webkit-)?(?:keyframes|property|font-face)\b/.test(head);
      if (skipped) stack.push({ kind: "skip", head });
      else {
        const outer = stack.findLast((level) => level.kind === "rule")?.rule;
        const at = [...stack.filter((level) => level.kind === "at").map((level) => level.head), ...(head.startsWith("@") ? [head] : [])].filter((name) => !name.startsWith("@layer"));
        if (!head.startsWith("@")) {
          const selectors = selectorList(head);
          const rule: StyleRule = { selectors: outer ? outer.selectors.flatMap((parent) => selectors.map((own) => (own.includes("&") ? own.replaceAll("&", parent) : `${parent} ${own}`))) : selectors, at, declarations: [] };
          found.push(rule);
          stack.push({ kind: "rule", head, rule });
        } else if (outer) {
          // Declarations written straight inside an at-rule that is nested in a rule belong to that rule, under the at-rule.
          const rule: StyleRule = { selectors: outer.selectors, at, declarations: [] };
          found.push(rule);
          stack.push({ kind: "at", head, rule });
        } else stack.push({ kind: "at", head });
      }
    } else if (char === "}") {
      declare();
      stack.pop();
    } else if (char === ";" && brackets === 0) declare();
    else buffer += char;
  }
  parsed.set(css, found);
  return found;
}

/** What each `@keyframes` of a sheet changes, by its name. */
export function keyframes(css: string): Map<string, string[]> {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return new Map(
    [...text.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)/g)].map(([, name, steps]) => [name!, [...new Set([...steps!.matchAll(/([\w-]+)\s*:/g)].map(([, property]) => property!))]]),
  );
}

/** What stands between the spaces and the combinators that are not inside brackets: the elements of a selector, of which the last is the one the rule is for, or the values of a shorthand. */
export function partsOf(text: string): string[] {
  const parts = [""];
  let depth = 0;
  for (const char of text) {
    if (char === "(" || char === "[") depth += 1;
    if (char === ")" || char === "]") depth -= 1;
    if (depth === 0 && /[\s>+~]/.test(char)) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.filter(Boolean);
}

/** Whether an at-rule is this query. The query is written in full; its at-keyword may be left out. */
const isQuery = (at: string, query: string) => at === query || at.replace(/^@(?:media|container|supports) /, "") === query;

/** Whether a rule stands directly inside these queries, outermost first, and in no other. */
export const standsIn = (rule: StyleRule, queries: string[]) => rule.at.length === queries.length && rule.at.every((at, depth) => isQuery(at, queries[depth]!));

const sheetHas = (css: string, queries: string[]) => styleRules(css).some((rule) => standsIn(rule, queries));

/**
 * What a sheet gives a selector, written the way the sheet writes it: `declared(ui, ".fui-button")` is what the rules outside every
 * query set, `declared(ui, ".fui-button", "(forced-colors: active)")` what the rules inside that query set, and two queries are a rule
 * inside both. A narrower query is another query. Later rules win, as in the cascade, so a test says what a component gets and not
 * where the line stands: a value that a rule outside the query, or inside one of two, sets again, later or with `!important`, comes
 * back as that rule has it. Properties go by their names, so a shorthand says nothing about its longhands. An empty answer means that
 * nothing is declared there. A selector or a query that the sheet does not have is an error.
 */
export function declared(css: string, selector: string, ...context: string[]): Record<string, string> {
  const wanted = oneLine(selector);
  const queries = context.filter(Boolean);
  const rules = styleRules(css).filter((rule) => rule.selectors.includes(wanted));
  if (!rules.length) throw new Error(`the sheet has no rule for ${wanted}`);
  if (!sheetHas(css, queries)) throw new Error(`the sheet has no rule directly inside ${queries.join(" ")}`);
  const result: Record<string, string> = {};
  const set = new Set<string>();
  for (const rule of rules) {
    const inside = standsIn(rule, queries);
    if (!rule.at.every((at) => queries.some((query) => isQuery(at, query)))) continue;
    for (const [property, value] of rule.declarations) {
      if (inside) set.add(property);
      if (!result[property]?.endsWith("!important") || value.endsWith("!important")) result[property] = value;
    }
  }
  return Object.fromEntries(Object.entries(result).filter(([property]) => set.has(property)));
}
