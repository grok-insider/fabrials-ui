import type { Meta, StoryObj } from "@storybook/react-vite";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { commandExamples } from "../../apps/site/components/examples/command";

const description = "A list to search and run with the keyboard, in the page or as the palette over it. The focus stays in the input while the arrows move over the rows.";

const meta = {
  title: "Components/Command",
  component: Command,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { label: "Search or run a command", loop: false, shouldFilter: true, disablePointerSelection: false },
} satisfies Meta<typeof Command>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={commandExamples} title="Command" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <Command {...args} style={{ border: "1px solid var(--border)", inlineSize: "min(100%, 26rem)" }}>
      <CommandInput placeholder="Search or run a command" />
      <CommandList>
        <CommandEmpty>Nothing has these letters.</CommandEmpty>
        <CommandGroup heading="Go to">
          <CommandItem>Inbox</CommandItem>
          <CommandItem>Drafts</CommandItem>
        </CommandGroup>
        <CommandGroup heading="Do">
          <CommandItem>
            Write a message <CommandShortcut>C</CommandShortcut>
          </CommandItem>
          <CommandItem disabled>Undo</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};
