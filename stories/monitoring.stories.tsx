import type { Meta, StoryObj } from "@storybook/react-vite";
import { AtSign, Eye, Trash2, UserPlus } from "lucide-react";
import {
  ActivityStrip,
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  Button,
  NavTab,
  NavTabs,
  PageHeader,
  RelativeTime,
  SectionHeader,
  StatusDot,
  Timeline,
  TimelineItem,
  formatCount,
} from "@fabrials/ui";
import { seeded } from "@fabrials/ui/dither";
import "./pages.css";

const meta = {
  title: "Tests/Monitoring",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const random = seeded(4);
const days = Array.from({ length: 90 }, (_, i) => ({
  label: `Day ${i + 1}`,
  value: random() < 0.25 ? 0 : Math.round(random() * random() * 12),
}));
const hours = Array.from({ length: 24 }, (_, h) => ({
  label: `${String(h).padStart(2, "0")}:00 UTC`,
  value: Math.round(8 * Math.exp(-(((h - 15) / 4) ** 2)) + (h > 20 ? 2 : 0)),
}));
const checks = Array.from({ length: 30 }, (_, i) => ({ label: `Check ${i + 1}`, value: 1, tone: i === 21 ? ("danger" as const) : ("success" as const) }));
const posts = days.reduce((sum, { value }) => sum + value, 0);

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);

/** One account that is being watched: what went wrong, what happened, and how often it posts. */
function WatchedAccount() {
  return (
    <main className="pg-app">
      <PageHeader title="@fixture" description="Read every 10 minutes since August 1." actions={<StatusDot tone="success" label="Live" pulse />} />
      <NavTabs label="Account sections">
        <NavTab href="#activity" current>
          Activity
        </NavTab>
        <NavTab href="#posts" count={posts}>
          Posts
        </NavTab>
        <NavTab href="#media" count={16}>
          Media
        </NavTab>
        <NavTab href="#costs">Costs</NavTab>
      </NavTabs>
      <Alert layout="inline" tone="danger">
        <AlertTitle>One check failed 80 minutes ago</AlertTitle>
        <AlertDescription>The server answered 503. A post deleted in those 10 minutes may be missing.</AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline">
            Read that hour again
          </Button>
        </AlertAction>
      </Alert>
      <div className="pg-columns">
        <section aria-label="Timeline">
          <SectionHeader title="What happened" />
          <Timeline>
            <TimelineItem icon={<Eye aria-hidden />} tone="info" title="@fixture posted" time={<RelativeTime date={ago(0.2)} />} fresh />
            <TimelineItem icon={<Trash2 aria-hidden />} tone="danger" title="@fixture deleted a post" time={<RelativeTime date={ago(12)} />}>
              Our copy stays in Posts, marked as deleted.
            </TimelineItem>
            <TimelineItem icon={<AtSign aria-hidden />} tone="warning" title="@old_fixture is now @fixture" time={<RelativeTime date={ago(180)} />} />
            <TimelineItem icon={<UserPlus aria-hidden />} tone="success" title="@fixture followed @someone" time={<RelativeTime date={ago(60 * 30)} />} />
            {/* No icon: the mark of its tone stands on the rail. */}
            <TimelineItem tone="success" title="All older posts are read" time={<RelativeTime date="2026-08-01T12:00:00Z" />} />
          </Timeline>
        </section>
        <section aria-label="Activity" className="pg-stack">
          <div>
            <SectionHeader title="Posts per day" description={`${formatCount(posts)} in 90 days.`} />
            <ActivityStrip caption="Posts per day, last 90 days" cells={days} startLabel="90 days ago" endLabel="Today" />
          </div>
          <div>
            <SectionHeader title="Posts by hour" description="Most between 13:00 and 17:00 UTC." />
            <ActivityStrip caption="Posts by hour of day" cells={hours} size="lg" startLabel="00:00" endLabel="23:00" />
          </div>
          <div>
            <SectionHeader title="Checks" description="29 of the last 30 passed." />
            <ActivityStrip caption="The last 30 checks" size="sm" cells={checks} startLabel="5 hours ago" endLabel="Now" />
          </div>
        </section>
      </div>
    </main>
  );
}

export const Gallery: Story = { render: () => <WatchedAccount /> };
