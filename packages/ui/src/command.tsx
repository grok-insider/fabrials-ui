"use client";
/*! Adapted from the command of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */
// Its part names are kept, so a shim covers them. The `cmdk-*` attributes are cmdk's: products and tests select by them.

import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { CheckIcon, SearchIcon } from "lucide-react";
import { createPalette, type Palette, type PaletteOptions } from "./command-core";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog";
import { useLabels } from "./labels";
import { classes } from "./shared";

const LABELS = {
  /** The name of a `CommandDialog`, for a screen reader. */
  title: "Command palette",
  /** What it is for, in a sentence, for a screen reader. */
  description: "Search for a page or an action.",
  /** The name of the list of results. */
  suggestions: "Suggestions",
};
export type CommandLabels = typeof LABELS;

const CommandContext = createContext<{ palette: Palette; id: string; labelled: boolean } | null>(null);
const GroupContext = createContext<{ id: string; forced: boolean } | null>(null);

function useCommand(part: string) {
  const command = useContext(CommandContext);
  if (!command) throw new Error(`${part} has no Command around it. In a CommandDialog write <Command> first, and the input and the list inside it.`);
  return command;
}

/** A value of the palette, and a render when it changes. */
function usePalette<T>(palette: Palette, read: () => T) {
  return useSyncExternalStore(palette.subscribe, read, read);
}

/**
 * A list to search and run with the keyboard: the focus stays in the input, the arrows move over the rows and Enter runs one.
 * It finds and sorts its rows by what is typed; with `shouldFilter={false}` the rows are the ones you give it.
 */
function Command({
  label,
  value,
  defaultValue,
  onValueChange,
  filter,
  shouldFilter,
  loop,
  disablePointerSelection,
  className,
  onKeyDown,
  children,
  ...props
}: Omit<ComponentProps<"div">, "defaultValue"> &
  PaletteOptions & {
    /** The name of the input, for a screen reader. */
    label?: string;
    /** The row the keys start on; without it, the first. */
    defaultValue?: string;
  }) {
  const id = useId();
  const options = { value, onValueChange, filter, shouldFilter, loop, disablePointerSelection };
  const [palette] = useState(() => createPalette({ ...options, defaultValue }));
  usePalette(palette, palette.changes);
  useLayoutEffect(() => palette.settle(options));
  const labelled = !!label;
  const command = useMemo(() => ({ palette, id, labelled }), [palette, id, labelled]);
  return (
    <CommandContext.Provider value={command}>
      <div
        data-slot="command"
        className={classes("fui-command", className)}
        tabIndex={-1}
        {...props}
        cmdk-root=""
        onKeyDown={(event) => {
          onKeyDown?.(event);
          palette.press(event);
        }}
      >
        {label && (
          <label cmdk-label="" id={`${id}label`} htmlFor={`${id}input`} className="fui-sr-only">
            {label}
          </label>
        )}
        {children}
      </div>
    </CommandContext.Provider>
  );
}

/** A `Command` over the page. The `Command` goes inside it, so that you choose what it filters and how it is named. */
function CommandDialog({
  title,
  description,
  children,
  className,
  showCloseButton = false,
  ...props
}: Omit<ComponentProps<typeof Dialog>, "children"> & {
  title?: string;
  description?: string;
  className?: string;
  showCloseButton?: boolean;
  children: ReactNode;
}) {
  const labels = useLabels("command", LABELS, { title, description });
  return (
    <Dialog {...props}>
      <DialogContent className={classes("fui-command-dialog", className)} showCloseButton={showCloseButton}>
        <DialogHeader className="fui-sr-only">
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>{labels.description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function CommandInput({
  className,
  value,
  onValueChange,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & { value?: string; onValueChange?: (search: string) => void }) {
  const { palette, id, labelled } = useCommand("CommandInput");
  const search = usePalette(palette, palette.search);
  const active = usePalette(palette, palette.active);
  const bare = usePalette(palette, palette.bare);
  useLayoutEffect(() => {
    if (value !== undefined) palette.type(value);
  }, [palette, value]);
  return (
    <div data-slot="command-input-wrapper" className="fui-command-input-wrapper">
      <SearchIcon aria-hidden className="fui-command-input-icon" />
      <input
        data-slot="command-input"
        className={classes("fui-command-input", className)}
        id={`${id}input`}
        aria-labelledby={labelled ? `${id}label` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        {...props}
        cmdk-input=""
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={!bare}
        aria-controls={`${id}list`}
        aria-activedescendant={active}
        value={value ?? search}
        onChange={(event) => {
          if (value === undefined) palette.type(event.currentTarget.value);
          onValueChange?.(event.currentTarget.value);
        }}
      />
    </div>
  );
}

function CommandList({ className, label, children, ...props }: ComponentProps<"div"> & { /** The name of the list, for a screen reader. */ label?: string }) {
  const { palette, id } = useCommand("CommandList");
  const { suggestions } = useLabels("command", LABELS, { suggestions: label });
  const active = usePalette(palette, palette.active);
  const bare = usePalette(palette, palette.bare);
  return (
    <div
      data-slot="command-list"
      className={classes("fui-command-list", className)}
      aria-label={suggestions}
      {...props}
      cmdk-list=""
      id={`${id}list`}
      // A listbox has options. With none left, what it says instead (`CommandEmpty`) is news to a person who does not see it.
      role={bare ? "status" : "listbox"}
      tabIndex={-1}
      aria-activedescendant={active}
    >
      <div cmdk-list-sizer="" ref={palette.list}>
        {children}
      </div>
    </div>
  );
}

/** What the list says when no row matches. */
function CommandEmpty({ className, ...props }: ComponentProps<"div">) {
  const { palette } = useCommand("CommandEmpty");
  if (!usePalette(palette, palette.empty)) return null;
  return <div data-slot="command-empty" className={classes("fui-command-empty", className)} {...props} cmdk-empty="" role="presentation" />;
}

function CommandGroup({
  className,
  heading,
  value = typeof heading === "string" ? heading : undefined,
  forceMount = false,
  children,
  ...props
}: Omit<ComponentProps<"div">, "heading"> & {
  heading?: ReactNode;
  value?: string;
  /** Shown whatever is typed, with every row in it. */
  forceMount?: boolean;
}) {
  const { palette } = useCommand("CommandGroup");
  const id = useId();
  const shown = usePalette(palette, () => forceMount || palette.holds(id));
  const group = useMemo(() => ({ id, forced: forceMount }), [id, forceMount]);
  return (
    <div
      data-slot="command-group"
      className={classes("fui-command-group", className)}
      {...props}
      cmdk-group=""
      data-value={value}
      role="presentation"
      hidden={!shown}
    >
      {heading && (
        <div cmdk-group-heading="" aria-hidden id={`${id}heading`}>
          {heading}
        </div>
      )}
      <div cmdk-group-items="" role="group" aria-labelledby={heading ? `${id}heading` : undefined}>
        <GroupContext.Provider value={group}>{children}</GroupContext.Provider>
      </div>
    </div>
  );
}

/** A hairline between two groups. It goes while something is typed, because the groups move then. */
function CommandSeparator({ className, alwaysRender = false, ...props }: ComponentProps<"div"> & { alwaysRender?: boolean }) {
  const { palette } = useCommand("CommandSeparator");
  const searching = usePalette(palette, () => palette.search() !== "");
  if (searching && !alwaysRender) return null;
  // A listbox may not own a separator, and the groups say what it shows.
  return <div data-slot="command-separator" className={classes("fui-command-separator", className)} {...props} cmdk-separator="" aria-hidden />;
}

/** Data attributes as one loosely typed bag: Base UI's prop types do not list them. */
const attrs = (value: Record<string, unknown>) => value as never;

/**
 * One row. The keys and the pointer mark it, and a click or Enter runs it. With `render={<a href="/inbox" />}` the row is a link,
 * which also opens in a tab of its own.
 */
function CommandItem({
  value,
  keywords = [],
  disabled = false,
  forceMount,
  onSelect,
  "data-checked": checked,
  render,
  className,
  children,
  id: ownId,
  ...props
}: Omit<useRender.ComponentProps<"div">, "onSelect"> & {
  /** What the row is found and named by. Without it, its text. */
  value?: string;
  /** Other words that find it. */
  keywords?: string[];
  disabled?: boolean;
  /** Shown whatever is typed, in the place you gave it. */
  forceMount?: boolean;
  onSelect?: (value: string) => void;
  /** Makes room for a tick, which shows when this is true. */
  "data-checked"?: boolean;
}) {
  const { palette } = useCommand("CommandItem");
  const group = useContext(GroupContext);
  const generatedId = useId();
  const id = ownId ?? generatedId;
  const row = useRef<HTMLDivElement>(null);
  const look = usePalette(palette, () => palette.look(id));

  useLayoutEffect(() => {
    const words = (value ?? row.current?.textContent ?? palette.value(id) ?? "").trim();
    palette.put(id, { value: words, keywords, group: group?.id, forced: forceMount ?? group?.forced ?? false });
    row.current?.setAttribute("data-value", words);
  });
  useLayoutEffect(() => () => palette.drop(id), [palette, id]);

  return useRender({
    enabled: look !== "out",
    render,
    ref: row,
    props: mergeProps<"div">(
      attrs({
        "data-slot": "command-item",
        className: classes("fui-command-item", className),
        id,
        "cmdk-item": "",
        role: "option",
        "aria-disabled": disabled,
        "aria-selected": look === "active",
        "aria-checked": checked,
        "data-disabled": disabled,
        "data-selected": look === "active",
        "data-checked": checked,
        // The focus stays in the input.
        tabIndex: render ? -1 : undefined,
        onMouseDown: (event: MouseEvent) => event.preventDefault(),
        onPointerMove: disabled ? undefined : () => palette.point(id),
        onClick: disabled
          ? undefined
          : () => {
              palette.select(id);
              onSelect?.(palette.value(id)!);
            },
        children: (
          <>
            {children}
            {checked && <CheckIcon aria-hidden className="fui-command-check" />}
          </>
        ),
      }),
      props,
    ),
  });
}

/** The keys that do what the row does, at the end of it. */
function CommandShortcut({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="command-shortcut" className={classes("fui-command-shortcut", className)} {...props} />;
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};
