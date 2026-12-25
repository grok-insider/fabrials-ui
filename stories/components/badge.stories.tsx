import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { badgeExamples } from "../../apps/site/components/examples/status";

const description =
  "A short fact as a tag: tinted by its tone and inked in it, with an icon, a count, or the mark of a state in an outline, a link or a button.";

const meta = {
  title: "Components/Badge",
  component: Badge,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { children: "Verified", tone: "success", variant: "soft", size: "default", dot: false, pulse: false },
  argTypes: {
    tone: { control: "select", options: ["neutral", "info", "success", "warning", "danger"] },
    variant: { control: "inline-radio", options: ["soft", "outline", "solid"] },
    size: { control: "inline-radio", options: ["sm", "default", "lg"] },
    dot: { control: "select", options: [false, true, "hollow"] },
    pulse: { control: "boolean" },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={badgeExamples} title="Badge" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
};
