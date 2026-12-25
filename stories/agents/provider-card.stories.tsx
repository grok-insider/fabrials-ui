import type { Meta, StoryObj } from "@storybook/react-vite";
import { LabelsProvider } from "@fabrials/ui";
import { ProviderCard } from "@fabrials/ai-ui";
import { es } from "../accounts-es";
import { GROK_PROVIDER, NOUS_PROVIDER, NOW, PROVIDER_WITH_COUNT, PROVIDER_WITH_ERROR, PROVIDER_WITHOUT_LIMIT, RESET_CREDITS } from "../accounts-fixtures";

const description =
  "How much is left of each limit of an account, and when it comes back. A limit is a bar that changes its tone at 75 and at 90 %, with what is used and of how much in words under it. A limit that the provider does not say has no bar, because a full one or an empty one would be a claim. What failed comes first, the credits that reset a limit come last, and every word is a label.";

const meta = {
  title: "Agents/Provider card",
  component: ProviderCard,
  tags: ["autodocs"],
  parameters: {
    docs: { description: { component: description } },
    layout: "padded",
  },
  args: {
    provider: { ...GROK_PROVIDER, resetInventory: RESET_CREDITS },
    headingLevel: 2,
    now: NOW,
  },
  argTypes: {
    provider: { control: false },
    headingLevel: { control: "inline-radio", options: [1, 2, 3, 4, 5, 6] },
    labels: { control: false },
    now: { control: false },
    locale: { control: "select", options: [undefined, "en", "es", "fr", "ar"] },
  },
} satisfies Meta<typeof ProviderCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const shell = { maxWidth: "24rem", display: "grid", gap: "var(--fui-space-4)" } as const;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div style={shell}>
      <ProviderCard now={NOW} provider={{ ...GROK_PROVIDER, resetInventory: RESET_CREDITS }} />
      <ProviderCard now={NOW} provider={PROVIDER_WITH_COUNT} />
      <ProviderCard now={NOW} provider={PROVIDER_WITHOUT_LIMIT} />
      <ProviderCard now={NOW} provider={PROVIDER_WITH_ERROR} />
      <ProviderCard provider={NOUS_PROVIDER} />
      <LabelsProvider labels={{ accounts: es }} locale="es">
        <ProviderCard now={NOW} provider={GROK_PROVIDER} />
      </LabelsProvider>
    </div>
  ),
};

export const Playground: Story = {
  render: (args) => (
    <div style={shell}>
      <ProviderCard {...args} />
    </div>
  ),
};
