import type { Meta, StoryObj } from "@storybook/react-vite";
import { ToolCall } from "@fabrials/ai-ui";
import { Button } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { toolCallExamples } from "../../apps/site/components/examples/tool-call";

const description =
  "A tool call inside an answer: one row that says the tool's name and its state, and opens onto what it was given and what it answered. It opens by itself when it asks, when it fails and when it is not allowed.";

const meta = {
  title: "Agents/Tool call",
  component: ToolCall,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: {
    name: "search_docs",
    state: "done",
    duration: 1_240,
    input: { query: "refund policy", limit: 5 },
    output: { matches: 2, sources: ["billing.md", "returns.md"] },
  },
  argTypes: {
    state: { control: "inline-radio", options: ["pending", "approval", "running", "done", "error", "denied"] },
    error: { control: "text" },
    icon: { control: false },
    actions: { control: false },
  },
} satisfies Meta<typeof ToolCall>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Agents" set={toolCallExamples} title="Tool call" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxWidth: "32rem" }}>
      <ToolCall {...args} />
    </div>
  ),
};

export const Approval: Story = {
  ...Playground,
  args: {
    name: "run_command",
    state: "approval",
    input: "bun run migrate --table invoices --batch 4018",
    output: undefined,
    duration: undefined,
    actions: (
      <>
        <Button size="sm">Allow once</Button>
        <Button size="sm" variant="outline">
          Always allow
        </Button>
        <Button size="sm" variant="ghost">
          Don&apos;t allow
        </Button>
      </>
    ),
  },
};
