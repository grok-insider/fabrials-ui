import type { Meta, StoryObj } from "@storybook/react-vite";
import { CodePanel, CodeTabs, Snippet, Textarea } from "@fabrials/ui";
import { CodeBlock, ToolCall } from "@fabrials/ai-ui";
import { Block, Frame, Page } from "./story-frame";

const meta = { title: "Tests/Code" } satisfies Meta;
export default meta;

const code = `const total = 3;

if (total > 2) {
  send(total);
}`;

/** Every piece that draws code, with the same lines in all of them, and a field to paste what is selected and copied by hand. */
export const ByHand: StoryObj<typeof meta> = {
  render: () => (
    <Page title="Code copied by hand" description="Select the code of any of them with the mouse, copy it and paste it in the field: it is the code, with its blank line and without the numbers.">
      <Block title="Paste here">
        <Textarea aria-label="Paste here" rows={6} />
      </Block>
      <Block title="Pieces">
        <Frame width={560}>
          <div className="catalogue-stack">
            <CodePanel code={code} language="ts" />
            <CodePanel code={code} language="ts" lineNumbers />
            <CodeTabs items={[{ value: "ts", label: "TypeScript", language: "ts", code }]} />
            <CodeTabs items={[{ value: "ts", label: "TypeScript", language: "ts", code, lineNumbers: true }]} />
            <Snippet>{code}</Snippet>
            <CodeBlock code={code} language="ts" />
            <CodeBlock code={code} language="ts" lineNumbers wrap />
            <ToolCall defaultOpen input={code} name="run_script" output={code} state="done" />
          </div>
        </Frame>
      </Block>
    </Page>
  ),
};
