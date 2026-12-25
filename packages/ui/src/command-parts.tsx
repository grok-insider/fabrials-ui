// Origin: Fabrials (from Open Email's ui/command-palette.tsx).

import { Search } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "./button";
import { classes } from "./shared";
import { keyShortcutsValue } from "./shortcut";
import { ShortcutKeys } from "./shortcut-keys";

/** `"mod"` prints the main modifier of this device ("Ctrl", or "⌘" on Apple after hydration); anything else is a key cap. */
export type CommandTriggerKey = "mod" | (string & {});

/**
 * The launcher of a command palette: an outline button as wide as its place, with the words of the search and its keys. In a
 * container named `command` (`container: command / inline-size`) that is under 12rem it is its icon alone, and keeps its name.
 */
export function CommandTrigger({
  icon,
  label,
  name,
  keys,
  sequence,
  separator,
  shortcut,
  compact = false,
  fit = false,
  variant = "outline",
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "children" | "aria-label"> & {
  /** Defaults to a magnifier. It is hidden from a screen reader. */
  icon?: ReactNode;
  /** The words on it ("Search or run a command"). */
  label: ReactNode;
  /** Its name for a screen reader, when it must say more than `label`, which it should contain, or when `label` is not a string. */
  name?: string;
  /** The key caps, which `aria-keyshortcuts` says as well. They hide where there is a touch screen. */
  keys?: readonly CommandTriggerKey[];
  /** The keys are pressed one after the other ("g then k"), which `aria-keyshortcuts` cannot say. */
  sequence?: boolean;
  /** The word between the keys of a sequence: "then". */
  separator?: ReactNode;
  /** `aria-keyshortcuts`, when the keys do not say it; `false` leaves it out, for a shortcut that is switched off. */
  shortcut?: string | false;
  /** Its icon alone, whatever its place. */
  compact?: boolean;
  /** As wide as its words: for a row that takes its width from what is in it, where the whole width is nobody's. */
  fit?: boolean;
}) {
  const hint = keys && { keys, sequence, separator };
  return (
    <Button
      variant={variant}
      className={classes("fui-command-trigger", className)}
      data-compact={compact || undefined}
      data-fit={fit || undefined}
      aria-label={name ?? (typeof label === "string" ? label : undefined)}
      aria-keyshortcuts={shortcut === false ? undefined : (shortcut ?? keyShortcutsValue(hint))}
      {...props}
    >
      {icon ?? <Search aria-hidden />}
      <span className="fui-command-trigger-label">{label}</span>
      <ShortcutKeys className="fui-command-trigger-keys" shortcut={hint} aria-hidden />
    </Button>
  );
}
