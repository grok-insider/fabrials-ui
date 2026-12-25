"use client";

import { useEffect, useRef } from "react";
import { useAnnounce } from "@fabrials/ui";

/**
 * Says what a piece at work says of itself, for a screen reader: its label while it is `alive`, each time it changes, and once
 * more as the work ends. What was over before it was shown says nothing, and neither does anything that grows beside the label.
 * Returns the last thing said, so a piece that moves the focus to that label can mark it as heard. Without a label it is silent.
 */
export function useWorkVoice(label: string | undefined, alive: boolean) {
  const announce = useAnnounce();
  const said = useRef<string>(undefined);
  useEffect(() => {
    if (!alive && said.current === undefined) return;
    if (label && said.current !== label) announce(label);
    said.current = alive ? label : undefined;
  }, [alive, announce, label]);
  return said;
}
