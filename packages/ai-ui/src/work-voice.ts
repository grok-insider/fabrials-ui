"use client";

import { useEffect, useRef } from "react";
import { useAnnounce, useLoading } from "@fabrials/ui";

/**
 * Says what a piece at work says of itself, for a screen reader: its label while it is `alive`, each time it changes, and once
 * more as the work ends. What was over before it was shown says nothing, and neither does anything that grows beside the label.
 * Returns the last thing said, so a piece that moves the focus to that label can mark it as heard. Without a label it is silent,
 * and so is a skeleton, whose words are only there for their shape.
 */
export function useWorkVoice(label: string | undefined, alive: boolean) {
  const announce = useAnnounce();
  const skeleton = useLoading();
  const said = useRef<string>(undefined);
  useEffect(() => {
    if (skeleton || (!alive && said.current === undefined)) return;
    if (label && said.current !== label) announce(label);
    said.current = alive ? label : undefined;
  }, [alive, announce, label, skeleton]);
  return said;
}
