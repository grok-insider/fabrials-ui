import type { ComponentProps } from "react";
import { Kbd, KbdGroup } from "./kbd";
import { shortcutParts, type ControlShortcut } from "./shortcut";

/** A shortcut as key caps, for a launcher and for a tooltip. */
export function ShortcutKeys({ shortcut, ...props }: { shortcut?: ControlShortcut } & Omit<ComponentProps<typeof KbdGroup>, "sequence" | "separator" | "children">) {
  const parts = shortcutParts(shortcut);
  if (!parts?.keys.length) return null;
  return (
    <KbdGroup sequence={parts.sequence} separator={parts.separator} {...props}>
      {parts.keys.map((key, index) => (key === "mod" ? <Kbd key={index} mod /> : <Kbd key={index}>{key}</Kbd>))}
    </KbdGroup>
  );
}
