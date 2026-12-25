import * as defaults from "../../packages/ai-ui/src/accounts-labels";
import { es } from "../../stories/accounts-es";

// The words of the accounts family, for the tests that look for one that nobody translated: here, in the site's tests and in
// the visual ones.

/** What a markup shows and says: its text, and the attributes that a screen reader reads. Never an option's `value`, which is data. */
export function heard(html: string): string {
  const read = [...html.matchAll(/ (?:aria-label|aria-description|title|placeholder|alt)="([^"]*)"/g)].map((match) => match[1]);
  return [html.replace(/<[^>]*>/g, " "), ...read].join(" | ").replace(/\s+/g, " ");
}

const MARK = "\uE000";

/** What an object of words says: each text in it and, of a label that takes others, the parts that are its own. */
export function said(words: unknown): string[] {
  if (typeof words === "string") return [words];
  if (typeof words === "function") {
    const [full, bare] = [MARK, ""].map((given) => String(words(given, given, given))) as [string, string];
    // Without what it takes, a label may say something else: "Resets at 9:00", with no day in it.
    return [full, full.replaceAll(MARK, "") === bare ? "" : bare]
      .flatMap((text) => text.split(MARK))
      .map((part) => part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.…]+$/gu, ""))
      .filter(Boolean);
  }
  return words !== null && typeof words === "object" ? Object.values(words).flatMap(said) : [];
}

/** Whether these words are in a text, and not as a piece of longer ones: "Client" is not in "Cliente". */
export function has(text: string, words: string): boolean {
  const literal = words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, "u").test(text);
}

/** Our English in what a page in Spanish says. What both languages write the same, as "Tokens", is not. */
export function leftInEnglish(text: string): string[] {
  return Object.entries(es).flatMap(([piece, spanish]) => {
    const translated = new Set(said(spanish));
    return said(defaults[`${piece as keyof typeof es}Labels`])
      .filter((words) => words.length > 3 && !translated.has(words) && has(text, words))
      .map((words) => `${piece}: ${words}`);
  });
}
