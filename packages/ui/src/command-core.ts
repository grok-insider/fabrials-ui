/*!
 * Adapted from cmdk 1.1.1, https://github.com/pacocoursey/cmdk (MIT). Its scores come from command-score,
 * https://github.com/superhuman/command-score (MIT, Conrad Irwin).
 *
 * Copyright (c) 2022 Paco Coursey
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
 * persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
 * Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
 * WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

// What a Command knows: the rows that match what is typed, their order, and the one row the keys are on while the focus
// stays in the input. The rows are arbitrary children, so the order lives in the page: it is read from it and written to it.
import type { KeyboardEvent } from "react";
import { isControlTarget } from "./hotkeys";

// ------------------------------------------------------------------------------------------------------------- Scores

const UNFINISHED = 0.99; // the row goes on after the last letter typed
const WORD = 0.9; // a jump to the start of a word
const PART = 0.8; // a jump to what follows a slash, a dot, a bracket
const JUMP = 0.17; // a jump into the middle of a word
const SWAP = 0.1; // two letters in the wrong order, or one typed twice
const SKIPPED = 0.999; // each word or letter jumped over
const CASE = 0.9999; // a capital for a small letter, a letter without its accent, or the reverse

const SPACE = /[\s-]/;
const MARK = /[\\/_+.#"@[({&]/;

const ACCENTS = /[\u0300-\u036f]/g;

/** One sign for each letter, so that a place in the text is the same place in what is compared. */
const whole = (text: string) => text.normalize("NFC").replace(ACCENTS, "");
/** What is compared: small letters without their accents, and a space for a hyphen. */
const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(ACCENTS, "").normalize("NFC").replace(/[\s-]/g, " ");

/**
 * How well a row answers what is typed: 1 is the row itself, 0 is no match. The letters have to appear in order, and one
 * that starts a word is worth far more than one in the middle of it.
 */
export function commandScore(value: string, search: string, keywords: readonly string[] = []) {
  const text = whole([value, ...keywords].join(" "));
  const letters = plain(text);
  const asked = whole(search);
  const typed = plain(search);
  const known = new Map<number, number>();

  /** The best score of what is typed from its letter `index` on, in the text from `start` on. */
  const best = (start: number, index: number): number => {
    if (index === typed.length) return start === text.length ? 1 : UNFINISHED;
    const key = start * (typed.length + 1) + index;
    const seen = known.get(key);
    if (seen !== undefined) return seen;
    const letter = typed[index]!;
    const next = typed[index + 1];
    let high = 0;
    for (let at = letters.indexOf(letter, start); at >= 0; at = letters.indexOf(letter, at + 1)) {
      let score = best(at + 1, index + 1);
      if (score > high) {
        if (at !== start) {
          const before = text[at - 1]!;
          const edge = MARK.test(before) ? MARK : SPACE.test(before) ? SPACE : null;
          score *= edge === MARK ? PART : edge ? WORD : JUMP;
          // The words before the first match cost nothing; the ones between two matches do.
          if (start > 0) score *= SKIPPED ** (edge ? text.slice(start, at - 1).split(edge).length - 1 : at - start);
        }
        if (text[at] !== asked[index]) score *= CASE;
      }
      const before = letters[at - 1];
      if ((score < SWAP && before === next) || (next === letter && before !== letter)) score = Math.max(score, best(at + 1, index + 2) * SWAP);
      high = Math.max(high, score);
    }
    known.set(key, high);
    return high;
  };
  return best(0, 0);
}

// ------------------------------------------------------------------------------------------------------------ Palette

export type CommandFilter = (value: string, search: string, keywords?: string[]) => number;

export type PaletteOptions = {
  value?: string;
  onValueChange?: (value: string) => void;
  filter?: CommandFilter;
  shouldFilter?: boolean;
  loop?: boolean;
  disablePointerSelection?: boolean;
};

type Row = { value: string; keywords: string[]; group?: string; forced: boolean; score?: number };

const ROW = "[cmdk-item]";
const OPEN = `${ROW}:not([data-disabled="true"])`;
const groupOf = (row: Element | undefined) => row?.closest("[cmdk-group]");

/** The first row of the group before or after the one the keys are on. The rows of no group count as one. */
function nextGroup(rows: HTMLElement[], at: number, step: number) {
  const heads = rows.filter((row, index) => index === 0 || groupOf(row) !== groupOf(rows[index - 1]));
  return heads[heads.filter((head) => rows.indexOf(head) <= at).length - 1 + step];
}

function reveal(row: Element) {
  const group = groupOf(row);
  // The heading comes into view with the first row that can be run under it.
  if (group?.querySelector(OPEN) === row) group.firstElementChild!.scrollIntoView({ block: "nearest" });
  row.scrollIntoView({ block: "nearest" });
}

/** In the middle of the list, which alone moves: a page does not jump to a list that is further down it. */
function centre(row: HTMLElement) {
  const list = row.closest("[cmdk-list]")!;
  list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - row.offsetHeight) / 2;
}

export type Palette = ReturnType<typeof createPalette>;

export function createPalette({ defaultValue = "", ...first }: PaletteOptions & { defaultValue?: string }) {
  let options: PaletteOptions = first;
  const rows = new Map<string, Row>();
  const listeners = new Set<() => void>();
  /** What the rows and the groups are in. */
  const list: { current: HTMLDivElement | null } = { current: null };
  /** The children of a list while it is sorted, in the order the page gave them. */
  const given = new WeakMap<Element, Set<Element>>();
  let search = "";
  let current = (first.value ?? defaultValue).trim();
  let settled = false;
  /** The rows have changed and are not in order yet; how often they have. */
  let stale = true;
  let changes = 0;
  /** Something was typed and nobody has moved the keys since: they stay on the first row, whichever it comes to be. */
  let leading = false;
  let typed = false;
  /** The row the keys were on is gone. */
  let lost = false;

  const tell = () => listeners.forEach((listener) => listener());
  const change = () => {
    stale = true;
    changes += 1;
    tell();
  };

  const filtering = () => search !== "" && options.shouldFilter !== false;
  const score = (row: Row) => (row.score ??= row.value ? (options.filter ?? commandScore)(row.value, search, row.keywords) : 0);
  const matches = (row: Row | undefined) => !row || row.forced || !filtering() || score(row) > 0;
  const some = (test: (row: Row) => boolean) => {
    for (const row of rows.values()) if (matches(row) && test(row)) return true;
    return false;
  };
  /** The id of the row the keys are on. */
  const active = () => {
    if (current) for (const [id, row] of rows) if (row.value === current && matches(row)) return id;
  };
  const enabled = () => [...(list.current?.querySelectorAll<HTMLElement>(OPEN) ?? [])].filter((row) => matches(rows.get(row.id)));

  const go = (value = "") => {
    if (value === current) return;
    options.onValueChange?.(value);
    if (options.value !== undefined && options.onValueChange) return;
    current = value;
    tell();
  };
  /** A person puts the keys on a row. */
  const select = (id: string) => {
    leading = false;
    go(rows.get(id)?.value);
  };

  /** The children as the page gave them: one that React has put in since then goes before the one it was put in front of. */
  const inOrder = (box: Element) => {
    const known = given.get(box);
    if (!known) return [...box.children];
    const places = new Map<Element, Element[]>();
    let fresh: Element[] = [];
    for (const child of box.children) {
      fresh.push(child);
      if (!known.has(child)) continue;
      places.set(child, fresh);
      fresh = [];
    }
    return [...[...known].flatMap((child) => places.get(child) ?? []), ...fresh];
  };

  /** The best match first. What has no score, a rule or a row that is always there, keeps its place. */
  const arrange = (box: Element) => {
    const children = inOrder(box);
    const best = new Map<Element, number>();
    for (const child of filtering() ? children : []) {
      for (const { id } of child.matches(ROW) ? [child] : child.querySelectorAll(ROW)) {
        const row = rows.get(id);
        if (row && !row.forced) best.set(child, Math.max(score(row), best.get(child) ?? 0));
      }
    }
    const ranked = children.filter((child) => best.has(child)).sort((a, b) => best.get(b)! - best.get(a)!);
    let rank = 0;
    let at = box.firstElementChild;
    for (const child of children) {
      const next = best.has(child) ? ranked[rank++]! : child;
      if (next === at) at = at.nextElementSibling;
      else box.insertBefore(next, at);
    }
    if (filtering()) given.set(box, new Set(children));
    else given.delete(box);
  };

  return {
    list,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    search: () => search,
    changes: () => changes,
    active,
    value: (id: string) => rows.get(id)?.value,
    look: (id: string) => {
      const row = rows.get(id);
      return !matches(row) ? "out" : current && row?.value === current ? "active" : "in";
    },
    holds: (group: string) => !filtering() || some((row) => row.group === group),
    /** No row matches. One that is always there may still stand in the list. */
    empty: () => settled && !some((row) => !row.forced),
    /** There is no row at all. */
    bare: () => settled && !some(() => true),

    type(next: string) {
      if (next === search) return;
      search = next;
      for (const row of rows.values()) row.score = undefined;
      typed = leading = true;
      change();
    },
    put(id: string, row: Row) {
      const before = rows.get(id);
      if (before && before.value === row.value && before.forced === row.forced && before.keywords.join() === row.keywords.join()) return;
      rows.set(id, row);
      // The keys stay on a row whose words change.
      if (current && before?.value === current) go(row.value);
      if (!stale) change();
    },
    drop(id: string) {
      if (rows.get(id)?.value === current) lost = true;
      rows.delete(id);
      if (!stale) change();
    },
    select,
    point(id: string) {
      if (!options.disablePointerSelection) select(id);
    },

    /** After a commit: what the Command was given, the rows in order, and the keys on one of them. */
    settle(next: PaletteOptions) {
      const { value, shouldFilter } = options;
      options = next;
      const moved = next.value !== undefined && next.value !== value;
      if (moved) current = next.value!.trim();
      // The rows this brings back are not on the page yet. They are put in order when they are.
      if (next.shouldFilter !== shouldFilter) return change();
      if (!stale && !moved) return;
      stale = false;
      const box = list.current;
      if (box) for (const each of [box, ...box.querySelectorAll("[cmdk-group-items]")]) if (filtering() || given.has(each)) arrange(each);
      const open = enabled();
      const here = active();
      const row = open.find(({ id }) => id === here);
      if (typed && open[0]) reveal(open[0]);
      else if (!settled && row) centre(row);
      if (leading || !current || (lost && !here)) go(open[0] && rows.get(open[0].id)?.value);
      settled = true;
      typed = lost = false;
      tell();
    },

    press(event: KeyboardEvent<HTMLElement>) {
      // The Enter that ends a word of an input method is not ours, nor is that of a button among the rows.
      if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (event.key === "Enter" && isControlTarget(event.target)) return;
      const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
      const first = (event.key === "Home" && !event.shiftKey) || (step < 0 && event.metaKey);
      const last = (event.key === "End" && !event.shiftKey) || (step > 0 && event.metaKey);
      if (event.key !== "Enter" && !step && !first && !last) return;
      event.preventDefault();
      const open = enabled();
      const here = active();
      const at = open.findIndex(({ id }) => id === here);
      if (event.key === "Enter") return open[at]?.click();
      const next = () => (event.altKey && nextGroup(open, at, step)) || open[at + step] || (options.loop ? open.at(step > 0 ? 0 : -1) : undefined);
      const to = first ? open[0] : last ? open.at(-1) : next();
      if (!to) return;
      // The row is named by the input, or by the list where there is none, so the focus has to be there for it to be heard.
      const root = event.currentTarget;
      if (event.target === root) (root.querySelector<HTMLElement>("[cmdk-input]") ?? root.querySelector<HTMLElement>("[cmdk-list]"))?.focus();
      select(to.id);
      reveal(to);
    },
  };
}
