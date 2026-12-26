"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Archive,
  Bookmark,
  Ellipsis,
  Forward,
  MailOpen,
  Reply,
  Search,
  Star,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignStart,
  Trash2,
  WrapText,
} from "lucide-react";
import {
  Button,
  ButtonGroup,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  FilterChip,
  IconButton,
  type ThemePreference,
  ThemeSwitcher,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

const activeFilters = [
  { field: "owner", label: "Owner", value: "ada@example.org" },
  { field: "type", label: "Type", value: "image/png" },
  {
    field: "workspace",
    label: "Workspace",
    value: "The quarterly planning workspace for the storage migration and the retention review",
  },
];

function FilterChipDemo() {
  const [filters, setFilters] = useState(activeFilters);
  const group = useRef<HTMLDivElement>(null);
  const acted = useRef(false);
  const update = (next: (current: typeof activeFilters) => typeof activeFilters) => {
    acted.current = true;
    setFilters(next);
  };
  // A chip passes the focus to the next one itself. When the last chip, Clear all or Restore goes, it is on the page's body.
  useEffect(() => {
    if (acted.current && document.activeElement === document.body) group.current?.querySelector("button")?.focus();
  }, [filters]);
  return (
    <Frame width="form">
      <div aria-label="Active filters" className="flex min-w-0 flex-wrap items-center gap-2" ref={group} role="group">
        {filters.map((filter) => (
          <FilterChip
            key={filter.field}
            label={filter.label}
            value={filter.value}
            onRemove={() => update((current) => current.filter((item) => item.field !== filter.field))}
          />
        ))}
        {filters.length > 1 ? (
          <Button onClick={() => update(() => [])} size="sm" variant="ghost">
            Clear all
          </Button>
        ) : null}
        {filters.length === 0 ? (
          <>
            <span className="text-sm text-muted-foreground">No filters: every file is listed.</span>
            <Button onClick={() => update(() => activeFilters)} size="sm" variant="outline">
              Restore filters
            </Button>
          </>
        ) : null}
      </div>
    </Frame>
  );
}

function ToggleGroupDemo() {
  const [align, setAlign] = useState(["start"]);
  return (
    <ToggleGroup aria-label="Alignment" value={align} onValueChange={(next) => next.length && setAlign(next)}>
      <ToggleGroupItem aria-label="Start" value="start">
        <TextAlignStart aria-hidden />
      </ToggleGroupItem>
      <ToggleGroupItem aria-label="Centre" value="center">
        <TextAlignCenter aria-hidden />
      </ToggleGroupItem>
      <ToggleGroupItem aria-label="End" value="end">
        <TextAlignEnd aria-hidden />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

function ThemeSwitcherDemo() {
  const [theme, setTheme] = useState<ThemePreference>("system");
  return (
    <div className="flex flex-wrap items-center gap-4">
      <ThemeSwitcher value={theme} onValueChange={setTheme} />
      <ThemeSwitcher value={theme} onValueChange={setTheme} showLabels label="Theme with labels" />
      <span className="text-sm text-muted-foreground" role="status">
        Stored preference: {theme}
      </span>
    </div>
  );
}

function ToggleDemo() {
  const [saved, setSaved] = useState(true);
  const [wrapping, setWrapping] = useState(false);
  return (
    <Frame inline>
      <Toggle pressed={saved} onPressedChange={setSaved}>
        <Bookmark aria-hidden /> Saved
      </Toggle>
      <Toggle variant="outline" pressed={wrapping} onPressedChange={setWrapping}>
        <WrapText aria-hidden /> Wrap lines
      </Toggle>
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  button: () => (
    <Frame inline>
      <Button>Add account</Button>
      <Button variant="outline">View details</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="destructive">Remove</Button>
      <Button disabled>Unavailable</Button>
    </Frame>
  ),
  "button-group": () => (
    <Frame width="fit">
      <ButtonGroup aria-label="Range">
        <Button variant="outline">Day</Button>
        <Button variant="outline">Week</Button>
        <Button variant="outline">Month</Button>
      </ButtonGroup>
    </Frame>
  ),
  "filter-chip": () => <FilterChipDemo />,
  "icon-button": () => (
    <Frame inline>
      <IconButton label="Search" shortcut={["mod", "K"]}>
        <Search aria-hidden />
      </IconButton>
      <IconButton label="Star" variant="outline">
        <Star aria-hidden />
      </IconButton>
      <IconButton label="Archive" variant="outline" textName>
        <Archive aria-hidden />
      </IconButton>
      <IconButton label="Delete" variant="destructive" disabled>
        <Trash2 aria-hidden />
      </IconButton>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <IconButton label="More actions" variant="outline">
              <Ellipsis aria-hidden />
            </IconButton>
          }
        />
        <DropdownMenuContent>
          <DropdownMenuItem>
            <Forward aria-hidden />
            Forward
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Frame>
  ),
  "theme-switcher": () => (
    <Frame width="fit">
      <ThemeSwitcherDemo />
    </Frame>
  ),
  toggle: () => <ToggleDemo />,
  "toggle-group": () => (
    <Frame inline>
      <ToggleGroupDemo />
    </Frame>
  ),
  toolbar: () => (
    <Frame width="wide">
      <Toolbar aria-label="Message actions" variant="bar">
        <ToolbarGroup aria-label="Respond">
          <ToolbarButton label="Reply" variant="secondary" reveal="early">
            <Reply aria-hidden />
          </ToolbarButton>
          <ToolbarButton label="Forward" variant="secondary" reveal="middle" tier="low">
            <Forward aria-hidden />
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator tier="low" />
        <ToolbarGroup aria-label="Organise">
          <ToolbarButton label="Mark as unread" reveal="late">
            <MailOpen aria-hidden />
          </ToolbarButton>
          <ToolbarButton label="Archive" reveal="late">
            <Archive aria-hidden />
          </ToolbarButton>
          <ToolbarButton label="Delete" reveal="late" disabled>
            <Trash2 aria-hidden />
          </ToolbarButton>
        </ToolbarGroup>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <ToolbarButton label="More actions" tier="overflow">
                <Ellipsis aria-hidden />
              </ToolbarButton>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem>
              <Forward aria-hidden />
              Forward
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Toolbar>
    </Frame>
  ),
};
