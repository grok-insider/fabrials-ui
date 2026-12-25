"use client";
// Origin: the dictation pill of Timbre (Fabrials).

import { useLayoutEffect, useState, type ComponentProps } from "react";
import { wholeScript, writeScript } from "./live-text-logic";

export type LiveTextProps = Omit<ComponentProps<"span">, "children"> & {
  /** All of the text so far, each time it changes. A version may correct words that are already there. */
  text: string;
  /** This is the last version: whatever is still coming in is there at once. */
  done?: boolean;
};

/**
 * A text as it is being said or written. A word that is on screen never moves and never fades again; only what is new comes in,
 * word by word, over the time the next version takes to come. It is plain inline text: it wraps, copies and orders as the
 * paragraph around it does. It is not a live region, or a screen reader would hear every correction: announce the final text
 * where it lands.
 */
export function LiveText({ text, done = false, ...props }: LiveTextProps) {
  const [script, setScript] = useState(() => wholeScript(text));
  // The clock is read as a version arrives, before it is painted: a render has no time of its own.
  useLayoutEffect(() => {
    const now = performance.now();
    setScript((last) => writeScript(last, text, now, done));
  }, [done, text]);
  return (
    <span data-slot="live-text" {...props}>
      {script.pieces.map(({ id, text: words, delay }) =>
        delay === null ? (
          <span key={id}>{words}</span>
        ) : (
          <span className="fui-live-word" key={id} style={{ animationDelay: `${delay}ms` }}>
            {words}
          </span>
        ),
      )}
    </span>
  );
}
