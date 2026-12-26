"use client";
/*! Adapted from the navigation menu of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */

import { useState, type ComponentPropsWithRef } from "react";
import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu";
import { ChevronDownIcon } from "lucide-react";
import { classes } from "./shared";

type Styled<T> = Omit<T, "className"> & { className?: string };

/** A click that no pointer made (Enter, Space, a screen reader) and a press of a key: what they do is there at once. */
const byKey = (event: Event) => !/^(mouse|pointer|touch)/.test(event.type) && (event as UIEvent).detail === 0;

function NavigationMenu({
  align = "start",
  className,
  children,
  onValueChange,
  ...props
}: Styled<NavigationMenuPrimitive.Root.Props> &
  Pick<NavigationMenuPrimitive.Positioner.Props, "align">) {
  const [keyed, setKeyed] = useState(false);
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      className={classes("fui-nav-menu", className)}
      onValueChange={(value, details) => {
        setKeyed(byKey(details.event));
        onValueChange?.(value, details);
      }}
      {...props}
    >
      {children}
      <NavigationMenuPositioner align={align} data-keyed={keyed || undefined} />
    </NavigationMenuPrimitive.Root>
  );
}

function NavigationMenuList({
  className,
  ...props
}: Styled<ComponentPropsWithRef<typeof NavigationMenuPrimitive.List>>) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={classes("fui-nav-menu-list", className)}
      {...props}
    />
  );
}

function NavigationMenuItem({
  className,
  ...props
}: Styled<ComponentPropsWithRef<typeof NavigationMenuPrimitive.Item>>) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      className={classes("fui-nav-menu-item", className)}
      {...props}
    />
  );
}

function navigationMenuTriggerStyle(options: { className?: string } = {}) {
  return classes("fui-nav-menu-trigger", options.className);
}

function NavigationMenuTrigger({
  className,
  children,
  ...props
}: Styled<NavigationMenuPrimitive.Trigger.Props>) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={classes("fui-nav-menu-trigger", className)}
      {...props}
    >
      {children}
      <ChevronDownIcon aria-hidden className="fui-nav-menu-chevron" />
    </NavigationMenuPrimitive.Trigger>
  );
}

function NavigationMenuContent({
  className,
  ...props
}: Styled<NavigationMenuPrimitive.Content.Props>) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={classes("fui-nav-menu-content", className)}
      {...props}
    />
  );
}

function NavigationMenuPositioner({
  className,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  alignOffset = 0,
  ...props
}: Styled<NavigationMenuPrimitive.Positioner.Props>) {
  return (
    <NavigationMenuPrimitive.Portal>
      <NavigationMenuPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        className={classes("fui-positioner", "fui-nav-menu-positioner", className)}
        {...props}
      >
        <NavigationMenuPrimitive.Popup className="fui-nav-menu-popup">
          <NavigationMenuPrimitive.Viewport className="fui-nav-menu-viewport" />
        </NavigationMenuPrimitive.Popup>
      </NavigationMenuPrimitive.Positioner>
    </NavigationMenuPrimitive.Portal>
  );
}

function NavigationMenuLink({
  className,
  ...props
}: Styled<NavigationMenuPrimitive.Link.Props>) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={classes("fui-nav-menu-link", className)}
      {...props}
    />
  );
}

function NavigationMenuIndicator({
  className,
  ...props
}: Styled<ComponentPropsWithRef<typeof NavigationMenuPrimitive.Icon>>) {
  return (
    <NavigationMenuPrimitive.Icon
      data-slot="navigation-menu-indicator"
      className={classes("fui-nav-menu-indicator", className)}
      {...props}
    >
      <span className="fui-nav-menu-indicator-arrow" />
    </NavigationMenuPrimitive.Icon>
  );
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
  NavigationMenuPositioner,
};
