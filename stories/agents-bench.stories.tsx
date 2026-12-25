import type { Meta, StoryObj } from "@storybook/react-vite";
import { Terminal } from "lucide-react";
import { Button, Progress, ShimmerText, Spinner, WorkingLight } from "@fabrials/ui";
import {
  ActivityDisclosure,
  AgentMark,
  AgentThinking,
  Attachments,
  ChatComposer,
  ChatMessage,
  ContextMeter,
  CopyMessageAction,
  GenerationFrame,
  MessageActions,
  ReasoningDisclosure,
  SearchStepsDisclosure,
  SourceTally,
  TaskList,
  ToolCall,
  type SearchStep,
} from "@fabrials/ai-ui";
import { Block, Frame, Page } from "./story-frame";
import { PHOTOS } from "./media-fixtures";

const STEPS: SearchStep[] = [
  {
    type: "search",
    query: "move a postgres table without downtime",
    sources: ["https://www.example.com/docs/alter-table", "https://notes.example.org/pg-repack", "https://blog.example.net/2026/logical-replication-in-practice"],
  },
  { type: "open_page", url: "https://www.example.com/docs/alter-table", title: "ALTER TABLE and the locks it takes" },
  { type: "open_page", url: "https://forum.example.org/t/4821" },
  { type: "search", query: "pg_repack locks during swap" },
];
const TITLES: Record<string, string> = {
  "https://www.example.com/docs/alter-table": "ALTER TABLE and the locks it takes",
  "https://notes.example.org/pg-repack": "pg_repack, what it locks and for how long",
};
const favicon = (url: string) =>
  url.includes("example.com") ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' fill='%234f7cc9'/%3E%3C/svg%3E" : null;

const thought = (
  <div className="fui-markdown">
    <p>The table is written to all day, so a plain ALTER TABLE would hold its lock for minutes.</p>
  </div>
);

/** Every row an agent's work has, closed, in each of its states: one glance says whether they are one family. */
function Rows({ started }: { started: number }) {
  const input = { query: "invoices by month", limit: 5 };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 19rem), 1fr))", gap: "var(--fui-space-5) var(--fui-space-8)" }}>
      <div>
        <ToolCall input={input} name="search_docs" state="pending" />
        <ToolCall
          actions={
            <>
              <Button size="sm">Allow once</Button>
              <Button size="sm" variant="ghost">
                Don&apos;t allow
              </Button>
            </>
          }
          defaultOpen={false}
          input="bun run migrate"
          name="run_command"
          state="approval"
        />
        <ToolCall input={input} name="search_docs" state="running" />
        <ToolCall duration={1_240} input={input} name="search_docs" state="done" />
        <ToolCall defaultOpen={false} input={input} name="read_file" state="error" />
        <ToolCall defaultOpen={false} input={input} name="delete_branch" state="denied" />
      </div>
      <div>
        <ReasoningDisclosure defaultOpen={false} streaming>
          {thought}
        </ReasoningDisclosure>
        <ReasoningDisclosure durationSeconds={4}>{thought}</ReasoningDisclosure>
        <SearchStepsDisclosure phase="searching" startedAt={started} steps={STEPS.slice(0, 1)} />
        <SearchStepsDisclosure phase="reading" startedAt={started - 6_000} steps={STEPS} />
        <SearchStepsDisclosure phase="done" sourceCount={3} steps={STEPS} />
        <ActivityDisclosure icon={<Terminal />} label="Running the tests" live startedAt={started - 72_000} timer />
        <ActivityDisclosure icon={<Terminal />} label="Ran 214 tests" live={false} />
      </div>
      <div>
        <AgentThinking startedAt={started} />
        <AgentThinking activity="reading" label="Indexing the mailbox" startedAt={started - 72_000} tone="ink" />
        <AgentThinking activity="searching" endedAt={started + 12_000} label="Searched 12 sources" startedAt={started} status="done" />
        <AgentThinking activity="running" endedAt={started + 41_000} label="The tests failed" startedAt={started} status="failed" />
        {/* A name nobody can shorten, and a language with long words. */}
        <ToolCall input={input} name="search_customer_invoices_by_outstanding_balance_and_due_date" state="running" />
        <AgentThinking label="Zahlungserinnerungen für überfällige Rechnungen werden zusammengestellt" startedAt={started - 72_000} />
      </div>
    </div>
  );
}

/** An answer as a chat shows it: four steps, over, and what came of them. */
function Answer() {
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-6)" }}>
      <ChatMessage from="user">Can you move the invoices table to the new schema without downtime?</ChatMessage>
      <ChatMessage
        actions={
          <MessageActions>
            <CopyMessageAction text="Yes, in two steps." />
          </MessageActions>
        }
        from="assistant"
        pinActions
      >
        <ReasoningDisclosure durationSeconds={4}>{thought}</ReasoningDisclosure>
        <SearchStepsDisclosure defaultOpen faviconUrl={favicon} phase="done" sourceCount={3} steps={STEPS} titleFor={(url) => TITLES[url]} />
        <ToolCall duration={320} input={{ table: "invoices" }} name="read_schema" output="14 columns, 3 indexes" state="done" />
        <ToolCall error="The replica is read-only. Run it on the primary." input="bun run migrate --dry-run" name="run_command" state="error" />
        <div className="fui-markdown">
          <p>Yes, in two steps: a copy that stays in step with the table, and a swap that holds its lock for less than a second.</p>
        </div>
      </ChatMessage>
    </div>
  );
}

// Every agent piece in fixed states, for the visual suite: no replay, and the times count from a clock the test fixes.
function Bench() {
  const started = Date.now() - 2_800;
  return (
    <Page description="Every agent piece in fixed states: the rows, an answer, the marks, the plan, the composer at work, uploads, a picture being made and the context window." title="Agents">
      <Block title="Every row in every state" description="What waits is a hollow mark, what asks a question, what works the light and what failed a cross in the danger ink. What is over steps back.">
        <Rows started={started} />
      </Block>
      <Block title="An answer" description="Four steps and what came of them: signs in one column, words in another, and what a row holds under its words.">
        <Frame width={720}>
          <Answer />
        </Frame>
      </Block>
      <Block title="Each kind of work" description="The mark of each activity in its still frame, a mark of its own, a line without its time, the mark alone and settled, and a plan whose running step is a search.">
        <Frame width={480}>
          <div style={{ display: "grid", gap: "var(--fui-space-2)" }}>
            {(["thinking", "searching", "reading", "writing", "running", "rendering", "uploading"] as const).map((activity) => (
              <AgentThinking activity={activity} key={activity} startedAt={started} />
            ))}
            <AgentThinking label="Rendering the chart" startedAt={started} variant="dither" />
            <AgentThinking activity="uploading" label="Uploading 3 files" timer={false} />
            <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--fui-space-3)" }}>
              <AgentMark variant="orbit" /> <AgentMark tone="ink" variant="type" /> <AgentMark outcome="done" /> <AgentMark outcome="failed" />
            </span>
            <TaskList
              label="Research plan"
              tasks={[
                { id: "a", title: "Read the issue", status: "done", activity: "reading" },
                { id: "b", title: "Search the changelog", status: "running", activity: "searching" },
                { id: "c", title: "Write the answer", status: "pending", activity: "writing" },
              ]}
            />
          </div>
        </Frame>
      </Block>
      <Block title="A plan" description="Every state, a detail and a reading, and the header's count and bar.">
        <Frame width={480}>
          <TaskList
            tasks={[
              { id: "a", title: "Read the billing schema", status: "done", meta: "0.9s" },
              { id: "b", title: "Copy 48,210 invoices", status: "running", detail: "Batch 7 of 12" },
              { id: "c", title: "Upload the coverage", status: "failed", detail: "The token expired. Sign in again." },
              { id: "d", title: "Update the changelog", status: "skipped" },
              { id: "e", title: "Tag the release", status: "pending" },
            ]}
            title="Release 0.11"
          />
        </Frame>
      </Block>
      <Block title="The composer at work" description="Streaming with the working light, and files uploading in 56 px tiles.">
        <Frame width={560}>
          <div style={{ display: "grid", gap: "var(--fui-space-6)", padding: "var(--fui-space-3)" }}>
            <ChatComposer onStop={() => {}} onSubmit={() => {}} placeholder="Ask a follow-up" status="streaming" />
            <ChatComposer
              attachments={
                <Attachments
                  items={[
                    { id: "p", name: "harbour.png", mediaType: "image/png", size: 248_000, url: PHOTOS[0]!.src, status: "ready", progress: 1 },
                    { id: "s", name: "invoices-q3.xlsx", mediaType: "application/vnd.ms-excel", size: 1_240_000, status: "uploading", progress: 0.64 },
                    { id: "n", name: "notes.pdf", mediaType: "application/pdf", size: 96_000, status: "uploading", progress: 0.18 },
                  ]}
                  onRemove={() => {}}
                  size="sm"
                  variant="grid"
                />
              }
              onSubmit={() => {}}
              value="Compare these with last quarter"
            />
          </div>
        </Frame>
      </Block>
      <Block title="Uploads" description="Tiles, chips and rows: counting, ready and failed.">
        <Frame>
          <div style={{ display: "grid", gap: "var(--fui-space-4)" }}>
            <Attachments
              items={[
                { id: "a", name: "invoices-q3.xlsx", mediaType: "application/vnd.ms-excel", size: 1_240_000, status: "uploading", progress: 0.36 },
                { id: "b", name: "notes.pdf", mediaType: "application/pdf", size: 96_000, status: "ready" },
                { id: "c", name: "scan.tiff", mediaType: "image/tiff", status: "error", error: "Too large: the limit is 20 MB" },
              ]}
              onRemove={() => {}}
              variant="grid"
            />
            <Attachments items={[{ id: "d", name: "invoices-q3.xlsx", mediaType: "application/vnd.ms-excel", size: 1_240_000, status: "uploading", progress: 0.36 }]} onRemove={() => {}} />
          </div>
        </Frame>
      </Block>
      <Block title="A picture being made" description="Waiting, with a known progress, without one, done, and failed with the reason and what to do.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 14rem), 1fr))", gap: "var(--fui-space-6)" }}>
          <GenerationFrame alt="A harbour at dusk" status="queued" />
          <GenerationFrame alt="A harbour at dusk" progress={0.42} status="generating" />
          <GenerationFrame alt="A harbour at dusk" label="Painting the sky" startedAt={started - 9_600} status="generating" />
          <GenerationFrame actions={["download"]} alt="Orchard terraces" caption="orchard, north side" src={PHOTOS[1]!.src} status="done" />
          <GenerationFrame
            alt="A portrait"
            error={
              <>
                <p>The prompt asks for a real person&apos;s face.</p>
                <Button size="sm" variant="outline">
                  Edit the prompt
                </Button>
              </>
            }
            status="failed"
          />
        </div>
      </Block>
      <Block title="The field of a picture" description="Refine and scan at rest.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 14rem), 1fr))", gap: "var(--fui-space-6)" }}>
          <GenerationFrame alt="A harbour at dusk" effect="refine" startedAt={started} status="generating" />
          <GenerationFrame alt="A harbour at dusk" effect="scan" progress={0.62} status="generating" />
        </div>
      </Block>
      <Block title="Context" description="A quarter full with its legend, then past the warning and the danger thresholds.">
        <Frame width={420}>
          <div style={{ display: "grid", gap: "var(--fui-space-5)" }}>
            <ContextMeter
              limit={200_000}
              parts={[
                { label: "System prompt", value: 3_200 },
                { label: "Tools", value: 11_800 },
                { label: "Files", value: 18_400 },
                { label: "Conversation", value: 8_700 },
              ]}
            />
            <ContextMeter legend={false} limit={200_000} parts={[{ label: "Files", value: 98_000 }, { label: "Conversation", value: 69_000 }]} />
            <ContextMeter label="Almost full" legend={false} limit={200_000} parts={[{ label: "Files", value: 121_000 }, { label: "Conversation", value: 72_400 }]} />
          </div>
        </Frame>
      </Block>
      <Block title="Busy, searching and words at work" description="The busy mark, a search whose total is not known and its sources, words at work and an answer arriving with its caret.">
        <Frame width={520}>
          <div style={{ display: "grid", gap: "var(--fui-space-4)" }}>
            <Spinner label="Loading" />
            <Progress aria-label="Searching the docs" size="sm" />
            <SourceTally
              sources={[
                "https://www.postgresql.org/docs/current/sql-altertable.html",
                "https://wiki.postgresql.org/wiki/Lock_Monitoring",
                "https://reorg.github.io/pg_repack/",
                "https://docs.example.org/guides/zero-downtime",
              ]}
            />
            <ShimmerText as="span" tone="light">
              Reading the release notes
            </ShimmerText>
            <ChatMessage from="assistant" streaming>
              <div className="fui-markdown">
                <p>Import the tokens, the fonts and the styles once, in that order</p>
              </div>
            </ChatMessage>
          </div>
        </Frame>
      </Block>
      <Block title="A page being written" description="Half written at rest, and with a known progress.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 14rem), 1fr))", gap: "var(--fui-space-6)" }}>
          <GenerationFrame alt="Release notes" aspectRatio="3 / 4" kind="document" startedAt={started} status="generating" />
          <GenerationFrame alt="Release notes" aspectRatio="3 / 4" kind="document" progress={0.35} status="generating" />
        </div>
      </Block>
      <Block title="Working light" description="On a plate and in a label; still under reduced motion.">
        <Frame width={420}>
          <div style={{ position: "relative", padding: "var(--fui-space-5)", border: "1px solid var(--border)", borderRadius: "var(--fui-radius-plate)", background: "var(--card)" }}>
            <ShimmerText tone="light">Summarising 14 messages</ShimmerText>
            <WorkingLight />
          </div>
        </Frame>
      </Block>
    </Page>
  );
}

const meta = {
  title: "Tests/Agents",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pieces: Story = { render: () => <Bench /> };
