import type { Ref, RefCallback } from "react";

export type StyledProps<T> = Omit<T, "className"> & { className?: string };

export function classes(
  ...values: Array<string | false | null | undefined | ((...args: never[]) => string | undefined)>
) {
  return values.filter((value): value is string => typeof value === "string" && value.length > 0).join(" ");
}

/** Hands an element to a caller's ref, whichever kind it is, from inside a ref of one's own. Return what this returns: a callback ref may clean up. */
export function assignRef<T>(ref: Ref<T> | undefined, node: T | null): ReturnType<RefCallback<T>> {
  if (typeof ref === "function") return ref(node);
  if (ref) ref.current = node;
}
