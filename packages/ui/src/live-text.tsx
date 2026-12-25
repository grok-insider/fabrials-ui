"use client";
// Origin: the dictation pill of Timbre (Fabrials).

import { useLayoutEffect, useState, type ComponentProps } from "react";
import { wholeScript, writeScript } from "./live-text-logic";
import { classes } from "./shared";

export type LiveTextProps = Omit<ComponentProps<"span">, "children"> & {
  /** All of the text so far, each time it changes. A version may correct words that are already there. */
  text: string;
  /** How many of its first characters will not change any more, such as `committed.length`. The words after them are quieter until they settle. Without it, all of them are settled. */
  settled?: number;
  /** This is the last version: whatever is still coming in is there at once, and all of it is settled. */
  done?: boolean;
};

/**
 * A text as it is being said or written. A word that is on screen never moves and never fades again; only what is new comes in,
 * word by word, over the time the next version takes to come. With `settled`, a word that can still be corrected is quieter, and
 * takes its ink where it stands once it is sure. It is plain inline text: it wraps, copies and orders as the paragraph around it
 * does. It is not a live region, or a screen reader would hear every correction: announce the final text where it lands.
 */
export function LiveText({ text, settled, done = false, ...props }: LiveTextProps) {
  const [script, setScript] = useState(() => wholeScript(text, done ? undefined : settled));
  // The clock is read as a version arrives, before it is painted: a render has no time of its own.
  useLayoutEffect(() => {
    const now = performance.now();
    setScript((last) => writeScript(last, text, now, done, settled));
  }, [done, settled, text]);
  return (
    <span data-slot="live-text" {...props}>
      {script.pieces.map(({ id, text: words, delay, ink }) => (
        <span
          className={classes(delay !== null && "fui-live-word", ink === "draft" && "fui-live-draft", ink === "settled" && "fui-live-settled") || undefined}
          key={id}
          style={delay === null ? undefined : { animationDelay: `${delay}ms` }}
        >
          {words}
        </span>
      ))}
    </span>
  );
}
