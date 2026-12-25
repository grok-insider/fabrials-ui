"use client";
// Origin: Fabrials, on Base UI's Context Menu, under shadcn's names so a shim covers it. Base UI has one set of rows for both menus,
// so what is inside is the dropdown menu's.

import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { classes, type StyledProps } from "./shared";

export {
  DropdownMenuCheckboxItem as ContextMenuCheckboxItem,
  DropdownMenuGroup as ContextMenuGroup,
  DropdownMenuItem as ContextMenuItem,
  DropdownMenuLabel as ContextMenuLabel,
  DropdownMenuPortal as ContextMenuPortal,
  DropdownMenuRadioGroup as ContextMenuRadioGroup,
  DropdownMenuRadioItem as ContextMenuRadioItem,
  DropdownMenuSeparator as ContextMenuSeparator,
  DropdownMenuShortcut as ContextMenuShortcut,
  DropdownMenuSub as ContextMenuSub,
  DropdownMenuSubContent as ContextMenuSubContent,
  DropdownMenuSubTrigger as ContextMenuSubTrigger,
} from "./menu";

/** Opens at the pointer on right-click, a long press, the Menu key or Shift+F10. Offer the same actions somewhere visible too. */
export const ContextMenu = BaseContextMenu.Root;

/** The area that answers a right-click. It renders a `div`; `render` makes it a row, a card or a canvas. */
export function ContextMenuTrigger({ className, ...props }: StyledProps<BaseContextMenu.Trigger.Props>) {
  return <BaseContextMenu.Trigger data-slot="context-menu-trigger" className={classes("fui-context-menu-trigger", className)} {...props} />;
}

export function ContextMenuContent({
  className,
  keepMounted,
  ...props
}: StyledProps<BaseContextMenu.Popup.Props> & {
  /** Keep the menu in the DOM, hidden, while it is closed. */
  keepMounted?: boolean;
}) {
  return (
    <BaseContextMenu.Portal keepMounted={keepMounted}>
      <BaseContextMenu.Positioner className="fui-positioner">
        <BaseContextMenu.Popup data-slot="context-menu-content" className={classes("fui-menu", className)} {...props} />
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  );
}
