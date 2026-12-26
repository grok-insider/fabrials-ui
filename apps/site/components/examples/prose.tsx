import type { ReactNode } from "react";

/** A name of code among words. One that fits in the narrowest column is never cut in two. */
export const Code = ({ children }: { children: string }) => <code data-whole={children.length <= 30 || undefined}>{children}</code>;

/** Plain text where `backticks` mark code. */
export function Prose({ text }: { text: string }): ReactNode {
  return text.split("`").map((part, index) => (index % 2 === 1 ? <Code key={index}>{part}</Code> : part));
}
