"use client";

import { useState, type ReactNode } from "react";
import { AtSign, Eye, FileText, Star, Trash2, UserPlus } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  avatarInitials,
  BulkActions,
  Button,
  CollectionToolbar,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  formatCount,
  formatMoney,
  groupByRecency,
  IconButton,
  Input,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemLink,
  ItemMedia,
  ItemTitle,
  ListBox,
  RelativeTime,
  Spreadsheet,
  StatusDot,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Timeline,
  TimelineItem,
  TruncatedText,
  VirtualList,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

const NOW = new Date(2026, 8, 26, 15);

const HISTORY = [
  { id: "1", title: "Storage migration plan", at: new Date(2026, 8, 26, 11) },
  { id: "2", title: "Welcome email draft", at: new Date(2026, 8, 25, 22) },
  { id: "3", title: "Release notes 0.4", at: new Date(2026, 8, 21) },
  { id: "4", title: "Pricing questions", at: new Date(2026, 8, 3) },
  { id: "5", title: "Offsite agenda", at: new Date(2026, 6, 14) },
  { id: "6", title: "Year in review", at: new Date(2025, 11, 20) },
];

function RecencyDemo() {
  return (
    <Frame width="field">
      <nav aria-label="Conversations" className="grid gap-4">
        {groupByRecency(HISTORY, (item) => item.at, NOW).map((group) => (
          <section aria-label={group.label} key={group.key}>
            <h3 className="text-xs font-medium text-muted-foreground">{group.label}</h3>
            <ul className="text-sm">
              {group.items.map((item) => (
                <li className="flex min-h-8 min-w-0 items-center" key={item.id}>
                  <TruncatedText>{item.title}</TruncatedText>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </Frame>
  );
}

/** Against a fixed clock, so that a server and a browser write the same. In a product, `now` and `timeZone` are left out. */
const ago = (minutes: number) => (
  <RelativeTime date={NOW.getTime() - minutes * 60_000} now={NOW.getTime()} timeZone="Europe/Madrid" />
);

const PEOPLE = [
  { id: "ana", name: "Ana Lopez", role: "Billing" },
  { id: "kai", name: "Kai Nakamura", role: "Support" },
  { id: "priya", name: "Priya Shah", role: "Operations" },
  { id: "tom", name: "Tom Adeyemi", role: "Engineering" },
];

function PersonRow({ person }: { person: (typeof PEOPLE)[number] }) {
  return (
    <>
      <ItemMedia>
        <Avatar size="sm">
          <AvatarFallback>{avatarInitials(person.name)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{person.name}</ItemTitle>
        <ItemDescription>{person.role}</ItemDescription>
      </ItemContent>
    </>
  );
}

function ListBoxDemo() {
  const [picked, setPicked] = useState<string[]>(["kai"]);
  return (
    <Frame width="field">
      <ListBox
        aria-label="People"
        items={PEOPLE}
        getKey={(person) => person.id}
        getTextValue={(person) => person.name}
        selected={picked}
        onSelectedChange={setPicked}
        renderItem={(person) => <PersonRow person={person} />}
      />
    </Frame>
  );
}

const LINES = Array.from({ length: 5000 }, (_, index) => ({
  id: String(index),
  text: `Event ${index + 1}: mailbox synced in ${(index * 37) % 900} ms`,
}));

const LEDGER = {
  sheets: [
    {
      name: "Usage",
      frozen: { rows: 1 },
      columnWidths: [160, 96, 96, 72],
      rows: [
        ["Account", "Requests", "Cost", "Active"],
        ...PEOPLE.map((person, index) => [
          person.name,
          { value: 1200 * (index + 2), text: formatCount(1200 * (index + 2)) },
          { value: 36 * (index + 2), text: formatMoney(36 * (index + 2), { currency: "EUR" }) },
          index % 2 === 0,
        ]),
        [
          "Total",
          { value: 16800, text: formatCount(16800), formula: "SUM(B2:B5)" },
          { value: 504, text: formatMoney(504, { currency: "EUR" }), formula: "SUM(C2:C5)" },
        ],
      ],
    },
    { name: "Notes", rows: [["Costs are the providers' list prices."]] },
  ],
};

export const demos: Record<string, () => ReactNode> = {
  "bulk-actions": () => (
    <Frame>
      <BulkActions count={2}>
        <Button variant="outline" size="sm">
          Archive
        </Button>
      </BulkActions>
      <BulkActions count={0} keepMounted>
        <Button variant="outline" size="sm">
          Archive
        </Button>
      </BulkActions>
    </Frame>
  ),
  "collection-toolbar": () => (
    <Frame>
      <CollectionToolbar
        search={<Input aria-label="Search accounts" placeholder="Search accounts" />}
        actions={<Button variant="outline">Export</Button>}
      />
    </Frame>
  ),
  "description-list": () => (
    <Frame width="form">
      <DescriptionList layout="auto">
        <DescriptionItem>
          <DescriptionTerm>Relay ID</DescriptionTerm>
          <DescriptionDetails>
            <code className="fui-code">relay_7f3a2c</code>
          </DescriptionDetails>
        </DescriptionItem>
        <DescriptionItem>
          <DescriptionTerm>Endpoint</DescriptionTerm>
          <DescriptionDetails>
            <StatusDot tone="success" label="https://relay.example.com" />
          </DescriptionDetails>
        </DescriptionItem>
        <DescriptionItem>
          <DescriptionTerm>Webhook</DescriptionTerm>
          <DescriptionDetails>
            <StatusDot label="Configured, not verified" />
          </DescriptionDetails>
        </DescriptionItem>
      </DescriptionList>
    </Frame>
  ),
  item: () => (
    <Frame width="wide">
      <ItemGroup bordered aria-label="Messages">
        {[
          { id: "a", subject: "Quarterly planning notes", preview: "Ana Ruiz sent the notes from Tuesday.", unread: true },
          { id: "b", subject: "Nightly build 4182 passed", preview: "All 1,204 checks passed.", current: true },
          { id: "c", subject: "Invitation: Design review", preview: "Thursday 14:00 in the small room." },
        ].map((message) => (
          <Item key={message.id} stretch current={message.current} unread={message.unread}>
            <ItemMedia variant="icon">
              <FileText aria-hidden />
            </ItemMedia>
            <ItemContent>
              <ItemTitle render={<h3 />}>
                <ItemLink href="#item" current={message.current}>
                  {message.subject}
                </ItemLink>
              </ItemTitle>
              <ItemDescription>{message.preview}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <IconButton label={`Star: ${message.subject}`}>
                <Star aria-hidden />
              </IconButton>
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </Frame>
  ),
  "list-box": () => <ListBoxDemo />,
  "recency-groups": () => <RecencyDemo />,
  spreadsheet: () => (
    <Frame>
      <Spreadsheet workbook={LEDGER} aria-label="Usage export" height={240} locale="en-GB" />
    </Frame>
  ),
  table: () => (
    <Frame>
      <Table>
        <caption className="sr-only">Accounts</caption>
        <TableHeader>
          <TableRow>
            <TableHead>Account</TableHead>
            <TableHead>Status</TableHead>
            <TableHead numeric>Requests</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>North</TableCell>
            <TableCell>
              <StatusDot tone="success" label="Current" />
            </TableCell>
            <TableCell numeric>2,400</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>South</TableCell>
            <TableCell>
              <StatusDot tone="warning" label="Stale" />
            </TableCell>
            <TableCell numeric>860</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </Frame>
  ),
  timeline: () => (
    <Frame width="wide">
      <Timeline>
        <TimelineItem icon={<Eye aria-hidden />} tone="info" title="@harbour posted" time={ago(4)} fresh>
          The ferry leaves at nine from Monday.
        </TimelineItem>
        <TimelineItem icon={<Trash2 aria-hidden />} tone="danger" title="@harbour deleted a post" time={ago(12)} />
        <TimelineItem icon={<AtSign aria-hidden />} tone="warning" title="@orchard is now @orchardco" time={ago(180)} />
        <TimelineItem icon={<UserPlus aria-hidden />} tone="success" title="@harbour followed @orchardco" time={ago(1800)} />
      </Timeline>
    </Frame>
  ),
  "virtual-list": () => (
    <Frame width="form">
      <VirtualList
        aria-label="Sync events"
        items={LINES}
        getKey={(line) => line.id}
        estimateSize={36}
        height={240}
        renderItem={(line) => <p className="border-b border-separator py-2 text-sm tabular-nums">{line.text}</p>}
      />
    </Frame>
  ),
};
