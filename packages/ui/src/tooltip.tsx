"use client";

import { useContext, type ReactNode } from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { describedPair, describesControl } from "./description";
import { classes, type StyledProps } from "./shared";
import type { ControlShortcut } from "./shortcut";
import { ShortcutKeys } from "./shortcut-keys";

const { Pair, usePair, useDescribedBy } = describedPair("tooltip", describesControl);

export const TooltipProvider = BaseTooltip.Provider;

/**
 * A hint on hover and on keyboard focus. The trigger is described by it while it is open, unless it only repeats the name of
 * the trigger, as the tooltip of an icon key does. `describe` decides either way.
 */
export function Tooltip({ describe, ...props }: BaseTooltip.Root.Props & { describe?: boolean }) {
  const [pair, onOpenChange] = usePair(TooltipContent, props, describe);
  return (
    <Pair value={pair}>
      <BaseTooltip.Root {...props} onOpenChange={onOpenChange} />
    </Pair>
  );
}

export function TooltipTrigger(props: BaseTooltip.Trigger.Props) {
  return <BaseTooltip.Trigger {...props} aria-describedby={useDescribedBy(props)} />;
}

export function TooltipContent({
  className,
  sideOffset = 6,
  side = "top",
  align = "center",
  ...props
}: StyledProps<BaseTooltip.Popup.Props> & Pick<BaseTooltip.Positioner.Props, "sideOffset" | "side" | "align">) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner className="fui-positioner fui-tooltip-positioner" sideOffset={sideOffset} side={side} align={align}>
        <BaseTooltip.Popup className={classes("fui-tooltip", className)} id={useContext(Pair)?.id} role="tooltip" {...props} />
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

/** The tooltip of an icon control: its name and, when it has one, the keys of its shortcut. */
export function IconTooltipContent({ label, shortcut }: { label: ReactNode; shortcut?: ControlShortcut }) {
  return (
    <TooltipContent>
      {label}
      <ShortcutKeys className="fui-icon-button-keys" shortcut={shortcut} />
    </TooltipContent>
  );
}
