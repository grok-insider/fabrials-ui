"use client";
// The speeds of a clip and of something shown in steps: a key for each, and one of them always on.

import type { ComponentProps, ReactNode } from "react";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

export type SpeedGroupProps<Speed extends string | number> = Omit<
  ComponentProps<typeof ToggleGroup>,
  "value" | "defaultValue" | "onValueChange" | "multiple" | "children"
> & {
  speeds: readonly Speed[];
  value: Speed;
  onValueChange: (speed: Speed) => void;
  /** The words of a speed: "Slow", "1.5×". */
  name: (speed: Speed) => ReactNode;
};

export function SpeedGroup<Speed extends string | number>({ speeds, value, onValueChange, name, ...props }: SpeedGroupProps<Speed>) {
  return (
    <ToggleGroup
      {...props}
      value={[String(value)]}
      onValueChange={(next) => {
        // The key that is on answers a press with an empty list: nothing changes.
        const chosen = speeds.find((speed) => String(speed) === next[0]);
        if (chosen !== undefined) onValueChange(chosen);
      }}
    >
      {speeds.map((speed) => (
        <ToggleGroupItem key={speed} value={String(speed)}>
          {name(speed)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
