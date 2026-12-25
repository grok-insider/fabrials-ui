import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Toaster, toast } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { toasterExamples } from "../../apps/site/components/examples/status";

const description =
  "Notices that say what happened, from anywhere in the page: three at most, each as wide as its words, over everything else.";

const meta = {
  title: "Components/Toast",
  component: Toaster,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { position: "bottom-right", closeButton: false },
  argTypes: {
    position: { control: "select", options: ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"] },
  },
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={toasterExamples} title="Toast" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      <Button onClick={() => toast.success("Account saved")} variant="outline">
        Success
      </Button>
      <Button
        onClick={() => toast.error("Could not save the key", { description: "Check the connection and try again." })}
        variant="outline"
      >
        Error
      </Button>
      <Button
        onClick={() =>
          toast.promise(new Promise((resolve) => window.setTimeout(resolve, 1600)), {
            loading: "Revoking key",
            success: "Key revoked",
            error: "Could not revoke the key",
          })
        }
        variant="outline"
      >
        A promise
      </Button>
      <Toaster {...args} />
    </div>
  ),
};
