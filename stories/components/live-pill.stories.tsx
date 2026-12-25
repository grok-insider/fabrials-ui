import type { Meta, StoryObj } from "@storybook/react-vite";
import { Square } from "lucide-react";
import { IconButton, LivePill } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { livePillExamples as examples } from "../../apps/site/components/examples/live";

const description =
  "What a voice is doing, over whatever page it was called from: one line that is heard, understood or lost. It keeps one height, opens as the words come and is still at rest. Where it sits, the key that opens it, Escape and the focus are the host's.";

const meta = {
  title: "Components/Live pill",
  component: LivePill,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { state: "listening", label: "Listening", text: "Move the review to Thursday", settled: 15, level: 0.6 },
  argTypes: {
    state: { control: "inline-radio", options: ["listening", "working", "done", "failed"] },
    level: { control: { type: "range", min: 0, max: 1, step: 0.05 } },
    settled: { control: { type: "range", min: 0, max: 27, step: 1 } },
    action: { control: false },
  },
} satisfies Meta<typeof LivePill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={examples} title="Live pill" />,
};

export const Playground: Story = { parameters: { layout: "padded" } };

export const WithAKey: Story = {
  name: "With a key",
  parameters: { layout: "padded" },
  args: {
    action: (
      <IconButton label="Stop" size="icon-sm" variant="secondary">
        <Square aria-hidden fill="currentColor" strokeWidth={0} />
      </IconButton>
    ),
  },
};
