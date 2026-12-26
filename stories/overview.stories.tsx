import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Card, CardContent, CardHeader, CardTitle, PageHeader } from "@fabrials/ui";
import { TaskList, ToolCall } from "@fabrials/ai-ui";
import { Directory } from "./site";
import "./pages.css";

const meta = {
  title: "Overview/Introduction",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const sections = [
  { name: "Components", text: "One page each: every way of using it with its code, and a playground of its props.", href: "/?path=/docs/components-button--docs" },
  { name: "Agents", text: "A chat with an agent: its thinking, its plan, the tools it calls and the question before it acts.", href: "/?path=/story/agents-tool-call--overview" },
  { name: "Patterns", text: "Whole screens: a console, a workspace, settings, public pages and sign-in.", href: "/?path=/story/patterns-product-pages--console" },
  { name: "Foundations", text: "Colours, type, corners and motion.", href: "/?path=/story/foundations-brand--tokens" },
  { name: "Tests", text: "What the visual suite photographs: every state side by side, narrow panes, right to left.", href: "/?path=/story/tests-controls--icon-buttons" },
];

function WelcomePage() {
  return (
    <main className="pg-app">
      <div className="pg-columns">
        <PageHeader title="Fabrials UI" description="React components for apps, public pages and chats with agents. The toolbar over each page changes its theme and its density." />
        <Card>
          <CardHeader>
            <CardTitle>Move the invoices</CardTitle>
          </CardHeader>
          <CardContent className="pg-stack">
            <TaskList
              label="Plan"
              tasks={[
                { id: "read", title: "Read the billing schema", status: "done" },
                { id: "copy", title: "Copy 48,210 invoices", status: "done" },
                { id: "compare", title: "Delete the old table", status: "pending" },
              ]}
            />
            <ToolCall
              actions={
                <>
                  <Button size="sm">Allow once</Button>
                  <Button size="sm" variant="ghost">
                    Don&apos;t allow
                  </Button>
                </>
              }
              input="drop table invoices_2024;"
              name="run_sql"
              state="approval"
            />
          </CardContent>
        </Card>
      </div>
      <Directory entries={sections} headingLevel={2} target="_top" />
    </main>
  );
}

export const Welcome: Story = { render: () => <WelcomePage /> };
