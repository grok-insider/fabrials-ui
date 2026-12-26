import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Inbox, LayoutDashboard, ListFilter, Sparkles, Users } from "lucide-react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardCaption,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  CornerMarks,
  GridGuides,
  Meter,
  PageHeader,
  ProductLockup,
  SectionHeader,
  SeriesChart,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  Snippet,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToggleGroup,
  ToggleGroupItem,
  formatCount,
} from "@fabrials/ui";
import { Sample, SamplePage } from "./showcase";
import { Directory, FabrialsHeader } from "./site";
import "./pages.css";

const meta = {
  title: "Patterns/Instrument",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

// ------------------------------------------------------------------ an installation page

const tools = [
  { name: "Spanreed", text: "What your AI coding subscriptions use and cost, from the terminal or the tray. For macOS, Linux and Windows.", link: "Install Spanreed", href: "#top" },
  { name: "Syl", text: "Lets your agents drive and test desktop, browser and Android apps. For Linux and Windows.", link: "Read the Syl docs", href: "#products" },
  { name: "ai.fabrials.com", text: "A hosted relay for Grok, Cursor and Nous, with a limit for each key.", link: "Open the relay", href: "#products" },
  { name: "Usage AI", text: "What Spanreed users choose to share, added up every week.", link: "See this week", href: "#usage" },
];

const quotas = [
  { label: "Claude Max, this week", value: 64, hint: "Starts again on Friday at 09:00" },
  { label: "Codex Pro, this week", value: 21, hint: "Starts again on Monday at 14:00" },
  { label: "SuperGrok, today", value: 88, hint: "Starts again at 02:00" },
];

const week = [
  { day: "Mon", requests: 412_000 },
  { day: "Tue", requests: 538_000 },
  { day: "Wed", requests: 601_000 },
  { day: "Thu", requests: 577_000 },
  { day: "Fri", requests: 649_000 },
  { day: "Sat", requests: 318_000 },
  { day: "Sun", requests: 244_000 },
];

function Landing() {
  return (
    <div className="pg-site" id="top">
      <FabrialsHeader />
      <main>
        <section aria-labelledby="install-title" className="pg-hero">
          <div className="pg-columns">
            <div className="pg-lead">
              <h1 id="install-title">Install Spanreed</h1>
              <p>See how much of your coding subscriptions is left, in the terminal or in the tray.</p>
              <Snippet>curl -fsSL https://fabrials.com/install/spanreed.sh | sh</Snippet>
              <a className="fui-link" href="#products">
                Browse all tools
              </a>
            </div>
            <Card>
              <CardHeader>
                <CardTitle>In the tray</CardTitle>
              </CardHeader>
              <CardContent className="pg-stack">
                {quotas.map((quota) => (
                  <Meter key={quota.label} variant="ruler" {...quota} />
                ))}
              </CardContent>
              <CardCaption>Read 2 minutes ago</CardCaption>
            </Card>
          </div>
        </section>
        <section aria-label="All tools" className="pg-section" id="products">
          <PageHeader headingLevel={2} title="All tools" />
          <Directory entries={tools} />
        </section>
        <section aria-label="Usage AI" className="pg-section" id="usage">
          <div className="pg-columns">
            <PageHeader
              headingLevel={2}
              title="3.3 million requests in week 45"
              description="They come from 1,284 people in 9 countries who share their usage, and are 6% more than the week before. Half of them spent over $4.12 a day."
            />
            <Card>
              <CardHeader>
                <CardTitle as="h3">Requests per day</CardTitle>
              </CardHeader>
              <CardContent>
                <SeriesChart
                  caption="Requests per day, week 45 of 2026"
                  data={week}
                  height={200}
                  series={[{ key: "requests", label: "Requests" }]}
                  xKey="day"
                  yFormat={(value) => formatCount(value, { compact: true })}
                />
              </CardContent>
              <CardCaption>
                <span>November 2 to 8, 2026</span>
                <span>Most on Friday, 649K</span>
              </CardCaption>
            </Card>
          </div>
        </section>
      </main>
      <footer className="pg-foot">
        <span>Fabrials makes tools for coding agents.</span>
      </footer>
    </div>
  );
}

// ------------------------------------------------------------------ the first page of an app

const nav = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Senders", icon: Users, badge: "1,206" },
  { label: "Cleanup", icon: Sparkles },
];

const received = [
  ["Oct 23", 142, 38], ["Oct 24", 168, 41], ["Oct 25", 96, 22], ["Oct 26", 88, 17], ["Oct 27", 151, 44],
  ["Oct 28", 173, 52], ["Oct 29", 160, 47], ["Oct 30", 181, 39], ["Oct 31", 149, 35], ["Nov 1", 92, 19],
  ["Nov 2", 84, 15], ["Nov 3", 166, 49], ["Nov 4", 188, 56], ["Nov 5", 121, 31],
].map(([day, bulk, personal]) => ({ day, bulk, personal }));

const senders = [
  { name: "Northwind Weekly", address: "weekly@news.northwind.example", messages: 1874, unread: 1502, last: "3 hours ago", way: "In one click" },
  { name: "Contoso Deals", address: "deals@mail.contoso.example", messages: 1611, unread: 1590, last: "Yesterday", way: "In one click" },
  { name: "Forum digest", address: "digest@forum.example", messages: 929, unread: 412, last: "Nov 2", way: "By email" },
  { name: "Fabrikam Updates", address: "updates@fabrikam.example", messages: 727, unread: 18, last: "Oct 29", way: "On its site" },
  { name: "Bank alerts", address: "alerts@bank.example", messages: 622, unread: 0, last: "Today" },
];

function Workspace() {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <ProductLockup product="Palanaeum" tagline="Mail steward" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Mail</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.map((item) => (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton isActive={item.active} tooltip={item.label}>
                      <item.icon aria-hidden />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Setup</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Accounts">
                    <Inbox aria-hidden />
                    <span>Accounts</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>3</SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Rules">
                    <ListFilter aria-hidden />
                    <span>Rules</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <Meter className="pg-side-meter" hint="412 MB of 2 GB" label="Header index" max={2048} showValue={false} value={412} variant="ruler" />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="fui-workspace-header">
          <SidebarTrigger />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>Mail</BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Overview</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <Button className="pg-end" size="sm" variant="outline">
            Sync now
          </Button>
        </header>
        <div className="pg-app">
          <PageHeader title="Overview" description={"Of your 28,714 messages, 19,930 are bulk mail. Synced 2\u00a0minutes ago."} />
          <Alert layout="inline" tone="danger">
            <AlertTitle>ana.old@mail.example stopped syncing on November 3</AlertTitle>
            <AlertDescription>Its server refuses the password.</AlertDescription>
            <AlertAction>
              <Button size="sm" variant="outline">
                Change the password
              </Button>
            </AlertAction>
          </Alert>
          <section>
            <SectionHeader title="Who fills your mailbox" description="The five senders with the most messages, and how to leave each." />
            <Table aria-label="Who fills your mailbox">
              <TableHeader>
                <TableRow>
                  <TableHead>Sender</TableHead>
                  <TableHead numeric>Messages</TableHead>
                  <TableHead numeric>Unread</TableHead>
                  <TableHead>Last message</TableHead>
                  <TableHead>Unsubscribe</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {senders.map(({ name, address, messages, unread, last, way }) => (
                  <TableRow key={address}>
                    <TableHead scope="row">
                      {name}
                      <span className="pg-second">{address}</span>
                    </TableHead>
                    <TableCell numeric>{formatCount(messages)}</TableCell>
                    <TableCell numeric>{formatCount(unread)}</TableCell>
                    <TableCell>{last}</TableCell>
                    <TableCell>
                      {way ? (
                        <Button aria-label={`Unsubscribe from ${name}: ${way}`} size="sm" variant="outline">
                          {way}
                        </Button>
                      ) : (
                        <span className="pg-second">Not offered</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
          <Card>
            <CardHeader>
              <CardTitle>Mail received per day</CardTitle>
            </CardHeader>
            <CardContent>
              <SeriesChart
                caption="Mail received per day, bulk and personal, last 14 days"
                data={received}
                height={224}
                series={[
                  { key: "bulk", label: "Bulk" },
                  { key: "personal", label: "Personal" },
                ]}
                stacked
                xKey="day"
              />
            </CardContent>
            <CardCaption>
              <span>Last 14 days, local time</span>
              <span>Most on November 4, 244 messages</span>
            </CardCaption>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

// ------------------------------------------------------------------ the pieces of a figure

const readings = ["14:32 UTC", "14:47 UTC", "15:02 UTC"];

function Answers() {
  const [step, setStep] = useState(0);
  return (
    <div className="pg-stack pg-narrow">
      <div className="fui-actions">
        <Button size="sm" variant="outline" onClick={() => setStep((n) => n + 1)}>
          Sync now
        </Button>
        <span className="pg-second">Last sync {readings[step % 3]}</span>
      </div>
      <Meter label="Weekly quota" value={[21, 64, 88][step % 3]!} variant="ruler" />
      <ToggleGroup aria-label="Range" defaultValue={["7d"]}>
        <ToggleGroupItem value="24h">24 h</ToggleGroupItem>
        <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
        <ToggleGroupItem value="30d">30 days</ToggleGroupItem>
      </ToggleGroup>
      <Checkbox defaultChecked label="Synchronize history" />
      <div className="fui-actions">
        <Button loading loadingLabel="Saving">
          Save
        </Button>
        <Spinner label="Reading INBOX" />
      </div>
    </div>
  );
}

function Pieces() {
  return (
    <SamplePage title="Instrument pieces" description="Rulers, captions and drawing marks, for a figure that needs them.">
      <Sample description="A reading moves to its new value, and a choice slides to what is pressed." title="Motion that answers">
        <Answers />
      </Sample>
      <Sample description="The marks sit on the corners of a plate, like registration marks round a print. Once in a page at most." title="Corner marks and a caption">
        <CornerMarks className="pg-narrow">
          <Card>
            <CardHeader>
              <CardTitle as="h3">Section of the relay</CardTitle>
            </CardHeader>
            <CardContent>Requests come in on the left, and each account is one line on the right.</CardContent>
            <CardCaption>
              <span>Seen from above</span>
              <span>1 to 50</span>
            </CardCaption>
          </Card>
        </CornerMarks>
      </Sample>
      <Sample description="A share or a level: inked up to the value, with a mark at it. The mark turns amber at 75% and red at 90%." title="Meter as a ruler">
        <div className="pg-stack pg-narrow">
          <Meter label="Quota" value={21} variant="ruler" />
          <Meter label="Disk" value={82} variant="ruler" />
          <Meter label="Monthly budget" value={94} variant="ruler" />
        </div>
      </Sample>
      <Sample description="The columns of a page, drawn behind a hero. Hidden under 768 px." title="Grid guides">
        <div className="pg-guides">
          <GridGuides />
        </div>
      </Sample>
    </SamplePage>
  );
}

export const LandingPage: Story = { name: "Landing", render: () => <Landing /> };
export const WorkspacePage: Story = { name: "Workspace", render: () => <Workspace /> };
export const PiecesPage: Story = { name: "Pieces", render: () => <Pieces /> };
