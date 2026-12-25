import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger, Field, Input } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { drawerExamples } from "../../apps/site/components/examples/drawer";

const description = "A sheet from the bottom edge of a phone. A finger pulls it down to close it, and it goes with the finger until it is let go.";

const meta = {
  title: "Components/Drawer",
  component: Drawer,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { disablePointerDismissal: false },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={drawerExamples} title="Drawer" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <Drawer {...args}>
      <DrawerTrigger render={<Button variant="outline" />}>Rename account</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Rename account</DrawerTitle>
          <DrawerDescription>The new name shows in the account list.</DrawerDescription>
        </DrawerHeader>
        <Field label="Account alias">{(props) => <Input {...props} defaultValue="Engineering" />}</Field>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
          <DrawerClose render={<Button />}>Save name</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
};
