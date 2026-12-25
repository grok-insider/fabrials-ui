// What goes with the browser's own controls. No hooks and no directive, so a Server Component can render it; the controls read the
// field around them and have a module each (`native-select`, `native-checkbox`, `native-radio`).
import type { ComponentProps } from "react";
import { classes } from "./shared";

/** shadcn's names for the native select's options. */
export function NativeSelectOption(props: ComponentProps<"option">) {
  return <option {...props} />;
}

export function NativeSelectOptGroup(props: ComponentProps<"optgroup">) {
  return <optgroup {...props} />;
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={classes("fui-label", className)} {...props} />;
}
