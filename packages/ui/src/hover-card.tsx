"use client";
/*! Adapted from the hover card of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */

import { useContext } from "react";
import { PreviewCard as BasePreview } from "@base-ui/react/preview-card";
import { describedPair, describesPreview } from "./description";
import { classes, type StyledProps } from "./shared";

const { Pair, usePair, useDescribedBy } = describedPair("hover-card", describesPreview);

/**
 * A preview beside a link, on hover and on keyboard focus. The focus stays on the trigger and what is in the preview is reached
 * with a pointer only, so the place the trigger leads to has to hold the same. The trigger is described by it while it is a
 * short text with nothing to operate. `describe` decides either way.
 */
export function HoverCard({ describe, ...props }: BasePreview.Root.Props & { describe?: boolean }) {
  const [pair, onOpenChange] = usePair(HoverCardContent, props, describe);
  return (
    <Pair value={pair}>
      <BasePreview.Root {...props} onOpenChange={onOpenChange} />
    </Pair>
  );
}

export function HoverCardTrigger(props: BasePreview.Trigger.Props) {
  return <BasePreview.Trigger data-slot="hover-card-trigger" {...props} aria-describedby={useDescribedBy(props)} />;
}

export function HoverCardContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "center",
  alignOffset = 0,
  ...props
}: StyledProps<BasePreview.Popup.Props> & Pick<BasePreview.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset">) {
  return (
    <BasePreview.Portal>
      <BasePreview.Positioner align={align} alignOffset={alignOffset} side={side} sideOffset={sideOffset} className="fui-positioner">
        <BasePreview.Popup
          data-slot="hover-card-content"
          id={useContext(Pair)?.id}
          className={classes("fui-popover", "fui-hover-card", className)}
          {...props}
        />
      </BasePreview.Positioner>
    </BasePreview.Portal>
  );
}
