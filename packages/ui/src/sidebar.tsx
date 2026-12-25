"use client";
// Origin: shadcn/ui sidebar, copied 2026-09-22. Its part names are kept, so a shim covers them.

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { useRender } from "@base-ui/react/use-render";
import { PanelLeftIcon, XIcon } from "lucide-react";
import { Button } from "./button";
import { canonicalSize } from "./canonical-size";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "./dialog";
import { useDirection } from "./direction";
import { IconButton, type IconButtonProps } from "./icon-button";
import { Input } from "./input";
import { useLabels } from "./labels";
import { SearchInput, type SearchInputProps } from "./search-input";
import { Separator } from "./separator";
import { classes as cn } from "./shared";
import { Skeleton } from "./skeleton";
import { TooltipContent } from "./tooltip";
import { useHotkeys } from "./use-hotkeys";
import { useIsMobile } from "./use-media-query";

/** `"left"` and `"right"` are physical edges; `"start"` and `"end"` follow the writing direction. */
export type SidebarSide = "left" | "right" | "start" | "end";

export type SidebarLabels = {
  /** What the phone sheet is called, and what it says it holds. */
  title: string;
  description: string;
  /** The phone sheet's close key. */
  close: string;
  /** The trigger and the rail. */
  toggle: string;
};

const SIDEBAR_LABELS: SidebarLabels = {
  title: "Navigation",
  description: "Primary navigation for this workspace.",
  close: "Close navigation",
  toggle: "Toggle navigation",
};

type RowTooltip = React.ComponentProps<typeof TooltipContent>;

/** What a `Sidebar` tells its parts: its edge, whether it is the phone's sheet, and the tooltip its rows share as icons. */
type SidebarPlace = { side: SidebarSide; closeLabel: string; sheet?: boolean; tooltip?: BaseTooltip.Handle<RowTooltip> };
const SidebarPlaceContext = React.createContext<SidebarPlace | null>(null);

type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) throw new Error("useSidebar must be used within a SidebarProvider.");
  return context;
}

/** The edge the sidebar is on, for a part of the host's own that opens away from it. */
function useSidebarSide(): SidebarSide {
  return React.useContext(SidebarPlaceContext)?.side ?? "left";
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  keyboardShortcut = "b",
  persist = true,
  navigationKey,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The key that folds the sidebar with Ctrl or Command, or `false` for none. A field a person types in keeps it. */
  keyboardShortcut?: string | false;
  /** Remember the state in the `sidebar_state` cookie. `false` writes nothing: for a host that keeps the state itself. */
  persist?: boolean;
  /** Any value that changes when the person goes to another page (the pathname): the phone's sheet closes with it. */
  navigationKey?: unknown;
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);
  const [seenNavigationKey, setSeenNavigationKey] = React.useState(navigationKey);
  if (!Object.is(seenNavigationKey, navigationKey)) {
    setSeenNavigationKey(navigationKey);
    setOpenMobile(false);
  }
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const next = typeof value === "function" ? value(open) : value;
      if (onOpenChange) onOpenChange(next);
      else setOwnOpen(next);
      if (persist) document.cookie = `sidebar_state=${next}; path=/; max-age=${60 * 60 * 24 * 7}`;
    },
    [onOpenChange, open, persist],
  );
  const toggleSidebar = React.useCallback(() => {
    if (isMobile) setOpenMobile((value) => !value);
    else setOpen((value) => !value);
  }, [isMobile, setOpen]);
  // On a phone the open sheet is the sidebar, so the key that opened it also answers from inside it.
  useHotkeys({ [`mod+${keyboardShortcut}`]: { handler: toggleSidebar, inOverlays: openMobile } }, { enabled: keyboardShortcut !== false });

  const state = open ? "expanded" : "collapsed";
  const context = React.useMemo<SidebarContextProps>(
    () => ({ state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar }),
    [state, open, setOpen, isMobile, openMobile, toggleSidebar],
  );
  return (
    <SidebarContext.Provider value={context}>
      <div data-slot="sidebar-wrapper" data-state={state} className={cn("fui-sidebar-wrapper", className)} {...props} />
    </SidebarContext.Provider>
  );
}

function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  labels: ownLabels,
  sheetCloseButton = false,
  className,
  children,
  dir,
  role,
  ...props
}: React.ComponentProps<"div"> & {
  /** The edge it is on. `"start"` and `"end"` follow the direction; `"left"` and `"right"` are the same edge in every one. */
  side?: SidebarSide;
  variant?: "sidebar" | "floating" | "inset";
  /** What folding leaves: nothing (`"offcanvas"`), a rail of icons (`"icon"`), or a sidebar that does not fold (`"none"`). */
  collapsible?: "offcanvas" | "icon" | "none";
  /** The words of the phone's sheet. An `aria-label` on the sidebar is the sheet's title. */
  labels?: Partial<Omit<SidebarLabels, "toggle">>;
  /** A close key in a row of its own at the top of the phone's sheet, for a header with no room for a `SidebarClose`. */
  sheetCloseButton?: boolean;
}) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar();
  const labels = useLabels("sidebar", SIDEBAR_LABELS, ownLabels);
  const direction = useDirection();
  const [tooltip] = React.useState(() => BaseTooltip.createHandle<RowTooltip>());
  const folds = collapsible === "icon";
  const place = React.useMemo<SidebarPlace>(
    () => ({ side, closeLabel: labels.close, sheet: isMobile, tooltip: folds && !isMobile ? tooltip : undefined }),
    [side, labels.close, isMobile, folds, tooltip],
  );

  if (collapsible === "none") {
    return (
      <div data-slot="sidebar" data-collapsible="none" className={cn("fui-sidebar-static", className)} dir={dir} role={role} {...props}>
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        {/* The sheet leaves the page's tree, so it carries the direction, and everything the host gave the sidebar but its role:
            here it is a dialog. */}
        <SheetContent
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          className={cn("fui-sidebar-sheet", className)}
          dir={dir}
          showCloseButton={false}
          side={side}
          {...props}
        >
          <SheetHeader className="fui-sr-only">
            <SheetTitle>{props["aria-label"] ?? labels.title}</SheetTitle>
            <SheetDescription>{labels.description}</SheetDescription>
          </SheetHeader>
          <SidebarPlaceContext.Provider value={place}>
            <div className="fui-sidebar-inner">
              {sheetCloseButton ? (
                <div className="fui-sidebar-sheet-bar">
                  <SidebarClose />
                </div>
              ) : null}
              {children}
            </div>
          </SidebarPlaceContext.Provider>
        </SheetContent>
      </Sheet>
    );
  }

  const folded = state === "collapsed";
  const left = side === "left" || side === (direction === "rtl" ? "end" : "start");
  return (
    <div
      className="fui-sidebar group peer"
      data-state={state}
      data-collapsible={folded ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
      dir={dir}
    >
      <div data-slot="sidebar-gap" className="fui-sidebar-gap" />
      <div data-slot="sidebar-container" data-side={side} className={cn("fui-sidebar-container", className)} role={role} {...props}>
        <div data-sidebar="sidebar" data-slot="sidebar-inner" className="fui-sidebar-inner">
          <SidebarPlaceContext.Provider value={place}>{children}</SidebarPlaceContext.Provider>
        </div>
      </div>
      {/* One tooltip for every row, and only while the rows are icons: it says the name they no longer show. */}
      {folds && folded ? (
        <BaseTooltip.Root handle={tooltip}>
          {({ payload }) => (payload ? <TooltipContent side={left ? "right" : "left"} {...payload} /> : null)}
        </BaseTooltip.Root>
      ) : null}
    </div>
  );
}

function SidebarTrigger({
  className,
  onClick,
  children,
  label,
  ...props
}: React.ComponentProps<typeof Button> & {
  /** The button's name (screen-reader text). */
  label?: string;
}) {
  const { toggleSidebar, isMobile, openMobile, open } = useSidebar();
  const { toggle } = useLabels("sidebar", SIDEBAR_LABELS, { toggle: label });
  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      aria-expanded={isMobile ? openMobile : open}
      className={cn("fui-sidebar-trigger", className)}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      {children ?? <PanelLeftIcon aria-hidden className="fui-sidebar-trigger-icon" />}
      <span className="fui-sr-only">{toggle}</span>
    </Button>
  );
}

/**
 * The close key of the phone's sheet, 44 px, for the end of a `SidebarHeader`. It draws nothing while the sidebar is not a
 * sheet, so the same header serves the desktop.
 */
function SidebarClose({
  label,
  className,
  children,
  ...props
}: Omit<IconButtonProps, "label"> & {
  /** The key's name. The sidebar's `labels.close` when not given. */
  label?: string;
}) {
  const place = React.useContext(SidebarPlaceContext);
  if (!place?.sheet) return null;
  return (
    <SheetClose
      render={
        <IconButton
          data-slot="sidebar-close"
          data-sidebar="close"
          label={label ?? place.closeLabel}
          tooltip={false}
          className={cn("fui-sidebar-close", className)}
          {...props}
        />
      }
    >
      {children ?? <XIcon aria-hidden />}
    </SheetClose>
  );
}

/** The sidebar's inner edge as a key that folds it. A pointer's convenience: the trigger is the one the keyboard reaches. */
function SidebarRail({
  className,
  label,
  ...props
}: React.ComponentProps<"button"> & {
  /** The rail's name and tooltip. */
  label?: string;
}) {
  const { toggleSidebar } = useSidebar();
  const { toggle } = useLabels("sidebar", SIDEBAR_LABELS, { toggle: label });
  return (
    <button
      type="button"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label={toggle}
      tabIndex={-1}
      onClick={toggleSidebar}
      title={toggle}
      className={cn("fui-sidebar-rail", className)}
      {...props}
    />
  );
}

function SidebarInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return <Input data-slot="sidebar-input" data-sidebar="input" className={cn("fui-sidebar-input", className)} {...props} />;
}

/** The sidebar's search. The text takes its own direction, so a query in another script reads right. */
function SidebarSearch({ className, size = "sm", dir = "auto", ...props }: SearchInputProps) {
  return <SearchInput data-slot="sidebar-search" data-sidebar="search" size={size} dir={dir} className={cn("fui-sidebar-search", className)} {...props} />;
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-header" data-sidebar="header" className={cn("fui-sidebar-header", className)} {...props} />;
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-footer" data-sidebar="footer" className={cn("fui-sidebar-footer", className)} {...props} />;
}

function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return <Separator data-slot="sidebar-separator" data-sidebar="separator" className={cn("fui-sidebar-separator", className)} {...props} />;
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-content" data-sidebar="content" className={cn("fui-sidebar-content", className)} {...props} />;
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-group" data-sidebar="group" className={cn("fui-sidebar-group", className)} {...props} />;
}

function SidebarGroupLabel({ className, render, ...props }: useRender.ComponentProps<"div"> & React.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">({ className: cn("fui-sidebar-group-label", className) }, props),
    render,
    state: { slot: "sidebar-group-label", sidebar: "group-label" },
  });
}

function SidebarGroupAction({ className, render, ...props }: useRender.ComponentProps<"button"> & React.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">({ className: cn("fui-sidebar-group-action", className) }, props),
    render,
    state: { slot: "sidebar-group-action", sidebar: "group-action" },
  });
}

function SidebarGroupContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-group-content" data-sidebar="group-content" className={cn("fui-sidebar-group-content", className)} {...props} />;
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="sidebar-menu" data-sidebar="menu" className={cn("fui-sidebar-menu", className)} {...props} />;
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-item" data-sidebar="menu-item" className={cn("fui-sidebar-menu-item", className)} {...props} />;
}

/** A row. It needs neither a `Sidebar` nor its provider: a list of links in a pane or a popover is made of the same rows. */
function SidebarMenuButton({
  render,
  isActive = false,
  variant = "default",
  size = "default",
  depth = 0,
  tooltip,
  className,
  style,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    /** The row is the page a person is on: `aria-current="page"` and the current row's fill. */
    isActive?: boolean;
    variant?: "default" | "outline";
    /** 34, 28 or 48 px; `touch` is a 44 px target around a 40 px band. */
    size?: "default" | "sm" | "lg" | "touch";
    /** Indent of a nested row (folders in a tree), 0 to 4 steps of 0.75rem, in `touch` rows. */
    depth?: number;
    /** The row's name, shown beside it while the sidebar is folded to icons. */
    tooltip?: string | RowTooltip;
  }) {
  const shared = React.useContext(SidebarPlaceContext)?.tooltip;
  const row = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn("fui-sidebar-menu-button", className),
        "aria-current": isActive ? "page" : undefined,
        style: depth > 0 ? ({ ...style, "--fui-sidebar-depth": Math.min(depth, 4) } as React.CSSProperties) : style,
      },
      props,
    ),
    render,
    state: { slot: "sidebar-menu-button", sidebar: "menu-button", size, variant, active: isActive },
  });
  if (!tooltip || !shared) return row;
  // A trigger whether or not the tooltip is there, so folding the sidebar never replaces the row that has the focus. It is drawn
  // first: a `disabled` given to the trigger would turn off the tooltip and leave the row on.
  return <BaseTooltip.Trigger handle={shared} id={props.id} payload={typeof tooltip === "string" ? { children: tooltip } : tooltip} render={row} />;
}

function SidebarMenuAction({
  className,
  render,
  showOnHover = false,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    /** Hidden until the pointer or the focus is on the row. A touch screen always shows it. */
    showOnHover?: boolean;
  }) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">({ className: cn("fui-sidebar-menu-action", className) }, props),
    render,
    state: { slot: "sidebar-menu-action", sidebar: "menu-action", "show-on-hover": showOnHover },
  });
}

/**
 * A count at the end of a row. Beside the menu button it floats over the row's end; inside the button it is part of the row
 * and of its name: a screen reader hears "Inbox 12".
 */
function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="sidebar-menu-badge" data-sidebar="menu-badge" className={cn("fui-sidebar-menu-badge", className)} {...props} />;
}

function SidebarMenuSkeleton({ className, showIcon = false, ...props }: React.ComponentProps<"div"> & { showIcon?: boolean }) {
  // Rows of different lengths, the same on the server and in the browser.
  const width = `${50 + ([...React.useId()].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 40)}%`;
  return (
    <div data-slot="sidebar-menu-skeleton" data-sidebar="menu-skeleton" className={cn("fui-sidebar-menu-skeleton", className)} {...props}>
      {showIcon && <Skeleton className="fui-sidebar-menu-skeleton-icon" data-sidebar="menu-skeleton-icon" />}
      <Skeleton className="fui-sidebar-menu-skeleton-text" data-sidebar="menu-skeleton-text" style={{ maxWidth: width }} />
    </div>
  );
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" className={cn("fui-sidebar-menu-sub", className)} {...props} />;
}

function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" className={cn("fui-sidebar-menu-item fui-sidebar-menu-sub-item", className)} {...props} />;
}

function SidebarMenuSubButton({
  render,
  size = "md",
  isActive = false,
  className,
  ...props
}: useRender.ComponentProps<"a"> &
  React.ComponentProps<"a"> & {
    /** `md` is the middle size; `default` names it too. */
    size?: "sm" | "md" | "default";
    /** The row is the page a person is on: `aria-current="page"` and the current row's fill. */
    isActive?: boolean;
  }) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">({ className: cn("fui-sidebar-menu-sub-button", className), "aria-current": isActive ? "page" : undefined }, props),
    render,
    state: { slot: "sidebar-menu-sub-button", sidebar: "menu-sub-button", size: canonicalSize(size, "md"), active: isActive },
  });
}

export {
  Sidebar,
  SidebarClose,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSearch,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
  useSidebarSide,
};
