"use client";

import type { ComponentProps } from "react";
import { fieldSize, type SizeWord } from "./canonical-size";
import { useFieldControl } from "./field-context";
import { classes } from "./shared";

export type NativeSelectProps = Omit<ComponentProps<"select">, "size"> & {
  /** `sm` is 32 px, `default` 40, `lg` 44. A number is the browser's own `size`, how many options show at once. */
  size?: SizeWord | number;
};

/** One of a list, with the browser's own menu: the first choice for a plain list of words. */
export function NativeSelect({ className, size, ...props }: NativeSelectProps) {
  return <select className={classes("fui-input", "fui-native-select", className)} {...fieldSize(size)} {...useFieldControl(props)} />;
}
