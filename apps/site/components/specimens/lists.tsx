"use client";

import type { ReactNode } from "react";
import { AtSign, Eye, FileText } from "lucide-react";
import {
  BulkActions,
  Button,
  CollectionToolbar,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  groupByRecency,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
  ListBox,
  RelativeTime,
  SearchInput,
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
  VirtualList,
} from "@fabrials/ui";
import { Small } from "./parts";

const NOW = new Date(2026, 8, 26, 15);

const ago = (minutes: number) => (
  <RelativeTime date={NOW.getTime() - minutes * 60_000} now={NOW.getTime()} style="narrow" timeZone="Europe/Madrid" />
);

const TITLES = [
  { title: "Tide tables", at: new Date(2026, 8, 26, 11) },
  { title: "Release notes", at: new Date(2026, 8, 25, 22) },
];

const SHEET = {
  sheets: [
    {
      name: "Usage",
      columnWidths: [104, 104, 96],
      rows: [
        ["Account", "Requests", "Cost"],
        ["North", 2400, 72],
        ["South", 3600, 108],
        ["West", 860, 24],
      ],
    },
  ],
};

export const specimens: Record<string, () => ReactNode> = {
  "bulk-actions": () => (
    <Small at={0.85}>
      <BulkActions count={2}>
        <Button size="sm" variant="outline">
          Archive
        </Button>
      </BulkActions>
    </Small>
  ),
  "collection-toolbar": () => (
    <Small at={0.65}>
      <CollectionToolbar
        actions={<Button variant="outline">Export</Button>}
        search={<SearchInput aria-label="Search accounts" placeholder="Search" />}
      />
    </Small>
  ),
  "description-list": () => (
    <DescriptionList className="w-full" layout="auto">
      <DescriptionItem>
        <DescriptionTerm>Region</DescriptionTerm>
        <DescriptionDetails>Frankfurt</DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>State</DescriptionTerm>
        <DescriptionDetails>
          <StatusDot label="Current" tone="success" />
        </DescriptionDetails>
      </DescriptionItem>
    </DescriptionList>
  ),
  item: () => (
    <Small at={0.85}>
      <ItemGroup bordered>
        {[
          { subject: "Tide tables", preview: "Two pages for the quay.", unread: true },
          { subject: "Release notes", preview: "Out on Tuesday.", unread: false },
        ].map(({ subject, preview, unread }) => (
          <Item key={subject} unread={unread}>
            <ItemMedia variant="icon">
              <FileText aria-hidden />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{subject}</ItemTitle>
              <ItemDescription>{preview}</ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>
    </Small>
  ),
  "list-box": () => (
    <ListBox
      aria-label="People"
      className="w-full"
      defaultSelected={["Kai Nakamura"]}
      getKey={(name) => name}
      getTextValue={(name) => name}
      items={["Ana Lopez", "Kai Nakamura", "Priya Shah"]}
      renderItem={(name) => name}
    />
  ),
  "recency-groups": () => (
    <div className="grid w-full max-w-36 gap-3">
      {groupByRecency(TITLES, ({ at }) => at, NOW).map((group) => (
        <div className="grid gap-1" key={group.key}>
          <p className="text-xs font-medium text-muted-foreground">{group.label}</p>
          {group.items.map(({ title }) => (
            <p className="text-sm" key={title}>
              {title}
            </p>
          ))}
        </div>
      ))}
    </div>
  ),
  spreadsheet: () => (
    <Small at={0.65}>
      <Spreadsheet aria-label="Usage" height={170} locale="en" workbook={SHEET} />
    </Small>
  ),
  table: () => (
    <Small at={0.85}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Account</TableHead>
            <TableHead numeric>Requests</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>North</TableCell>
            <TableCell numeric>2,400</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>South</TableCell>
            <TableCell numeric>860</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </Small>
  ),
  timeline: () => (
    <Small at={0.85}>
      <Timeline>
        <TimelineItem icon={<Eye aria-hidden />} time={ago(4)} title="@harbour posted" tone="info" />
        <TimelineItem icon={<AtSign aria-hidden />} time={ago(180)} title="@orchard has a new name" tone="warning" />
      </Timeline>
    </Small>
  ),
  "virtual-list": () => (
    <VirtualList
      aria-label="Events"
      className="w-full"
      estimateSize={28}
      getKey={(line) => line}
      height={128}
      items={Array.from({ length: 5000 }, (_, index) => `Event ${index + 1}`)}
      renderItem={(line) => <p className="h-7 text-sm tabular-nums">{line}</p>}
    />
  ),
};
