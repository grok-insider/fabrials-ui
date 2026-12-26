import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Activity, Blocks, CircleGauge, History, KeyRound, Route, Settings, Users } from "lucide-react";
import {
  AuthLayout,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardAction,
  CardCaption,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  CommandTrigger,
  ConfirmActionButton,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  Field,
  Input,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
  Meter,
  NativeSelect,
  PageHeader,
  PasswordInput,
  ProductLockup,
  SectionHeader,
  SeriesChart,
  SettingsSection,
  Sidebar,
  SidebarAccount,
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
  SidebarRail,
  SidebarTrigger,
  Snippet,
  StatusDot,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ThemeSwitcher,
  formatCount,
  formatMoney,
  type ThemePreference,
} from "@fabrials/ui";
import { Directory, FabrialsHeader } from "./site";
import "./pages.css";

const meta = {
  title: "Patterns/Product pages",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

// ------------------------------------------------------------------ an operator's console

const operate = [
  { label: "Overview", icon: CircleGauge, active: true },
  { label: "Autosteer", icon: Route },
  { label: "Accounts", icon: Users, badge: "12" },
  { label: "Proxy keys", icon: KeyRound },
  { label: "Local consumption", icon: Activity },
  { label: "Private history", icon: History },
  { label: "Connectors", icon: Blocks },
];

// What stopped or is about to, each with the key that settles it.
const decisions = [
  { name: "ada@relay.example", tone: "danger", state: "Signed out 2 hours ago", effect: "Until then its 3 keys use team@relay.example.", action: "Sign in again" },
  { name: "team@relay.example", tone: "warning", state: "94% of its week is used", effect: "It runs out tomorrow at 11:00. The week starts on Friday.", action: "Lower its share" },
  { name: "ci-nightly", tone: "danger", state: "Over its limit of $200", effect: "Its requests are refused until January 1.", action: "Raise the limit" },
] as const;

const daily = [
  { day: "Thu", grok: 88.1, claude: 52.4, codex: 29.6 },
  { day: "Fri", grok: 104.35, claude: 63.15, codex: 34.25 },
  { day: "Sat", grok: 61.2, claude: 31.9, codex: 14.1 },
  { day: "Sun", grok: 57.85, claude: 28.75, codex: 12.45 },
  { day: "Mon", grok: 112.4, claude: 70.2, codex: 38.9 },
  { day: "Tue", grok: 126.95, claude: 81.35, codex: 44.7 },
  { day: "Wed", grok: 117.6, claude: 73.4, codex: 40.8 },
];

const models = [
  { model: "grok-4.5", requests: 18_204, tokens: 41_200_000, cost: 612.4 },
  { model: "claude-sonnet-5", requests: 12_880, tokens: 28_900_000, cost: 401.15 },
  { model: "gpt-5.6", requests: 9_412, tokens: 17_600_000, cost: 214.8 },
  { model: "grok-4.5-fast", requests: 7_714, tokens: 4_700_000, cost: 56.05 },
];
const spent = models.reduce((sum, { cost }) => sum + cost, 0);
const BUDGET = 1_500;

function ConsoleSidebar() {
  const [theme, setTheme] = useState<ThemePreference>("system");
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <ProductLockup product="ai-relay" tagline="Operator console" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Operate</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {operate.map((item) => (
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
          <SidebarGroupLabel>Admin</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Installation">
                  <Settings aria-hidden />
                  <span>Installation</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarAccount name="Fixture operator" email="operator@relay.example" theme={theme} onThemeChange={setTheme} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function ConsoleDemo() {
  return (
    <SidebarProvider>
      <ConsoleSidebar />
      <SidebarInset>
        <header className="fui-workspace-header">
          <SidebarTrigger />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>relay_7f3a2c</BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Overview</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="pg-search">
            <CommandTrigger label="Search" keys={["mod", "K"]} />
          </div>
        </header>
        <div className="pg-app">
          <PageHeader title="Overview" description="Three things need you. The other 10 accounts are within their limits." />
          <div className="pg-columns">
            <Card>
              <CardHeader>
                <CardTitle>To decide</CardTitle>
              </CardHeader>
              <CardContent>
                <ItemGroup>
                  {decisions.map(({ name, tone, state, effect, action }) => (
                    <Item key={name}>
                      <ItemContent>
                        <ItemTitle>{name}</ItemTitle>
                        <StatusDot label={state} tone={tone} />
                        <ItemDescription>{effect}</ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button size="sm" variant="outline">
                          {action}
                        </Button>
                      </ItemActions>
                    </Item>
                  ))}
                </ItemGroup>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Cost at list price</CardTitle>
                <CardAction>
                  <NativeSelect aria-label="Period" defaultValue="7d" size="sm">
                    <option value="24h">Last 24 hours</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                  </NativeSelect>
                </CardAction>
              </CardHeader>
              <CardContent className="pg-stack">
                <Meter label={`${formatMoney(spent)} of the ${formatMoney(BUDGET, { digits: 0 })} you allow in 7 days`} max={BUDGET} value={spent} variant="ruler" />
                <SeriesChart
                  data={daily}
                  xKey="day"
                  stacked
                  series={[
                    { key: "grok", label: "Grok" },
                    { key: "claude", label: "Claude" },
                    { key: "codex", label: "Codex" },
                  ]}
                  yFormat={(value) => formatMoney(value, { digits: 0 })}
                  caption="List price by day and provider, last 7 days"
                  height={208}
                />
              </CardContent>
              <CardCaption>
                <span>Days in UTC</span>
                <span>Most on Tuesday, $253.00</span>
              </CardCaption>
            </Card>
          </div>
          <section>
            <SectionHeader title="Models" description="What each one cost in the same 7 days." />
            <Table aria-label="Models">
              <TableHeader>
                <TableRow>
                  <TableHead>Model</TableHead>
                  <TableHead numeric>Requests</TableHead>
                  <TableHead numeric>Tokens</TableHead>
                  <TableHead numeric>List price</TableHead>
                  <TableHead numeric>Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {models.map(({ model, requests, tokens, cost }) => (
                  <TableRow key={model}>
                    <TableHead className="pg-keep" scope="row">{model}</TableHead>
                    <TableCell numeric>{formatCount(requests)}</TableCell>
                    <TableCell numeric>{formatCount(tokens, { compact: true })}</TableCell>
                    <TableCell numeric>{formatMoney(cost)}</TableCell>
                    <TableCell numeric>{Math.round((cost / spent) * 100)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

// ------------------------------------------------------------------ a public site

const products = [
  { name: "Spanreed", text: "Shows what your AI coding subscriptions use and cost, in the terminal, the status bar or the desktop.", link: "Install Spanreed", href: "#install" },
  { name: "ai-relay", text: "Sends each request to the account that has room: Grok, Claude and Codex behind one address on your own server.", link: "Set up a relay", href: "#products" },
  { name: "Open Email", text: "A mail client for JMAP servers, with an assistant that drafts a reply when you ask for one.", link: "Connect a mailbox", href: "#products" },
];

function PublicSiteDemo() {
  return (
    <div className="pg-site" id="top">
      <FabrialsHeader current="Products" />
      <main>
        <section className="pg-hero" aria-labelledby="site-title">
          <div className="pg-lead">
            <h1 id="site-title">Tools for people who code with agents</h1>
            <p>See what your subscriptions cost, share them between machines and read your mail. Everything runs on your own computer or your own server.</p>
            <div className="fui-actions">
              <Button size="lg">Install Spanreed</Button>
              <Button size="lg" variant="outline">
                Read the docs
              </Button>
            </div>
          </div>
        </section>
        <section aria-label="Products" className="pg-section" id="products">
          <PageHeader headingLevel={2} title="Products" />
          <Directory entries={products} />
        </section>
        <section aria-label="Install" className="pg-section" id="install">
          <div className="pg-columns">
            <PageHeader headingLevel={2} title="Install Spanreed" description="On macOS and Linux. Run it again to update." />
            <Snippet label="macOS and Linux">curl -fsSL https://fabrials.com/install/spanreed.sh | sh</Snippet>
          </div>
        </section>
      </main>
      <footer className="pg-foot">
        <span>Fabrials makes tools for coding agents.</span>
        <span>Spanreed and Syl are independent projects.</span>
      </footer>
    </div>
  );
}

// ------------------------------------------------------------------ a sign-in beside what a person may need before it

function SignInDemo() {
  return (
    <AuthLayout
      brand={<ProductLockup product="Open Email" tagline="by Fabrials" size="lg" />}
      title="Sign in to your mailbox"
      description="Use your mailbox password. Your administrator can reset it."
      footer="Your password goes to your mail server and nowhere else."
      aside={
        <section aria-labelledby="before-you-sign-in" className="pg-beside">
          <SectionHeader headingProps={{ id: "before-you-sign-in" }} title="Before you sign in" />
          <DescriptionList layout="stacked">
            <DescriptionItem>
              <DescriptionTerm>Which address</DescriptionTerm>
              <DescriptionDetails>The whole one, with the part after the @. An alias does not open a mailbox.</DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>No password yet</DescriptionTerm>
              <DescriptionDetails>Open the invitation from your administrator. It works for 7 days.</DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>Sunday, 22:00 to 23:00 UTC</DescriptionTerm>
              <DescriptionDetails>The server restarts. What you write in that hour is sent when it is back.</DescriptionDetails>
            </DescriptionItem>
          </DescriptionList>
        </section>
      }
    >
      <form className="pg-stack" onSubmit={(event) => event.preventDefault()}>
        <Field label="Email address">
          <Input autoComplete="username" placeholder="you@example.com" spellCheck={false} type="email" />
        </Field>
        <Field label="Password">
          <PasswordInput autoComplete="current-password" />
        </Field>
        <Button type="submit" size="lg">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}

// ------------------------------------------------------------------ settings

function SettingsDemo() {
  const [theme, setTheme] = useState<ThemePreference>("system");
  return (
    <main className="pg-app">
      <PageHeader title="Settings" />
      {/* One page of rows split by hairlines, not a column of cards. */}
      <div>
        <SettingsSection title="Appearance" description="Follow the system, or choose a theme.">
          <ThemeSwitcher label="Theme" onValueChange={setTheme} showLabels value={theme} />
        </SettingsSection>
        <SettingsSection title="Notifications" description="Notices on this desktop.">
          <Switch defaultChecked label="Tell me when a quota resets" />
        </SettingsSection>
        <SettingsSection
          title="Sharing"
          description="Each choice stands alone. Both need a Fabrials account."
          status={<StatusDot label="Saved" size="sm" tone="success" />}
        >
          <form className="pg-stack" onSubmit={(event) => event.preventDefault()}>
            <Checkbox description="Tokens, cost and model for each day. Never a prompt." label="Publish my usage" />
            <Checkbox defaultChecked description="The same numbers on every machine you link." label="Synchronize my history" />
            <div>
              <Button size="sm" type="submit">
                Save sharing
              </Button>
            </div>
          </form>
        </SettingsSection>
        <SettingsSection title="This machine" description="Unlinking revokes its token. The history stays on its disk.">
          <ConfirmActionButton
            buttonProps={{ size: "sm", variant: "outline" }}
            cancelLabel="Keep it linked"
            confirmLabel="Unlink machine"
            description="It stops sharing and synchronizing. You can link it again with a new code."
            destructive
            onConfirm={() => undefined}
            title="Unlink this machine?"
          >
            Unlink machine
          </ConfirmActionButton>
        </SettingsSection>
      </div>
    </main>
  );
}

export const Console: Story = { render: () => <ConsoleDemo /> };
export const PublicSite: Story = { render: () => <PublicSiteDemo /> };
export const SignIn: Story = { render: () => <SignInDemo /> };
export const SettingsPage: Story = { name: "Settings", render: () => <SettingsDemo /> };
