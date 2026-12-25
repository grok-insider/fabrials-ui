"use client";
/*! Adapted from the button group of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */
import type * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { classes as cn } from "./shared";
import { Separator } from "./separator";

type ButtonGroupOrientation = "horizontal" | "vertical";

function buttonGroupVariants({
  orientation = "horizontal",
  className,
}: { orientation?: ButtonGroupOrientation | null; className?: string } = {}) {
  return cn("fui-button-group", `fui-button-group-${orientation ?? "horizontal"}`, className);
}

function ButtonGroup({
  className,
  orientation = "horizontal",
  size,
  ...props
}: React.ComponentProps<"div"> & {
  orientation?: ButtonGroupOrientation | null;
  /** The size of every button and field in it: `sm` 32 px, `default` 40, `lg` 44. Without it each keeps its own. */
  size?: SizeWord;
}) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-size={canonicalSize(size, "default")}
      data-orientation={orientation ?? "horizontal"}
      className={buttonGroupVariants({ orientation, className })}
      {...props}
    />
  );
}

function ButtonGroupText({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      { className: cn("fui-button-group-text", className) },
      props,
    ),
    render,
    state: { slot: "button-group-text" },
  });
}

function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn("fui-button-group-separator", className)}
      {...props}
    />
  );
}

export {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  buttonGroupVariants,
};
