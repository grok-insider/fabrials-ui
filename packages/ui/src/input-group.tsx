"use client";
/*! Adapted from the input group of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */

import * as React from "react";
import { classes as cn } from "./shared";
import { Button } from "./button";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { useAroundOff } from "./field-context";
import { Input } from "./input";
import { Textarea } from "./textarea";

function InputGroup({
  className,
  size,
  ...props
}: React.ComponentProps<"div"> & {
  /** `sm` is 32 px, `default` 40, `lg` 44. The field and the keys inside follow it. */
  size?: SizeWord;
}) {
  // The words beside the control are part of it, and off with it.
  const off = useAroundOff();
  return (
    <div
      aria-disabled={off || undefined}
      data-slot="input-group"
      data-size={canonicalSize(size, "default")}
      role="group"
      className={cn("fui-input-group", className)}
      {...props}
    />
  );
}

type AddonAlign = "inline-start" | "inline-end" | "block-start" | "block-end";

function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & { align?: AddonAlign | null }) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align ?? "inline-start"}
      className={cn("fui-input-group-addon", className)}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        event.currentTarget.parentElement
          ?.querySelector<HTMLElement>("input, textarea")
          ?.focus();
      }}
      {...props}
    />
  );
}

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> & {
  size?: "xs" | "sm" | "icon-xs" | "icon-sm" | null;
  type?: "button" | "submit" | "reset";
}) {
  return (
    <Button
      type={type}
      variant={variant}
      size={size ?? "xs"}
      className={cn("fui-input-group-button", className)}
      {...props}
    />
  );
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn("fui-input-group-text", className)} {...props} />;
}

function InputGroupInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn("fui-input-group-control", className)}
      {...props}
    />
  );
}

function InputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn("fui-input-group-control", className)}
      {...props}
    />
  );
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
};
