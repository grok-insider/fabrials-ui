"use client";

import { CircleAlert } from "lucide-react";
import {
  Button,
  Checkbox,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

export const popoverExamples: ExampleSet = {
  examples: [
    {
      id: "status",
      title: "A status behind an icon",
      description:
        "In a header or a toolbar, a state that takes a sentence and one thing to do about it. The button has the whole status as its name, because a screen reader sees no icon, and the icon has the ink of the state.",
      code: `<Popover>
  <PopoverTrigger
    aria-label="Permissions: some actions are not available"
    render={<Button variant="ghost" size="icon" />}
  >
    <CircleAlert aria-hidden style={{ color: "var(--fui-warning-ink)" }} />
  </PopoverTrigger>
  <PopoverContent align="start">
    <PopoverHeader>
      <PopoverTitle>Permissions</PopoverTitle>
      <PopoverDescription>Some actions are not available on this account.</PopoverDescription>
    </PopoverHeader>
    <Button variant="outline" size="sm">Ask for access</Button>
  </PopoverContent>
</Popover>`,
      render: () => (
        <Popover>
          <PopoverTrigger
            aria-label="Permissions: some actions are not available"
            render={<Button variant="ghost" size="icon" />}
          >
            <CircleAlert aria-hidden style={{ color: "var(--fui-warning-ink)" }} />
          </PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader>
              <PopoverTitle>Permissions</PopoverTitle>
              <PopoverDescription>Some actions are not available on this account.</PopoverDescription>
            </PopoverHeader>
            <Button variant="outline" size="sm">
              Ask for access
            </Button>
          </PopoverContent>
        </Popover>
      ),
    },
    {
      id: "close",
      title: "A panel with an X",
      description:
        "For a panel that stays open while a person tries what is in it. `PopoverClose` is the X of a dialog and stays in the corner while the panel scrolls. Put it last in `PopoverContent`, so that the focus lands on the content first. A `PopoverHeader` leaves it room.",
      code: `<Popover>
  <PopoverTrigger render={<Button variant="outline" />}>Columns</PopoverTrigger>
  <PopoverContent align="start">
    <PopoverHeader>
      <PopoverTitle>Columns</PopoverTitle>
    </PopoverHeader>
    {columns.map((column) => (
      <Checkbox key={column} label={column} defaultChecked />
    ))}
    <PopoverClose />
  </PopoverContent>
</Popover>`,
      render: () => (
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Columns</PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader>
              <PopoverTitle>Columns</PopoverTitle>
            </PopoverHeader>
            {["Owner", "Size", "Last change"].map((column) => (
              <Checkbox defaultChecked key={column} label={column} />
            ))}
            <PopoverClose />
          </PopoverContent>
        </Popover>
      ),
    },
    {
      id: "room",
      title: "Never taller than the room it has",
      description:
        "A panel has the room there is between its button and the edge of the window, and scrolls inside it. This one has twelve rows: make the window short to see it.",
      code: `<Popover>
  <PopoverTrigger render={<Button variant="outline" />}>Folders</PopoverTrigger>
  <PopoverContent align="start">
    <PopoverHeader>
      <PopoverTitle>Folders to keep in step</PopoverTitle>
    </PopoverHeader>
    {folders.map((folder) => (
      <Checkbox key={folder} label={folder} />
    ))}
    <PopoverClose />
  </PopoverContent>
</Popover>`,
      render: () => (
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Folders</PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader>
              <PopoverTitle>Folders to keep in step</PopoverTitle>
            </PopoverHeader>
            {[
              "Inbox",
              "Starred",
              "Receipts",
              "Travel",
              "House",
              "School",
              "Harbour",
              "Suppliers",
              "Insurance",
              "Taxes",
              "Recipes",
              "Archive",
            ].map((folder) => (
              <Checkbox defaultChecked={folder === "Inbox"} key={folder} label={folder} />
            ))}
            <PopoverClose />
          </PopoverContent>
        </Popover>
      ),
    },
  ],
};
