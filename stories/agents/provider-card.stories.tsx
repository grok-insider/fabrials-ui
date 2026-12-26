import type { Meta, StoryObj } from "@storybook/react-vite";
import { LabelsProvider } from "@fabrials/ui";
import { ProviderCard } from "@fabrials/ai-ui";
import { es } from "../accounts-es";
import { GROK_PROVIDER, NOUS_PROVIDER, NOW, PROVIDER_WITH_COUNT, PROVIDER_WITH_ERROR, PROVIDER_WITHOUT_LIMIT, RESET_CREDITS } from "../accounts-fixtures";
import { Sample, SamplePage } from "../showcase";

const description =
  "How much is left of each limit of an account, and when it comes back. A limit is a bar that changes its tone at 75 and at 90 %, with what is used and of how much in words under it. A limit that the provider does not say has no bar, because a full one or an empty one would be a claim. What failed comes first, the credits that reset a limit come last, and every word is a label.";

const meta = {
  title: "Agents/Provider card",
  component: ProviderCard,
  tags: ["autodocs"],
  parameters: {
    docs: { description: { component: description } },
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

const card = { inlineSize: "100%", maxInlineSize: "24rem" } as const;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => (
    <SamplePage description={description} title="Provider card">
      <Sample description="What is left of the week, the plan, and the credits that start the week again before its time." title="A limit and its reset credits">
        <ProviderCard headingLevel={3} now={NOW} provider={{ ...GROK_PROVIDER, resetInventory: RESET_CREDITS }} style={card} />
      </Sample>
      <Sample description="Past 90% the bar and its share take the tone of danger." title="Almost used up">
        <ProviderCard headingLevel={3} now={NOW} provider={PROVIDER_WITH_COUNT} style={card} />
      </Sample>
      <Sample description="The provider says how much is used and not of how much, so there is no bar." title="A limit nobody reports">
        <ProviderCard headingLevel={3} now={NOW} provider={PROVIDER_WITHOUT_LIMIT} style={card} />
      </Sample>
      <Sample description="What failed comes before the last reading that arrived." title="A provider that did not answer">
        <ProviderCard headingLevel={3} now={NOW} provider={PROVIDER_WITH_ERROR} style={card} />
      </Sample>
      <Sample title="No quota at all">
        <ProviderCard headingLevel={3} provider={NOUS_PROVIDER} style={card} />
      </Sample>
      <Sample description="Words, numbers and times of the language that `LabelsProvider` says." title="In Spanish">
        <LabelsProvider labels={{ accounts: es }} locale="es">
          <ProviderCard headingLevel={3} now={NOW} provider={GROK_PROVIDER} style={card} />
        </LabelsProvider>
      </Sample>
    </SamplePage>
  ),
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => <ProviderCard {...args} style={card} />,
};
