// The keys of a control, as they are printed and as `aria-keyshortcuts` says them. No component and no tooltip here, so a key
// that shows no tooltip can name its shortcut without carrying one.
import type { ReactNode } from "react";

/** What ARIA calls a key: by what a cap prints ("⌘", "Esc") or by the name a hotkey gives it ("arrowleft"). The rest only take a capital. */
const NAMES: Record<string, string> = {
  "⌘": "Meta",
  Cmd: "Meta",
  "⌃": "Control",
  Ctrl: "Control",
  ctrl: "Control",
  "⌥": "Alt",
  "⇧": "Shift",
  "↵": "Enter",
  Esc: "Escape",
  Del: "Delete",
  " ": "Space",
  "+": "Plus",
  arrowup: "ArrowUp",
  arrowdown: "ArrowDown",
  arrowleft: "ArrowLeft",
  arrowright: "ArrowRight",
  pageup: "PageUp",
  pagedown: "PageDown",
};

/**
 * The keys of a control's shortcut. A string or an array is pressed together (`["mod", "K"]`), and `"mod"` is the main modifier of
 * the device: Ctrl, or ⌘ on an Apple computer. `{ keys, sequence: true }` is pressed one after the other ("g" then "i"), which
 * `aria-keyshortcuts` cannot express, so none is emitted for it.
 */
export type ControlShortcut =
  | string
  | readonly string[]
  | { keys: readonly string[]; sequence?: boolean; separator?: ReactNode };

/** A shortcut as its keys, whichever way it was written. */
export function shortcutParts(shortcut: ControlShortcut | undefined) {
  if (!shortcut) return null;
  if (typeof shortcut === "string") return { keys: [shortcut], sequence: false, separator: undefined };
  if (Array.isArray(shortcut)) return { keys: shortcut as readonly string[], sequence: false, separator: undefined };
  const object = shortcut as { keys: readonly string[]; sequence?: boolean; separator?: ReactNode };
  return { keys: object.keys, sequence: Boolean(object.sequence), separator: object.separator };
}

/** The `aria-keyshortcuts` value of a shortcut. `"mod"` gives the chord of both platforms, "Control+K Meta+K". Undefined for a sequence. */
export function keyShortcutsValue(shortcut: ControlShortcut | undefined) {
  const parts = shortcutParts(shortcut);
  if (!parts || parts.sequence || parts.keys.length === 0) return undefined;
  const chord = (mod: string) => parts.keys.map((key) => (key === "mod" ? mod : (NAMES[key] ?? key.charAt(0).toUpperCase() + key.slice(1)))).join("+");
  return parts.keys.includes("mod") ? `${chord("Control")} ${chord("Meta")}` : chord("");
}
