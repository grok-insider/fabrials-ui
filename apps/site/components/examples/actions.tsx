"use client";

import { useState } from "react";
import { Copy, Download, Plus, RefreshCw, Search, Settings2, Trash2 } from "lucide-react";
import {
  Button,
  ButtonGroup,
  IconButton,
  Kbd,
  KbdGroup,
  ThemeSwitcher,
  ToggleGroup,
  ToggleGroupItem,
  buttonVariants,
  type ThemePreference,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-3)" } as const;
const column = { display: "grid", gap: "var(--fui-space-4)", justifyItems: "start" } as const;

function SavingButton() {
  const [saving, setSaving] = useState(false);
  return (
    <Button
      loading={saving}
      loadingLabel="Saving"
      onClick={() => {
        setSaving(true);
        window.setTimeout(() => setSaving(false), 1600);
      }}
    >
      Save changes
    </Button>
  );
}

function Range() {
  const [range, setRange] = useState(["7d"]);
  return (
    <ToggleGroup aria-label="Range" onValueChange={(next) => next.length > 0 && setRange(next)} value={range}>
      <ToggleGroupItem value="24h">24 h</ToggleGroupItem>
      <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
      <ToggleGroupItem value="30d">30 days</ToggleGroupItem>
    </ToggleGroup>
  );
}

function Theme() {
  const [theme, setTheme] = useState<ThemePreference>("system");
  return <ThemeSwitcher onValueChange={setTheme} value={theme} />;
}

export const buttonExamples: ExampleSet = {
  examples: [
    {
      id: "variants",
      title: "One primary, quiet alternatives",
      description:
        "`variant` sets the weight of an action. `default` is ink, the one primary action of a task; `accent` (Stormlight) only when one action must stand out on a page; `outline` and `secondary` are the alternatives; `ghost` sits in toolbars; `destructive` removes; `link` reads as a link.",
      code: `<Button>Add account</Button>
<Button variant="accent">Connect to Fabrials</Button>
<Button variant="outline">View details</Button>
<Button variant="secondary">Export</Button>
<Button variant="ghost">Cancel</Button>
<Button variant="destructive">Revoke key</Button>
<Button variant="link">Read the guide</Button>`,
      render: () => (
        <div style={row}>
          <Button>Add account</Button>
          <Button variant="accent">Connect to Fabrials</Button>
          <Button variant="outline">View details</Button>
          <Button variant="secondary">Export</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive">Revoke key</Button>
          <Button variant="link">Read the guide</Button>
        </div>
      ),
    },
    {
      id: "sizes",
      title: "Sizes",
      description:
        "`size` is `sm` (32 px), `default` (40 px) or `lg` (44 px), the same three as every field, so a button lines up with the input beside it. All are 44 px on touch screens: pick by the density of the surface, not by the importance of the action. `xs` (28 px) is for a key inside another control.",
      code: `<Button size="sm" variant="outline">Small</Button>
<Button variant="outline">Default</Button>
<Button size="lg" variant="outline">Large</Button>`,
      render: () => (
        <div style={row}>
          <Button size="sm" variant="outline">
            Small
          </Button>
          <Button variant="outline">Default</Button>
          <Button size="lg" variant="outline">
            Large
          </Button>
        </div>
      ),
    },
    {
      id: "icons",
      title: "With an icon",
      description:
        "Put the icon before the label, as a child. It takes the button's ink and size; mark it `aria-hidden`, since the label already names the action.",
      code: `<Button>
  <Plus aria-hidden /> Add account
</Button>
<Button variant="outline">
  <Download aria-hidden /> Export CSV
</Button>`,
      render: () => (
        <div style={row}>
          <Button>
            <Plus aria-hidden /> Add account
          </Button>
          <Button variant="outline">
            <Download aria-hidden /> Export CSV
          </Button>
          <Button variant="ghost">
            <RefreshCw aria-hidden /> Refresh
          </Button>
        </div>
      ),
    },
    {
      id: "loading",
      title: "Busy and unavailable",
      description:
        "`loading` adds the busy mark, sets `aria-busy` and blocks repeated presses while the button keeps its place in the tab order; `loadingLabel` says what it is doing meanwhile. `disabled` is for an action that cannot happen yet: say why next to it.",
      code: `<Button loading={saving} loadingLabel="Saving" onClick={save}>
  Save changes
</Button>
<Button disabled variant="outline">Publish</Button>`,
      render: () => (
        <div style={row}>
          <SavingButton />
          <Button disabled variant="outline">
            Publish
          </Button>
        </div>
      ),
    },
    {
      id: "render",
      title: "A link that looks like a button",
      description:
        "`render` swaps the element while keeping the look: a navigation to another page is an anchor, so it opens in a new tab, shows its address and is read as a link. Where only the look is needed, `buttonVariants` gives its classes to any link.",
      code: `<Button render={<a href="/docs/installation" />} variant="outline">
  Install
</Button>
<a className={buttonVariants({ variant: "ghost" })} href="/changelog">
  What changed
</a>`,
      render: () => (
        <div style={row}>
          <Button render={<a href="#example-render" />} variant="outline">
            Install
          </Button>
          <a className={buttonVariants({ variant: "ghost" })} href="#example-render">
            What changed
          </a>
        </div>
      ),
    },
  ],
};

export const iconButtonExamples: ExampleSet = {
  examples: [
    {
      id: "label",
      title: "Always named",
      description:
        "An icon is not a name: `label` is required. It becomes the button's accessible name and the tooltip that appears on hover and on keyboard focus.",
      code: `<IconButton label="Search">
  <Search aria-hidden />
</IconButton>`,
      render: () => (
        <div style={row}>
          <IconButton label="Search">
            <Search aria-hidden />
          </IconButton>
          <IconButton label="Copy the key" variant="outline">
            <Copy aria-hidden />
          </IconButton>
          <IconButton label="Remove" variant="destructive">
            <Trash2 aria-hidden />
          </IconButton>
        </div>
      ),
    },
    {
      id: "shortcut",
      title: "With its shortcut",
      description:
        "`shortcut` shows the keys in the tooltip and exposes them as `aria-keyshortcuts`. `mod` is ⌘ on Apple systems and Ctrl elsewhere. A sequence pressed one key after another is `{ keys, sequence: true }`.",
      code: `<IconButton label="Search" shortcut={["mod", "K"]}>
  <Search aria-hidden />
</IconButton>
<IconButton label="Settings" shortcut={{ keys: ["g", "s"], sequence: true }}>
  <Settings2 aria-hidden />
</IconButton>`,
      render: () => (
        <div style={row}>
          <IconButton label="Search" shortcut={["mod", "K"]}>
            <Search aria-hidden />
          </IconButton>
          <IconButton label="Settings" shortcut={{ keys: ["g", "s"], sequence: true }}>
            <Settings2 aria-hidden />
          </IconButton>
        </div>
      ),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "`size` is `sm` (32 px), `default` (40 px) or `lg` (44 px), as tall as the button or the field beside it, and 44 px on touch.",
      code: `<IconButton label="Refresh" size="sm">…</IconButton>
<IconButton label="Refresh">…</IconButton>
<IconButton label="Refresh" size="lg">…</IconButton>`,
      render: () => (
        <div style={row}>
          {(["sm", "default", "lg"] as const).map((size) => (
            <IconButton key={size} label={`Refresh, ${size}`} size={size} variant="outline">
              <RefreshCw aria-hidden />
            </IconButton>
          ))}
        </div>
      ),
    },
    {
      id: "loading",
      title: "Busy, with its name",
      description: "While it is `loading` the mark takes the icon's place, a second press does nothing, and the button keeps its name, its size and the focus.",
      code: `<IconButton label="Refresh" loading={refreshing} onClick={refresh}>
  <RefreshCw aria-hidden />
</IconButton>`,
      render: () => (
        <IconButton label="Refresh" loading variant="outline">
          <RefreshCw aria-hidden />
        </IconButton>
      ),
    },
  ],
};

export const toggleGroupExamples: ExampleSet = {
  examples: [
    {
      id: "single",
      title: "One choice",
      description:
        "`value` is an array, also for a single choice. Pressing the chosen key again empties it, so a group that always has an answer ignores that.",
      code: `const [range, setRange] = useState(["7d"]);

<ToggleGroup aria-label="Range" value={range} onValueChange={(next) => next.length > 0 && setRange(next)}>
  <ToggleGroupItem value="24h">24 h</ToggleGroupItem>
  <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
  <ToggleGroupItem value="30d">30 days</ToggleGroupItem>
</ToggleGroup>`,
      render: () => <Range />,
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "`size` is the height of the whole group: `sm` (32 px), `default` (40 px) or `lg` (44 px), as tall as the button or the field beside it. The group is as wide as its keys.",
      code: `<ToggleGroup size="sm" defaultValue={["list"]}>…</ToggleGroup>
<ToggleGroup size="lg" defaultValue={["list"]}>…</ToggleGroup>`,
      render: () => (
        <div style={column}>
          {(["sm", "default", "lg"] as const).map((size) => (
            <ToggleGroup aria-label={`View, ${size}`} defaultValue={["list"]} key={size} size={size}>
              <ToggleGroupItem value="list">List</ToggleGroupItem>
              <ToggleGroupItem value="board">Board</ToggleGroupItem>
              <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
            </ToggleGroup>
          ))}
        </div>
      ),
    },
    {
      id: "theme",
      title: "The theme choice",
      description: "`ThemeSwitcher` is the same control with the three theme icons. It only reports the choice: the host stores it and sets `.dark` on the root.",
      code: `<ThemeSwitcher value={theme} onValueChange={setTheme} />`,
      render: () => <Theme />,
    },
    {
      id: "group",
      title: "Buttons side by side",
      description: "`ButtonGroup` joins related actions into one shape; unlike a toggle group nothing stays pressed.",
      code: `<ButtonGroup aria-label="Refresh">
  <Button variant="outline"><RefreshCw aria-hidden /> Refresh</Button>
  <Button variant="outline">Every 5 min</Button>
</ButtonGroup>`,
      render: () => (
        <ButtonGroup aria-label="Refresh">
          <Button variant="outline">
            <RefreshCw aria-hidden /> Refresh
          </Button>
          <Button variant="outline">Every 5 min</Button>
        </ButtonGroup>
      ),
    },
  ],
};

export const kbdExamples: ExampleSet = {
  examples: [
    {
      id: "keys",
      title: "Keys and combinations",
      description:
        "`Kbd` is one key. `KbdGroup` holds a combination; `<Kbd mod />` is ⌘ on Apple systems and Ctrl elsewhere, so one line serves both.",
      code: `<KbdGroup>
  <Kbd mod />
  <Kbd>K</Kbd>
</KbdGroup>`,
      render: () => (
        <p style={{ margin: 0 }}>
          Open the palette with{" "}
          <KbdGroup>
            <Kbd mod />
            <Kbd>K</Kbd>
          </KbdGroup>
        </p>
      ),
    },
    {
      id: "sequence",
      title: "One after the other",
      description: "`sequence` puts \"then\" between the keys, for shortcuts pressed in turn.",
      code: `<KbdGroup sequence>
  <Kbd>g</Kbd>
  <Kbd>i</Kbd>
</KbdGroup>`,
      render: () => (
        <p style={{ margin: 0 }}>
          Go to the inbox with{" "}
          <KbdGroup sequence>
            <Kbd>g</Kbd>
            <Kbd>i</Kbd>
          </KbdGroup>
        </p>
      ),
    },
    {
      id: "button",
      title: "In a button",
      description:
        "In a button a key takes a softer tint of the label's ink. Hide the keys from a screen reader and say them once in `aria-keyshortcuts`, so the button keeps its name.",
      code: `<Button aria-keyshortcuts="C">
  Compose <Kbd aria-hidden>C</Kbd>
</Button>`,
      render: () => (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--fui-space-2)" }}>
          <Button aria-keyshortcuts="C">
            Compose <Kbd aria-hidden>C</Kbd>
          </Button>
          <Button aria-keyshortcuts="/" variant="outline">
            Search <Kbd aria-hidden>/</Kbd>
          </Button>
        </div>
      ),
    },
  ],
};
