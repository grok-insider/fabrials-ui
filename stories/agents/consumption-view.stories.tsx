import type { Meta, StoryObj } from "@storybook/react-vite";
import { ConsumptionView } from "@fabrials/ai-ui";
import { EMPTY_REPORT, REPORT } from "../accounts-fixtures";
import { Sample, SamplePage } from "../showcase";

const description =
  "What a person's own clients used: the tokens, the known cost and how many sources have data, then one table by day, session, client, model or project. A cost that lacks data says so before its figure, and the state of each source is under the table, so a total is never read as complete when it is not.";

const meta = {
  title: "Agents/Consumption view",
  component: ConsumptionView,
  tags: ["autodocs"],
  parameters: {
    docs: { description: { component: description } },
  },
  args: { report: REPORT, synchronized: false, headingLevel: 2 },
  argTypes: {
    report: { control: false },
    synchronized: { control: "boolean" },
    headingLevel: { control: "inline-radio", options: [1, 2, 3, 4, 5, 6] },
    labels: { control: false },
    locale: { control: "select", options: [undefined, "en", "es", "fr"] },
  },
} satisfies Meta<typeof ConsumptionView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => (
    <SamplePage description={description} title="Consumption view">
      <Sample>
        <ConsumptionView report={REPORT} style={{ inlineSize: "100%" }} />
      </Sample>
      <Sample description="No client has counted anything yet." title="Nothing yet">
        <ConsumptionView headingLevel={3} report={EMPTY_REPORT} style={{ inlineSize: "100%" }} />
      </Sample>
    </SamplePage>
  ),
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxWidth: "48rem" }}>
      <ConsumptionView {...args} report={args.synchronized ? { ...REPORT, sessions: [], projects: [] } : REPORT} />
    </div>
  ),
};
