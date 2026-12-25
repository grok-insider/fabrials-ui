import type { Meta, StoryObj } from "@storybook/react-vite";
import { Table } from "@fabrials/ui";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { tableExamples } from "../../apps/site/components/examples/data";

const description =
  "Records as rows in one plate: a head on an inset band, a hairline between rows, and numbers that line up on their end edge.";

const meta = {
  title: "Components/Table",
  component: Table,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: {},
  argTypes: {},
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={tableExamples} title="Table" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <Table {...args}>
      <TableHeader>
        <TableRow>
          <TableHead>Account</TableHead>
          <TableHead numeric>Requests</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableHead scope="row">Personal</TableHead>
          <TableCell numeric>12,840</TableCell>
        </TableRow>
        <TableRow>
          <TableHead scope="row">Work</TableHead>
          <TableCell numeric>9,312</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};
