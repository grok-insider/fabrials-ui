"use client";

import { useRef } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { classes } from "./shared";
import { useMeasured } from "./use-measured";

export type TruncatedTextProps = {
  /** The whole text, on one line: what does not fit ends in an ellipsis. */
  children: string;
  className?: string;
  /** Where the tooltip opens. `inline-start` and `inline-end` follow the writing direction (`start`, `end` in the house words). */
  side?: "top" | "right" | "bottom" | "left" | "inline-start" | "inline-end";
  /** The space between the text and the tooltip, in px. */
  sideOffset?: number;
  /** Which end of the text the tooltip lines up with. */
  align?: "start" | "center" | "end";
};

/** An ellipsis comes with the first pixel that does not fit. */
const isCut = (node: HTMLElement) => node.scrollWidth > node.clientWidth;

/** A line of text that is cut where its box ends. While it is cut a tooltip has the whole of it; one that fits is only text. */
export function TruncatedText({ children, className, side = "top", sideOffset = 6, align = "center" }: TruncatedTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const cut = useMeasured(ref, isCut);
  const line = { ref, className: classes("fui-truncated-text", className) };
  if (!cut) return <span {...line}>{children}</span>;
  return (
    <Tooltip disableHoverablePopup>
      <TooltipTrigger render={<span {...line} />}>{children}</TooltipTrigger>
      <TooltipContent className="fui-truncated-text-tooltip" side={side} sideOffset={sideOffset} align={align}>
        {children}
      </TooltipContent>
    </Tooltip>
  );
}
