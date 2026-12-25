"use client";

import { useState } from "react";
import type { AgentTone } from "./agent-mark";
import { classes } from "./shared";

/**
 * The words of a piece at work, which breathe while it works (`shimmer`). When the label changes, a word that is new fades
 * in and a word that was already in its place does not move. The status around it stays the same element, so a screen reader
 * hears each label once.
 */
export function WorkLabel({ children, shimmer, tone = "light", className }: { children: string; shimmer: boolean; tone?: AgentTone; className?: string }) {
  const [label, setLabel] = useState({ now: children, before: children });
  if (label.now !== children) setLabel({ now: children, before: label.now });
  const before = label.before.split(" ");
  return (
    <span className={classes(className, shimmer && "fui-shimmer-text")} data-tone={shimmer && tone === "light" ? "light" : undefined}>
      {label.before === children
        ? children
        : children.split(" ").map((word, index) => {
            const text = index > 0 ? ` ${word}` : word;
            return word === before[index] ? text : (
              <span className="fui-work-word" key={`${index} ${word}`}>
                {text}
              </span>
            );
          })}
    </span>
  );
}
