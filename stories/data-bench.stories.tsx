import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pencil, Trash2 } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DirectionProvider,
  IconButton,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemLink,
  ItemTitle,
  Separator,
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
  Timeline,
  TimelineItem,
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
  list: string;
  table: string;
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
  list: "Models in use",
  table: "Cost of each model",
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
  list: "النماذج المستخدمة",
  table: "تكلفة كل نموذج",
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
      <Card>
        <CardHeader>
          <CardTitle>{words.table}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table aria-label={words.table}>
            <TableHeader>
              <TableRow>
                <TableHead>{words.heads[0]}</TableHead>
                <TableHead numeric>{words.heads[3]}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {words.rows.map((row) => (
                <TableRow key={row.name}>
                  <TableHead scope="row">{row.name}</TableHead>
                  <TableCell numeric>{row.cost}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{words.list}</CardTitle>
        </CardHeader>
        <CardContent>
          <ItemGroup>
            {words.rows.map((row) => (
              <Item current={row.chosen} key={row.name} stretch>
                <ItemContent>
                  <ItemTitle><ItemLink current={row.chosen} href="#model">{row.name}</ItemLink></ItemTitle>
                  <ItemDescription>{row.state}</ItemDescription>
                </ItemContent>
                <ItemActions>{row.cost}</ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </CardContent>
      </Card>
    </>
  );
}

function BothWays({ start, end }: { start: ReactNode; end: ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 32rem), 1fr))", columnGap: "var(--fui-space-8)" }}>
      <Block title="Left to right" description="Every text starts on the line of the plate above.">{start}</Block>
      <Block title="Right to left" description="The same line, on the other side.">
        <div className="catalogue-stack" dir="rtl" lang="ar">
          <DirectionProvider direction="rtl">{end}</DirectionProvider>
        </div>
      </Block>
    </div>
  );
}

export const Lines: Story = {
  render: () => (
    <Page description="Figures, a card, a table and a list one under the other, as a page stacks them, and the same right to left." title="Data on one line" wide>
      <BothWays start={<Plates words={ENGLISH} />} end={<Plates words={ARABIC} />} />
    </Page>
  ),
};

type FactWords = {
  feed: { title: string; all: string; restore: string; events: { title: string; time: string; detail?: string; who?: string; removed?: boolean; tone?: Tone }[] };
  record: { title: string; people: string; plan: string; state: string; role: string; name: string; note: string; edit: string; values: [plan: string, state: string, role: string, name: string, note: string] };
};

const PEOPLE = ["KN", "AL", "MR", "PS", "RK", "LF", "ZO"];

const FACTS: FactWords = {
  feed: {
    title: "Activity in the workspace",
    all: "View all",
    restore: "Restore",
    events: [
      { title: "Import finished", time: "4 min ago", tone: "success", detail: "1,204 messages from two mailboxes, in the order in which they were sent." },
      { title: "A key was removed", time: "12 min ago", tone: "danger", removed: true },
      { title: "Bruno joined", time: "yesterday", who: "BM" },
      { title: "The name of the workspace changed, and the new one needs a second line", time: "2 days ago" },
    ],
  },
  record: {
    title: "Harbour",
    people: "7 members",
    plan: "Plan",
    state: "State",
    role: "Your role",
    name: "Address",
    note: "A term from data that is long enough to wrap",
    edit: "Change the address",
    values: ["Team, 12 seats", "Reachable", "Owner", "harbour.example.test", "What it says needs more than one line of its own, so the first lines stand together and the rest runs on below."],
  },
};

const FACTS_ARABIC: FactWords = {
  feed: {
    title: "نشاط مساحة العمل",
    all: "عرض الكل",
    restore: "استعادة",
    events: [
      { title: "اكتمل الاستيراد", time: "قبل 4 دقائق", tone: "success", detail: "1,204 رسالة من صندوقي بريد، بالترتيب الذي أُرسلت به." },
      { title: "حُذف مفتاح", time: "قبل 12 دقيقة", tone: "danger", removed: true },
      { title: "انضم برونو", time: "أمس", who: "BM" },
      { title: "تغيّر اسم مساحة العمل، والاسم الجديد طويل بما يكفي ليحتاج إلى سطر ثانٍ", time: "قبل يومين" },
    ],
  },
  record: {
    title: "ميناء",
    people: "7 أعضاء",
    plan: "الخطة",
    state: "الحالة",
    role: "دورك",
    name: "العنوان",
    note: "مصطلح من البيانات طويل بما يكفي ليلتف على سطرين",
    edit: "تغيير العنوان",
    values: ["فريق، 12 مقعدًا", "متاح", "مالك", "harbour.example.test", "يحتاج هذا النص إلى أكثر من سطر واحد، فتقف الأسطر الأولى معًا ويستمر الباقي في الأسفل."],
  },
};

function Records({ words: { feed, record } }: { words: FactWords }) {
  const [plan, state, role, name, note] = record.values;
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{feed.title}</CardTitle>
          <CardAction><a href="#all">{feed.all}</a></CardAction>
        </CardHeader>
        <CardContent>
          <Timeline>
            {feed.events.map((event) => (
              <TimelineItem
                actions={event.removed && <Button size="sm" variant="ghost">{feed.restore}</Button>}
                icon={event.removed ? <Trash2 /> : event.who && <Avatar size="xs"><AvatarFallback>{event.who}</AvatarFallback></Avatar>}
                key={event.title}
                time={event.time}
                title={event.title}
                tone={event.tone}
              >
                {event.detail}
              </TimelineItem>
            ))}
          </Timeline>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{record.title}</CardTitle>
        </CardHeader>
        <CardContent className="catalogue-stack">
          <AvatarGroup aria-label={record.people} max={5} role="img">
            {PEOPLE.map((who) => (
              <Avatar key={who}>
                <AvatarFallback>{who}</AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
          <Separator />
          <DescriptionList layout="auto">
            <DescriptionItem><DescriptionTerm>{record.plan}</DescriptionTerm><DescriptionDetails>{plan}</DescriptionDetails></DescriptionItem>
            <DescriptionItem><DescriptionTerm>{record.state}</DescriptionTerm><DescriptionDetails><StatusDot label={state} tone="success" /></DescriptionDetails></DescriptionItem>
            <DescriptionItem><DescriptionTerm>{record.role}</DescriptionTerm><DescriptionDetails><Badge tone="info">{role}</Badge></DescriptionDetails></DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>{record.name}</DescriptionTerm>
              <DescriptionDetails style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-1)" }}>
                <code dir="ltr" style={{ fontFamily: "var(--fui-font-mono)", fontSize: "var(--fui-text-xs)" }}>{name}</code>
                <IconButton label={record.edit} size="icon-sm"><Pencil /></IconButton>
              </DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem><DescriptionTerm>{record.note}</DescriptionTerm><DescriptionDetails>{note}</DescriptionDetails></DescriptionItem>
          </DescriptionList>
        </CardContent>
      </Card>
    </>
  );
}

export const Facts: Story = {
  render: () => (
    <Page description="A feed, the people of a record and its properties, and the same right to left." title="Facts and people" wide>
      <BothWays start={<Records words={FACTS} />} end={<Records words={FACTS_ARABIC} />} />
    </Page>
  ),
};
