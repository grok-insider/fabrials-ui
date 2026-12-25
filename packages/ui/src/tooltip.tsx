"use client";

import { Children, createContext, isValidElement, useContext, useId, useState, type ReactNode } from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { controlName, describesControl, panelOf, type Panel } from "./description";
import { Kbd, KbdGroup } from "./kbd";
import { classes, type StyledProps } from "./shared";
import { shortcutParts, type ControlShortcut } from "./shortcut";

export const TooltipProvider = BaseTooltip.Provider;

type TooltipPair = { id: string; open: boolean; panel: Panel | undefined; describe: boolean | undefined };

const TooltipContext = createContext<TooltipPair | null>(null);

/** The panel of a tooltip, read while it is still closed: the pair is written as a root with a trigger and a content. */
function panelFromChildren(children: ReactNode): Panel | undefined {
  let panel: Panel | undefined;
  Children.forEach(children, (child) => {
    if (panel === undefined && isValidElement(child) && child.type === TooltipContent) {
      panel = panelOf((child.props as { children?: ReactNode }).children) ?? { text: "", interactive: false };
    }
  });
  return panel;
}

function tooltipId(reactId: string) {
  return `fui-tooltip-${reactId.replace(/[^A-Za-z0-9_-]/g, "")}`;
}

/**
 * A hint on hover and on keyboard focus. Its popup is a `role="tooltip"` and the trigger is described by it while it is
 * open, unless the tooltip only repeats the trigger's name (an icon key named by `aria-label`: it would be read twice) or
 * its words are built by another component. `describe` decides either way.
 */
export function Tooltip({
  describe,
  children,
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: BaseTooltip.Root.Props & { describe?: boolean }) {
  const [shown, setShown] = useState(Boolean(defaultOpen));
  const controlled = open !== undefined;
  const id = tooltipId(useId());
  const panel = panelFromChildren(typeof children === "function" ? undefined : children);
  return (
    <TooltipContext.Provider value={{ id, open: controlled ? Boolean(open) : shown, panel, describe }}>
      <BaseTooltip.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next, details) => {
          if (!controlled) setShown(next);
          onOpenChange?.(next, details);
        }}
        {...props}
      >
        {children}
      </BaseTooltip.Root>
    </TooltipContext.Provider>
  );
}

export function TooltipTrigger({ render, ...props }: BaseTooltip.Trigger.Props) {
  const pair = useContext(TooltipContext);
  const rendered = isValidElement(render) ? (render.props as Record<string, unknown>) : undefined;
  const describedBy =
    pair?.open && describesControl(controlName(rendered, props as Record<string, unknown>), pair.panel, pair.describe)
      ? [props["aria-describedby"], pair.id].filter(Boolean).join(" ")
      : props["aria-describedby"];
  return <BaseTooltip.Trigger render={render} {...props} aria-describedby={describedBy} />;
}

export function TooltipContent({
  className,
  sideOffset = 6,
  side = "top",
  align = "center",
  ...props
}: StyledProps<BaseTooltip.Popup.Props> &
  Pick<BaseTooltip.Positioner.Props, "sideOffset" | "side" | "align">) {
  const pair = useContext(TooltipContext);
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        className="fui-positioner fui-tooltip-positioner"
        sideOffset={sideOffset}
        side={side}
        align={align}
      >
        <BaseTooltip.Popup
          className={classes("fui-tooltip", className)}
          id={pair?.id}
          role="tooltip"
          {...props}
        />
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

/** The tooltip body of an icon control: its name and, when it has one, the shortcut as flat keys. */
export function IconTooltipContent({ label, shortcut }: { label: ReactNode; shortcut?: ControlShortcut }) {
  const parts = shortcutParts(shortcut);
  const keys = parts?.keys;
  return (
    <TooltipContent>
      {label}
      {keys?.length ? (
        <KbdGroup className="fui-icon-button-keys" sequence={parts?.sequence} separator={parts?.separator ?? "then"}>
          {keys.map((key, index) => (
            <Kbd key={`${key}-${index}`}>{key}</Kbd>
          ))}
        </KbdGroup>
      ) : null}
    </TooltipContent>
  );
}
