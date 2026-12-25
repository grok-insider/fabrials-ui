import type { Ref, RefCallback } from "react";

/** Class names without the empty ones, in the order they were given. */
export function classes(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

/** Hands an element to a caller's ref, whichever kind it is, from inside a ref of one's own. Return what this returns: a callback ref may clean up. */
export function assignRef<T>(ref: Ref<T> | undefined, node: T | null): ReturnType<RefCallback<T>> {
  if (typeof ref === "function") return ref(node);
  if (ref) ref.current = node;
}
