"use client";
// The element of a piece that needs its own root and whose host may want it too. Internal.

import { useCallback, useRef, type Ref, type RefCallback, type RefObject } from "react";
import { assignRef } from "./shared";

/** `own.current` is the element. `attach` goes on it, and hands it to the host's ref when it comes and not on every render. */
export function useOwnRef<T>(ref: Ref<T> | undefined): [own: RefObject<T | null>, attach: RefCallback<T>] {
  const own = useRef<T | null>(null);
  const attach = useCallback(
    (node: T | null) => {
      own.current = node;
      return assignRef(ref, node);
    },
    [ref],
  );
  return [own, attach];
}
