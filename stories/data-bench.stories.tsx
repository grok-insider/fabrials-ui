import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DirectionProvider,
  Stat,
  StatGroup,
  StatusDot,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  type Tone,
} from "@fabrials/ui";
import { Block, Page } from "./story-frame";

// The pieces that show records and figures, stacked the way a page stacks them: what starts on one line starts on one line, a
// number stays whole, and nothing hidden takes room. Synthetic data.
const meta = {
  title: "Tests/Data",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

type Words = {
  figures: { label: string; value: string; note: string; rose?: string; share?: number }[];
  card: [title: string, description: string, text: string];
  heads: [string, string, string, string];
  rows: { name: string; state: string; tone: Tone; tokens: string; cost: string; chosen?: boolean }[];
  total: [string, string, string];
};

const ENGLISH: Words = {
  figures: [
    { label: "Requests", value: "12,840", note: "vs September", rose: "Up" },
    { label: "Spend", value: "$1,328.00", note: "66% of the budget", share: 66 },
  ],
  card: ["October", "What each model cost, before tax.", "The bill is paid on the first of the month."],
  heads: ["Model", "State", "Tokens", "Cost"],
  rows: [
    { name: "Harbour", state: "Ready", tone: "success", tokens: "41.2 M", cost: "$123.60" },
    { name: "Lantern large, embeddings for search", state: "Rate limited", tone: "warning", tokens: "8.0 M", cost: "$0.96", chosen: true },
    { name: "Quarry", state: "Refused", tone: "danger", tokens: "120.4 M", cost: "$1,203.44" },
  ],
  total: ["Total", "169.6 M", "$1,328.00"],
};

const ARABIC: Words = {
  figures: [
    { label: "الطلبات", value: "12,840", note: "مقارنة بسبتمبر", rose: "ارتفع" },
    { label: "الإنفاق", value: "$1,328.00", note: "66% من الميزانية", share: 66 },
  ],
  card: ["أكتوبر", "تكلفة كل نموذج قبل الضريبة.", "تُدفع الفاتورة في أول الشهر."],
  heads: ["النموذج", "الحالة", "الرموز", "التكلفة"],
  rows: [
    { name: "ميناء", state: "جاهز", tone: "success", tokens: "41,200,000", cost: "$123.60" },
    { name: "فانوس كبير، تضمينات للبحث", state: "محدود مؤقتًا", tone: "warning", tokens: "8,000,000", cost: "$0.96", chosen: true },
    { name: "محجر", state: "مرفوض", tone: "danger", tokens: "120,400,000", cost: "$1,203.44" },
  ],
  total: ["المجموع", "169,600,000", "$1,328.00"],
};

function Plates({ words }: { words: Words }) {
  return (
    <>
      <StatGroup>
        {words.figures.map(({ label, value, note, rose, share }) => (
          <Stat
            delta={rose && "+3.1%"}
            hint={note}
            key={label}
            label={label}
            labels={{ up: rose }}
            meter={share ? { value: share, label: note } : undefined}
            trend={rose ? "up" : undefined}
            value={value}
          />
        ))}
      </StatGroup>
      <Card>
        <CardHeader>
          <CardTitle>{words.card[0]}</CardTitle>
          <CardDescription>{words.card[1]}</CardDescription>
        </CardHeader>
        <CardContent>{words.card[2]}</CardContent>
      </Card>
      <Table aria-label={words.card[0]}>
        <TableHeader>
          <TableRow>
            {words.heads.map((head, index) => <TableHead key={head} numeric={index > 1}>{head}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {words.rows.map((row) => (
            <TableRow data-selected={row.chosen} key={row.name}>
              <TableHead scope="row">{row.name}</TableHead>
              <TableCell><StatusDot label={row.state} tone={row.tone} /></TableCell>
              <TableCell numeric>{row.tokens}</TableCell>
              <TableCell numeric>{row.cost}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableHead colSpan={2} scope="row">{words.total[0]}</TableHead>
            <TableCell numeric>{words.total[1]}</TableCell>
            <TableCell numeric>{words.total[2]}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </>
  );
}

export const Lines: Story = {
  render: () => (
    <Page description="Figures, a card and a table one under the other, as a page stacks them, and the same right to left." title="Data on one line" wide>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 32rem), 1fr))", columnGap: "var(--fui-space-8)" }}>
        <Block title="Left to right" description="Every text starts on the line of the plate above.">
          <Plates words={ENGLISH} />
        </Block>
        <Block title="Right to left" description="The same line, on the other side.">
          <div className="catalogue-stack" dir="rtl" lang="ar">
            <DirectionProvider direction="rtl"><Plates words={ARABIC} /></DirectionProvider>
          </div>
        </Block>
      </div>
    </Page>
  ),
};
