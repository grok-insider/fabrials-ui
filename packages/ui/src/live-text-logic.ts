// A text that is still being said: which words stay, which are new and when each new one comes in. Pure, so all of it is tested.
// Origin: the dictation pill of Timbre (Fabrials), whose rule is that a word already on screen never moves again.
import { segmenter } from "./intl";

/** How long a word takes to fade in: the time of `.fui-live-word` in the stylesheet. */
export const LIVE_FADE_MS = 130;
/** Nothing waits longer than this for its turn, however slowly the versions come. */
export const LIVE_HOLD_MS = 220;
/** The usual time between two versions: where it starts, and how far a fast one and a slow one can pull it. */
const GAP_MS = 250;
const GAP_MIN_MS = 80;
const GAP_MAX_MS = 600;
/** The most pieces a version brings, and how many old ones become one. */
const PIECES = 64;
/** The most pairs of words worth comparing (a millisecond or two). Past them, what changed comes in as new. */
const PAIRS = 250_000;

export type LivePiece = {
  /** The key of its element. It stays while the piece is on screen, so its fade never starts again. */
  id: number;
  text: string;
  /** When its fade begins, on the caller's clock. */
  born: number;
  /** How long its fade waits from the moment its element is made. Null once it is in. */
  delay: number | null;
  /** `draft` while its words can still change, `settled` once they no longer do. Words that were never a draft have none. */
  ink?: "draft" | "settled";
};

export type LiveScript = {
  text: string;
  /** What to draw. Joined, the pieces are `text`, spaces included. */
  pieces: readonly LivePiece[];
  /** How many of the first pieces are a stretch of old words in one, which is not written again. */
  folded: number;
  gap: number;
  heard: number | null;
  next: number;
};

/** A text that is there at once: the first render, on the server too. */
export function wholeScript(text: string, settled?: number): LiveScript {
  const pieces = text ? [{ id: 0, text, born: Number.NEGATIVE_INFINITY, delay: null }] : [];
  return settle({ text, pieces, folded: pieces.length, gap: GAP_MS, heard: null, next: 1 }, 0, settled);
}

const graphemes = (text: string) => segmenter(undefined, "grapheme").segment(text);

/** The scripts that put no space between their words. */
const UNSPACED = String.raw`\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}\p{scx=Tibetan}`;
const RUN = new RegExp(String.raw`\s*[^\s${UNSPACED}]+|[${UNSPACED}][${UNSPACED}\p{M}]*|\s+`, "gu");
const STARTS_UNSPACED = new RegExp(`^[${UNSPACED}]`, "u");

/** A text cut into what comes in by itself: a word with the space before it, or each written character where words have no spaces. */
export function liveTokens(text: string): string[] {
  return (text.match(RUN) ?? []).flatMap((run) => (STARTS_UNSPACED.test(run) ? Array.from(graphemes(run), (part) => part.segment) : [run]));
}

/** Whether a cut at `at` would part a written character: a letter from its accent, a family of joined emoji. */
const parts = (text: string, at: number) => at > 0 && at < text.length && graphemes(text).containing(at)!.index !== at;

/** How long a start two words share. 0 when it is only the space before them. */
export function sharedStart(before: string, after: string): number {
  let at = 0;
  while (at < before.length && before[at] === after[at]) at += 1;
  if (!before.slice(0, at).trim()) return 0;
  while (parts(before, at) || parts(after, at)) at -= 1;
  return at;
}

const INSIDE = new RegExp(String.raw`[^\s${UNSPACED}]`, "u");

/** Where the last word that is settled whole ends. The space after it belongs to the next one. */
function settledEnd(text: string, settled: number): number {
  let end = Math.max(0, Math.min(settled, text.length));
  if (end === text.length) return end;
  const inWord = () => INSIDE.test(text[end - 1]!) && INSIDE.test(text[end]!);
  while (end > 0 && (/\s/.test(text[end - 1]!) || inWord() || parts(text, end))) end -= 1;
  return end;
}

/** Marks what is settled. A word is a draft until all of it is, so none has two inks, and a piece of many words is cut where the settled ones end. */
function settle(script: LiveScript, now: number, settled = script.text.length): LiveScript {
  const end = settledEnd(script.text, settled);
  let { next, folded } = script;
  let changed = false;
  let at = 0;
  const pieces: LivePiece[] = [];
  const mark = (piece: LivePiece, draft: boolean) => {
    const ink = draft ? "draft" : piece.ink && "settled";
    changed ||= ink !== piece.ink;
    pieces.push(ink === piece.ink ? piece : { ...piece, ink });
  };
  for (const piece of script.pieces) {
    const room = end - at;
    at += piece.text.length;
    if (room <= 0 || at <= end) {
      mark(piece, room <= 0);
      continue;
    }
    // Its settled words keep the element, and what is cut from them goes on with its fade in a new one.
    folded = Math.min(folded, pieces.length);
    mark({ ...piece, text: piece.text.slice(0, room) }, false);
    mark({ ...piece, id: next++, text: piece.text.slice(room), delay: piece.delay === null ? null : piece.born - now }, true);
    changed = true;
  }
  return changed ? { ...script, pieces, folded, next } : script;
}

/** Old words need no elements of their own: a long text would carry thousands. Those of one ink become one. */
function fold(script: LiveScript): LiveScript {
  const { folded, pieces } = script;
  if (pieces.length - folded < 2 * PIECES) return script;
  const first = pieces[folded]!;
  let end = folded;
  while (end < folded + PIECES && pieces[end]!.delay === null && (pieces[end]!.ink === "draft") === (first.ink === "draft")) end += 1;
  if (end === folded) return script;
  const text = pieces.slice(folded, end).map((piece) => piece.text).join("");
  return { ...script, pieces: [...pieces.slice(0, folded), { ...first, text }, ...pieces.slice(end)], folded: folded + 1 };
}

/** For each new word the place of the old one that stays as it, or -1: the most words that can stay without changing places. */
export function matchWords(before: readonly string[], after: readonly string[]): number[] {
  const mates = after.map(() => -1);
  let head = 0;
  while (head < before.length && head < after.length && before[head] === after[head]) mates[head] = head++;
  let [i, j] = [before.length, after.length];
  while (i > head && j > head && before[i - 1] === after[j - 1]) mates[--j] = --i;
  const [rows, columns] = [i - head, j - head];
  if (rows === 0 || columns === 0 || rows * columns > PAIRS) return mates;
  const wide = columns + 1;
  const best = new Uint16Array((rows + 1) * wide);
  const same = (row: number, column: number) => before[head + row] === after[head + column];
  for (let row = rows - 1; row >= 0; row -= 1)
    for (let column = columns - 1; column >= 0; column -= 1) {
      const cell = row * wide + column;
      best[cell] = same(row, column) ? best[cell + wide + 1]! + 1 : Math.max(best[cell + wide]!, best[cell + 1]!);
    }
  for (let row = 0, column = 0; row < rows && column < columns; ) {
    const cell = row * wide + column;
    if (same(row, column)) mates[head + column++] = head + row++;
    else if (best[cell + wide]! >= best[cell + 1]!) row += 1;
    else column += 1;
  }
  return mates;
}

/**
 * The next version of a text. What is the same keeps its pieces, a word whose ending changed keeps its start, and the rest is new:
 * it comes in over the time a version usually takes to arrive, so the text flows instead of landing in blocks. With `whole`
 * nothing is left to come in or to settle.
 */
export function writeScript(script: LiveScript, text: string, now: number, whole = false, settled?: number): LiveScript {
  const old = script.pieces;
  const sure = whole ? text.length : settled;
  if (text === script.text && !(whole && old.some((piece) => piece.delay !== null))) return settle(script, now, sure);
  let { next } = script;

  // Most versions only go on from the last one: the pieces the text still starts with are kept without a look inside.
  let kept = 0;
  let at = 0;
  while (kept < old.length && text.startsWith(old[kept]!.text, at)) at += old[kept++]!.text.length;
  while (parts(text, at)) at -= old[--kept]!.text.length;
  const pieces = old.slice(0, kept);

  const rest = old.slice(kept);
  const before = liveTokens(rest.map((piece) => piece.text).join(""));
  const after = liveTokens(text.slice(at));
  const mates = matchWords(before, after);
  const places = [0];
  for (const word of before) places.push(places.at(-1)! + word.length);

  /** The old pieces between two places of what is left of the old text. A piece cut in two is two elements, and the second goes on with its fade. */
  const keep = (from: number, to: number) => {
    let start = 0;
    for (const piece of rest) {
      const cut = piece.text.slice(Math.max(0, from - start), Math.max(0, to - start));
      if (cut === piece.text) pieces.push(piece);
      else if (cut && from <= start) pieces.push({ ...piece, text: cut });
      else if (cut) pieces.push({ ...piece, text: cut, id: next++, delay: piece.delay === null ? null : piece.born - now });
      start += piece.text.length;
    }
  };

  // A page that comes at once does not make an element for each of its words, nor for the start of one.
  const each = Math.ceil(mates.filter((mate) => mate < 0).length / PIECES);
  let words = 0;
  const bring = (word: string) => {
    const last = pieces.at(-1);
    if (last?.born === Number.POSITIVE_INFINITY && words < each) {
      last.text += word;
      words += 1;
    } else {
      pieces.push({ id: next++, text: word, born: Number.POSITIVE_INFINITY, delay: 0 });
      words = 1;
    }
  };

  for (let index = 0, word = 0; index < after.length; ) {
    let end = index;
    while (end < after.length && mates[end]! < 0) end += 1;
    const stays = mates[end] ?? before.length;
    for (; index < end; index += 1) {
      const start = each === 1 && word < stays ? sharedStart(before[word]!, after[index]!) : 0;
      if (start > 0) keep(places[word]!, places[word++]! + start);
      if (start < after[index]!.length) bring(after[index]!.slice(start));
    }
    for (word = stays; index < after.length && mates[index] === word; index += 1) word += 1;
    keep(places[stays]!, places[word]!);
  }

  // The new words share the time until the next version by their length, and one that follows a word still waiting waits for it.
  const gap = script.heard === null ? script.gap : script.gap + (Math.min(GAP_MAX_MS, Math.max(GAP_MIN_MS, now - script.heard)) - script.gap) * 0.35;
  const fresh = pieces.filter((piece) => piece.born === Number.POSITIVE_INFINITY).map((piece) => piece.text.length);
  const letters = fresh.reduce((sum, length) => sum + length, 0);
  const pace = Math.min(gap / letters, LIVE_HOLD_MS / Math.max(1, letters - (fresh.at(-1) ?? 0)));
  let turn = 0;
  let written = 0;
  const placed = pieces.map((piece) => {
    if (piece.delay === null) return piece;
    if (whole || now - piece.born >= LIVE_FADE_MS) return { ...piece, delay: null };
    if (piece.born === Number.POSITIVE_INFINITY) {
      turn = Math.min(LIVE_HOLD_MS, Math.max(turn, Math.round(pace * written)));
      written += piece.text.length;
      return { ...piece, born: now + turn, delay: turn };
    }
    turn = Math.max(turn, piece.born - now);
    return piece;
  });

  return fold(settle({ text, pieces: placed, folded: Math.min(script.folded, kept), gap, heard: now, next }, now, sure));
}
