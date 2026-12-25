import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tooltip } from "@fabrials/ui";
import { Button, TooltipContent, TooltipTrigger } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { tooltipExamples } from "../../apps/site/components/examples/structure";

const description =
  "A few words about a control, on hover and on keyboard focus: what it does not say, or the name of an icon.";

const meta = {
  title: "Components/Tooltip",
  component: Tooltip,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: {},
  argTypes: {},
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={tooltipExamples} title="Tooltip" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <Tooltip {...args}>
      <TooltipTrigger render={<Button variant="outline" />}>Sync now</TooltipTrigger>
      <TooltipContent>Reads the new messages only</TooltipContent>
    </Tooltip>
  ),
};
