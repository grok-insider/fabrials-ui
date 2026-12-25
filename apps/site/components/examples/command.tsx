"use client";

import { useState } from "react";
import { FileText, FolderInput, Inbox, MailOpen, PenLine, Undo2 } from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
  CommandTrigger,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const frame = { border: "1px solid var(--border)", inlineSize: "min(100%, 26rem)" } as const;
const people = [
  { name: "Ada Okafor", address: "ada@example.com" },
  { name: "Bruno Leal", address: "bruno@example.com" },
  { name: "Chen Wei", address: "chen@example.org" },
  { name: "Dana Holm", address: "dana@example.org" },
];

function Palette() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <CommandTrigger fit keys={["mod", "K"]} label="Search or run a command" onClick={() => setOpen(true)} />
      <CommandDialog onOpenChange={setOpen} open={open}>
        <Command label="Search or run a command">
          <CommandInput placeholder="Search or run a command" />
          <CommandList>
            <CommandEmpty>Nothing has these letters.</CommandEmpty>
            <CommandGroup heading="Go to">
              <CommandItem onSelect={close} render={<a href="#palette" />}>
                <Inbox aria-hidden /> Inbox
              </CommandItem>
              <CommandItem onSelect={close} render={<a href="#palette" />}>
                <FileText aria-hidden /> Drafts
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Do">
              <CommandItem onSelect={close}>
                <PenLine aria-hidden /> Write a message <CommandShortcut>C</CommandShortcut>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

function People() {
  const [search, setSearch] = useState("");
  const words = search.trim().toLowerCase();
  const found = people.filter(({ name, address }) => `${name} ${address}`.toLowerCase().includes(words));
  return (
    <Command label="Share with" shouldFilter={false} style={frame}>
      <CommandInput onValueChange={setSearch} placeholder="Name or address" value={search} />
      <CommandList>
        <CommandEmpty>Nobody has that name or address.</CommandEmpty>
        {found.map(({ name, address }) => (
          <CommandItem key={address} value={address}>
            {name}
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}

function Reasons() {
  const [said, setSaid] = useState("Nothing chosen yet.");
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", justifyItems: "start", inlineSize: "100%" }}>
      <Command label="Act on a message" style={frame}>
        <CommandInput placeholder="Act on a message" />
        <CommandList>
          <CommandEmpty>Nothing has these letters.</CommandEmpty>
          <CommandItem onSelect={() => setSaid("Marked as read.")}>
            <MailOpen aria-hidden /> Mark as read
          </CommandItem>
          <CommandItem aria-disabled onSelect={() => setSaid("This mailbox is shared: only its owner can move a message.")}>
            <FolderInput aria-hidden /> Move to a folder
          </CommandItem>
          <CommandItem disabled>
            <Undo2 aria-hidden /> Undo
          </CommandItem>
        </CommandList>
      </Command>
      <p role="status">{said}</p>
    </div>
  );
}

export const commandExamples: ExampleSet = {
  examples: [
    {
      id: "palette",
      title: "Over the page, from a button and a key",
      description:
        "`CommandDialog` is the frame, and a `Command` goes inside it. The key that opens the palette closes it too: `whenTyping`, because the focus is in its field, and `inOverlays` while it is open. A row that goes somewhere is a link, given to `render`. On this page that key is already the search's, so open it from the button.",
      code: `const [open, setOpen] = useState(false);
const close = () => setOpen(false);
useHotkeys({
  "mod+k": { handler: () => setOpen((open) => !open), whenTyping: true, inOverlays: open },
});

<CommandTrigger
  fit
  label="Search or run a command"
  keys={["mod", "K"]}
  onClick={() => setOpen(true)}
/>
<CommandDialog open={open} onOpenChange={setOpen}>
  <Command label="Search or run a command">
    <CommandInput placeholder="Search or run a command" />
    <CommandList>
      <CommandEmpty>Nothing has these letters.</CommandEmpty>
      <CommandGroup heading="Go to">
        <CommandItem render={<Link href="/inbox" />} onSelect={close}>
          <Inbox aria-hidden /> Inbox
        </CommandItem>
        <CommandItem render={<Link href="/drafts" />} onSelect={close}>
          <FileText aria-hidden /> Drafts
        </CommandItem>
      </CommandGroup>
      <CommandGroup heading="Do">
        <CommandItem onSelect={compose}>
          <PenLine aria-hidden /> Write a message <CommandShortcut>C</CommandShortcut>
        </CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
</CommandDialog>`,
      render: () => <Palette />,
    },
    {
      id: "results",
      title: "Results you find yourself",
      description:
        "With `shouldFilter={false}` the list shows the rows you give it, in your order: the answers of a server, for one. `CommandEmpty` is what it says when you give none, that it is searching or that nothing was found. Give each row a `value` that is its own, because two people can have one name.",
      code: `const [search, setSearch] = useState("");
const { people, searching } = usePeople(search);

<Command label="Share with" shouldFilter={false}>
  <CommandInput placeholder="Name or address" value={search} onValueChange={setSearch} />
  <CommandList>
    <CommandEmpty>
      {searching ? "Searching" : "Nobody has that name or address."}
    </CommandEmpty>
    {people.map(({ name, address }) => (
      <CommandItem key={address} value={address} onSelect={shareWith}>
        {name}
      </CommandItem>
    ))}
  </CommandList>
</Command>`,
      render: () => <People />,
      align: "start",
    },
    {
      id: "reason",
      title: "A row that says why it is not available",
      description:
        "`aria-disabled` keeps a row under the keys, a step back, and its `onSelect` says the reason where a screen reader hears it. `disabled` is for a row with nothing to say: the keys go past it.",
      code: `<CommandItem
  aria-disabled
  onSelect={() => setSaid("This mailbox is shared: only its owner can move a message.")}
>
  <FolderInput aria-hidden /> Move to a folder
</CommandItem>
<CommandItem disabled>
  <Undo2 aria-hidden /> Undo
</CommandItem>

<p role="status">{said}</p>`,
      render: () => <Reasons />,
      align: "start",
    },
  ],
};
