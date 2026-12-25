"use client";

import type { ReactNode } from "react";
import { Archive, Bookmark, Forward, Reply, Search, Star, Trash2, WrapText } from "lucide-react";
import {
  Button,
  ButtonGroup,
  FilterChip,
  IconButton,
  InlineConfirm,
  ThemeSwitcher,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from "@fabrials/ui";
import { NOOP, Small } from "./parts";

export const specimens: Record<string, () => ReactNode> = {
  button: () => (
    <div className="flex gap-2">
      <Button>Save</Button>
      <Button variant="outline">Cancel</Button>
    </div>
  ),
  "button-group": () => (
    <ButtonGroup aria-label="Range">
      <Button variant="outline">Day</Button>
      <Button variant="outline">Week</Button>
      <Button variant="outline">Month</Button>
    </ButtonGroup>
  ),
  "filter-chip": () => (
    <div className="flex gap-2">
      <FilterChip label="Status" value="Open" onRemove={NOOP} />
      <FilterChip label="Region" value="EU" onRemove={NOOP} />
    </div>
  ),
  "icon-button": () => (
    <div className="flex gap-2">
      <IconButton label="Search">
        <Search aria-hidden />
      </IconButton>
      <IconButton label="Star" variant="outline">
        <Star aria-hidden />
      </IconButton>
      <IconButton label="Archive" variant="secondary">
        <Archive aria-hidden />
      </IconButton>
    </div>
  ),
  "inline-confirm": () => (
    <Small at={0.85}>
      <InlineConfirm autoFocus={false} confirmLabel="Delete" defaultOpen destructive onConfirm={NOOP} title="Delete this key?" />
    </Small>
  ),
  "theme-switcher": () => <ThemeSwitcher onValueChange={NOOP} value="system" />,
  toggle: () => (
    <div className="flex gap-2">
      <Toggle defaultPressed>
        <Bookmark aria-hidden /> Saved
      </Toggle>
      <Toggle>
        <WrapText aria-hidden /> Wrap
      </Toggle>
    </div>
  ),
  "toggle-group": () => (
    <ToggleGroup aria-label="Range" defaultValue={["7d"]}>
      <ToggleGroupItem value="24h">24 h</ToggleGroupItem>
      <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
      <ToggleGroupItem value="30d">30 days</ToggleGroupItem>
    </ToggleGroup>
  ),
  toolbar: () => (
    <Toolbar aria-label="Message actions" variant="bar">
      <ToolbarButton label="Reply">
        <Reply aria-hidden />
      </ToolbarButton>
      <ToolbarButton label="Forward">
        <Forward aria-hidden />
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton label="Archive">
        <Archive aria-hidden />
      </ToolbarButton>
      <ToolbarButton label="Delete">
        <Trash2 aria-hidden />
      </ToolbarButton>
    </Toolbar>
  ),
};
