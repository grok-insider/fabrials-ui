// What a field holds and where its caret stands after a key of the on-screen keyboard. Offsets are UTF-16 code units, as `selectionStart`
// and `selectionEnd` give them. No React and no DOM.

import { characterAt } from "./text-ranges";

export type CaretEdit = { value: string; caret: number };

/** The selection inside the text and the right way round; a field that has none takes the key at its end. */
function clampRange(value: string, selectionStart: number | null, selectionEnd: number | null) {
  const within = (offset: number | null, otherwise: number) => (offset == null ? otherwise : Math.min(Math.max(offset, 0), value.length));
  const start = within(selectionStart, value.length);
  const end = within(selectionEnd, start);
  return { from: Math.min(start, end), to: Math.max(start, end) };
}

/** Types `text` over the selection. The caret ends after it. */
export function insertAtCaret(value: string, selectionStart: number | null, selectionEnd: number | null, text: string): CaretEdit {
  const { from, to } = clampRange(value, selectionStart, selectionEnd);
  return { value: value.slice(0, from) + text + value.slice(to), caret: from + text.length };
}

/** Deletes the selection, or the whole character before the caret: a letter goes with its marks, so half of one is never left. */
export function backspaceAtCaret(value: string, selectionStart: number | null, selectionEnd: number | null): CaretEdit {
  const { from, to } = clampRange(value, selectionStart, selectionEnd);
  const { start, end } = from === to && from > 0 ? characterAt(value, from - 1) : { start: from, end: to };
  return { value: value.slice(0, start) + value.slice(end), caret: start };
}
