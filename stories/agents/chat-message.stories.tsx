import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChatMessage } from "@fabrials/ai-ui";
import { Showcase } from "../showcase";
import { chatMessageExamples } from "../../apps/site/components/examples/chat-message";

const description =
  "A turn of a conversation with its keys: what the reader asked in a bubble, the answer in ink on the page. While the answer arrives, a caret of the working light stands after its last word.";

const recipe = `
**How words arrive.** The library does not render Markdown. With Streamdown 2.6.0 or later, give it
\`animated={{ animation: "fadeIn", duration: 130, stagger: 24, maxBacklogMs: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}\`
and leave the caret out with \`caret={false}\`: words that are there never move, a new one fades in over 130 ms, and none waits
more than 220 ms. Under reduced motion pass \`animated={false}\` and keep the caret.
`;

const meta = {
  title: "Agents/Chat message",
  component: ChatMessage,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: `${description}\n${recipe}` } } },
  args: { from: "assistant", streaming: true, pinActions: false, children: "Import the tokens, the fonts and the styles once, in that order" },
  argTypes: { from: { control: "inline-radio", options: ["user", "assistant", "system"] }, actions: { control: false } },
} satisfies Meta<typeof ChatMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Agents" set={chatMessageExamples} title="Chat message" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => (
    <div style={{ maxWidth: "34rem" }}>
      <ChatMessage {...args}>
        <div className="fui-markdown">
          <p>{args.children}</p>
        </div>
      </ChatMessage>
    </div>
  ),
};
