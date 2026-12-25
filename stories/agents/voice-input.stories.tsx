import { useMemo } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { VoiceInputButton, type VoiceInputButtonProps } from "@fabrials/ai-ui";
import type { Recorder } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { voiceInputExamples as examples } from "../../apps/site/components/examples/live";
import { stillRecorder } from "../sound-fixtures";

const description =
  "Dictation in one key: press to record, press again to stop, and the recording goes to your transcriber. The bars follow the voice, then wave while the words come. A failure is said beside the key, and pressing it tries again.";

/** The key's own props, and what the made-up recorder says. */
type Args = VoiceInputButtonProps & Pick<Recorder, "status" | "elapsedMs">;

const meta = {
  title: "Agents/Voice input",
  component: VoiceInputButton,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { status: "recording", elapsedMs: 14_000, disabled: false, onRecorded: async () => "", onTranscript: () => {} },
  argTypes: {
    status: { control: "select", options: ["idle", "requesting", "recording", "recorded", "denied", "no-microphone", "busy", "error"] },
    elapsedMs: { control: { type: "number", min: 0, step: 1000 } },
    recorder: { control: false },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Agents" set={examples} title="Voice input" />,
};

const FAILURES = ["denied", "no-microphone", "busy", "error"] as const;

function StillKey({ status, elapsedMs, ...props }: Args) {
  const recorder = useMemo(() => {
    const failed = FAILURES.find((failure) => failure === status);
    return stillRecorder(status, { elapsedMs, failure: failed ? { status: failed, during: "start", cause: null } : null });
  }, [elapsedMs, status]);
  return <VoiceInputButton {...props} recorder={recorder} />;
}

export const Playground: Story = { parameters: { layout: "padded" }, render: (args) => <StillKey {...args} /> };
