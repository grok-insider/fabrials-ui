/** One thing the search can find. Written once, at build time, by app/search.json; read in the browser. */
export interface SearchEntry {
  title: string;
  href: string;
  /** Where it is: the group of a component, or the guide a section belongs to. */
  place: string;
  /** Exports and props, and what the piece is called elsewhere. */
  names?: string[];
  text: string;
}

export interface SearchResult extends SearchEntry {
  /** The name or the sentence that matched, when the title alone does not say why it is here. */
  quote?: string;
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The words somebody typed. */
export const terms = (query: string) => fold(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Whether a word begins here: after a space or a sign, or at a capital inside a name (the Footer of DialogFooter). */
const begins = (text: string, at: number) =>
  at === 0 ||
  !/[\p{L}\p{N}]/u.test(text[at - 1]!) ||
  /^(?:[\p{Ll}\p{N}]\p{Lu}|\p{Lu}\p{Lu}\p{Ll})/u.test(text.slice(at - 1, at + 2));

/** Where a word of the text begins with the term, or -1. */
const wordAt = (text: string, term: string) => {
  const folded = fold(text);
  for (let at = folded.indexOf(term); at >= 0; at = folded.indexOf(term, at + 1)) if (begins(text, at)) return at;
  return -1;
};

/** The text around a place: from the beginning of its sentence when that is near, so that the word is in sight on a phone. */
function around(text: string, at: number) {
  const sentence = text.lastIndexOf(". ", at) + 1;
  const start = at - sentence <= 32 ? sentence : text.indexOf(" ", at - 32);
  const end = start + 160 < text.length ? text.lastIndexOf(" ", start + 160) : text.length;
  return `${start === sentence ? "" : "…"}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

/** One letter missing, added, changed or swapped with the next. */
function nearly(typed: string, known: string) {
  let same = 0;
  while (same < typed.length && typed[same] === known[same]) same += 1;
  const rest = (text: string, skipped: number) => text.slice(same + skipped);
  return (
    rest(typed, 1) === rest(known, 0) ||
    rest(typed, 0) === rest(known, 1) ||
    rest(typed, 1) === rest(known, 1) ||
    (typed[same] === known[same + 1] && typed[same + 1] === known[same] && rest(typed, 2) === rest(known, 2))
  );
}

function rank(words: string[], entries: SearchEntry[]): SearchResult[] {
  const whole = words.join(" ");
  const phrase = new RegExp(`(?<![\\p{L}\\p{N}])${words.join("[^\\p{L}\\p{N}]+")}`, "u");
  const found: { score: number; result: SearchResult }[] = [];
  for (const entry of entries) {
    const title = fold(entry.title);
    const together = words.length > 1 ? fold(entry.text).search(phrase) : -1;
    let score = title === whole ? 100 : title.startsWith(whole) ? 40 : together >= 0 ? 15 : 0;
    let quote: string | undefined;
    const every = words.every((word) => {
      if (title.includes(word)) {
        score += wordAt(entry.title, word) >= 0 ? 20 : 7;
        return true;
      }
      const names = entry.names?.filter((name) => wordAt(name, word) >= 0) ?? [];
      const name = names.find((candidate) => fold(candidate) === word) ?? names[0];
      if (name) {
        score += fold(name) === word ? 16 : 6;
        quote ??= name;
        return true;
      }
      if (wordAt(entry.place, word) >= 0) {
        score += 4;
        return true;
      }
      const at = wordAt(entry.text, word);
      if (at < 0) return false;
      score += 1;
      quote ??= around(entry.text, together >= 0 ? together : at);
      return true;
    });
    if (every) found.push({ score, result: { ...entry, quote } });
  }
  return found.sort((a, b) => b.score - a.score || a.result.title.length - b.result.title.length).map(({ result }) => result);
}

/**
 * What matches every word of the query, best first: a title that says it, then a text that has the words together, then a name somebody
 * would import or pass, then a text. In a title the beginning of a word counts for more than its middle, and anywhere else only the
 * beginning counts. When nothing does, a word with one wrong letter is read as the word of a title it resembles.
 */
export function search(query: string, entries: SearchEntry[], limit = 20): SearchResult[] {
  const words = terms(query);
  if (!words.length) return [];
  let results = rank(words, entries);
  if (!results.length) {
    const known = [...new Set(entries.flatMap((entry) => terms(entry.title)))];
    const meant = words.map((word) => (word.length > 3 && known.find((title) => nearly(word, title))) || word);
    if (meant.some((word, at) => word !== words[at])) results = rank(meant, entries);
  }
  return results.slice(0, limit);
}
