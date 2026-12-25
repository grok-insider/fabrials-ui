import type { Meta, StoryObj } from "@storybook/react-vite";
import { Switch } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { switchExamples } from "../../apps/site/components/examples/forms";

const description =
  "A setting that applies at once: an outline when it is off, filled with Stormlight when it is on. With a label the switch and its words are one target.";

const meta = {
  title: "Components/Switch",
  component: Switch,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { label: "Quota resets", description: "A desktop notice when a quota resets.", labelPosition: "end", defaultChecked: true, disabled: false },
  argTypes: { label: { control: "text" }, description: { control: "text" }, labelPosition: { control: "inline-radio", options: ["start", "end"] } },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={switchExamples} title="Switch" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxWidth: "26rem" }}>
      <Switch {...args} />
    </div>
  ),
};
