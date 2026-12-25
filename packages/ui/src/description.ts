"use client";

// What a tooltip or a preview says of the control it opens from. A screen reader says a description after the name, so a panel that
// repeats the name would be read twice, and one that is a place of its own, with a link or a form, is not a description.
import { Children, createContext, isValidElement, useContext, useId, useState, type ReactNode } from "react";

export type Panel = {
  /** Its words, with icons, keys and `aria-hidden` parts left out. */
  text: string;
  /** Something in it answers the keyboard. */
  interactive: boolean;
};

/** Beyond it a preview is a paragraph after every Tab. */
export const DESCRIPTION_LIMIT = 200;

const OPERABLE = new Set(["a", "button", "input", "select", "textarea", "details", "summary", "audio", "video"]);

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

function read(node: ReactNode, panel: Panel) {
  if (typeof node === "string" || typeof node === "number") panel.text += ` ${node}`;
  else if (Array.isArray(node)) for (const child of node) read(child, panel);
  else if (isValidElement<Record<string, unknown>>(node)) {
    const { type, props } = node;
    // A key says itself in `aria-keyshortcuts`, and what another component draws is not known here.
    if (type === "kbd" || typeof type === "function" || typeof type === "object" || String(props["aria-hidden"]) === "true") return;
    if (OPERABLE.has(String(type)) || props.onClick !== undefined || props.href !== undefined) panel.interactive = true;
    read(props.children as ReactNode, panel);
  }
}

/** What a panel holds, read from its children. */
export function panelOf(children: ReactNode): Panel {
  const panel: Panel = { text: "", interactive: false };
  read(children, panel);
  return { ...panel, text: oneLine(panel.text) };
}

/**
 * The name a control answers to: its `aria-label`, else the words it shows. `undefined` when it is named elsewhere
 * (`aria-labelledby`). The element a trigger renders comes first, because the label is usually on it.
 */
export function controlName(...sources: (Record<string, unknown> | undefined)[]): string | undefined {
  for (const source of sources) {
    if (source?.["aria-labelledby"] !== undefined) return undefined;
    const label = source?.["aria-label"];
    if (typeof label === "string" && label.trim()) return label.trim();
  }
  for (const source of sources) {
    const { text } = panelOf(source?.children as ReactNode);
    if (text) return text;
  }
}

/** Punctuation and case do not make two names different: "Jump to message 3 of 6: the plan" says "Message 3 of 6 the plan". */
const plain = (text: string) => oneLine(text.toLocaleLowerCase("en").replace(/[\p{P}\p{S}]/gu, " "));

/** Whether a panel only tells a part of the control's own name. */
export function repeatsName(name: string | undefined, { text }: Panel): boolean {
  const words = plain(text);
  return words !== "" && name !== undefined && plain(name).includes(words);
}

/** Whether a tooltip says something new. One with words that another component draws does, as far as can be told from here. */
export const describesControl = (name: string | undefined, panel: Panel) => !panel.interactive && !repeatsName(name, panel);

/** Whether a preview does. WAI-ARIA asks a description to be brief, and what a longer one holds has to be reachable another way. */
export const describesPreview = (name: string | undefined, panel: Panel) =>
  describesControl(name, panel) && panel.text !== "" && panel.text.length <= DESCRIPTION_LIMIT;

type Described = { id: string; open: boolean; panel: Panel | undefined; describe: boolean | undefined };
type Root<Details> = {
  children?: unknown;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: Details) => void;
};

/** A trigger that is described by its panel while the panel is open. `describe` on the root decides either way. */
export function describedPair(piece: string, describes: typeof describesControl) {
  const Pair = createContext<Described | null>(null);
  return {
    Pair,
    /** For the root: what its parts share, and its `onOpenChange`. The panel is read while it is closed, from the part that will hold it. */
    usePair<Details>(Content: unknown, { children, open, defaultOpen = false, onOpenChange }: Root<Details>, describe?: boolean) {
      const [shown, setShown] = useState(defaultOpen);
      // Only letters, digits, - and _, so that `#id` is a selector.
      const id = `fui-${piece}-${useId().replace(/[^\w-]/g, "")}`;
      const content = Children.toArray(children as ReactNode).find((child) => isValidElement<{ children?: ReactNode }>(child) && child.type === Content);
      const panel = isValidElement<{ children?: ReactNode }>(content) ? panelOf(content.props.children) : undefined;
      const pair: Described = { id, open: open ?? shown, panel, describe };
      return [
        pair,
        (next: boolean, details: Details) => {
          setShown(next);
          onOpenChange?.(next, details);
        },
      ] as const;
    },
    /** For the trigger: its `aria-describedby`, with the host's own first. */
    useDescribedBy({ render, ...props }: { render?: unknown; "aria-describedby"?: string }) {
      const pair = useContext(Pair);
      const own = props["aria-describedby"];
      if (!pair?.open) return own;
      const name = controlName(isValidElement<Record<string, unknown>>(render) ? render.props : undefined, props);
      if (!(pair.describe ?? (pair.panel !== undefined && describes(name, pair.panel)))) return own;
      return own ? `${own} ${pair.id}` : pair.id;
    },
  };
}
