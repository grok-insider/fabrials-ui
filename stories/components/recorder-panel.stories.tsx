import { useMemo } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, RecorderPanel, type Recorder, type RecorderPanelProps } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { recorderPanelExamples as examples } from "../../apps/site/components/examples/sound";
import { stillRecorder, toneDataUri } from "../sound-fixtures";

const description =
  "The surface of a spoken answer, in one row that keeps its height: record, stop, listen back, then use the take or record again. Nothing leaves the device until the host takes the Blob, every way the microphone can fail says what happened and what to do, and another way to answer stays in reach.";

const TAKE = toneDataUri(330, 1);

/** The panel's own props, and what the made-up recorder says. */
type Args = RecorderPanelProps & Pick<Recorder, "status" | "elapsedMs" | "maxDurationMs" | "durationMs" | "tooShort" | "autoStopped">;

const meta = {
  title: "Components/Recorder panel",
  component: RecorderPanel,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { status: "recording", elapsedMs: 7_000, maxDurationMs: 40_000, durationMs: 7_400, tooShort: false, autoStopped: false, pending: false, slowAfterMs: 8_000, disabled: false, submitLabel: "Use recording", locale: "en" },
  argTypes: {
    status: { control: "select", options: ["idle", "requesting", "recording", "recorded", "denied", "no-microphone", "unsupported", "busy", "error"] },
    elapsedMs: { control: { type: "number", min: 0, step: 1000 } },
    locale: { control: "inline-radio", options: ["en", "ar-EG", "fa", "hi-u-nu-deva"] },
    fallback: { control: false },
    action: { control: false },
    hint: { control: false },
    recorder: { control: false },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={examples} title="Recorder panel" />,
};

function StillPanel({ status, elapsedMs, maxDurationMs, durationMs, tooShort, autoStopped, ...props }: Args) {
  const recorder = useMemo(
    () => stillRecorder(status, { elapsedMs, maxDurationMs, durationMs, tooShort, autoStopped, url: TAKE, blob: new Blob(["tone"]) }),
    [autoStopped, durationMs, elapsedMs, maxDurationMs, status, tooShort],
  );
  return (
    <div style={{ maxWidth: "26rem" }}>
      <RecorderPanel {...props} fallback={<Button variant="link">Type instead</Button>} onSubmit={() => {}} recorder={recorder} />
    </div>
  );
}

export const Playground: Story = { parameters: { layout: "padded" }, render: (args) => <StillPanel {...args} /> };
