import type { Meta, StoryObj } from "@storybook/react-vite";
import { StepControls, useStepPlayer, type StepControlsProps } from "@fabrials/ui";
import { Showcase } from "../showcase";
import { stepControlsExamples as examples } from "../../apps/site/components/examples/answers";

const description =
  "The keys of something shown in steps: previous, play or pause, next, where the reader is, and optionally a key back to the start and a speed. One tab stop, the arrow keys between its keys, and the step announced when a key changes it, never on every tick.";

const meta = {
  title: "Components/Step controls",
  component: StepControls,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: { index: 1, count: 5, reset: true, locale: "en" },
  argTypes: {
    index: { control: { type: "number", min: 0 } },
    count: { control: { type: "number", min: 0 } },
    playing: { control: false },
    reset: { control: "boolean" },
    disabled: { control: "boolean" },
    speeds: { control: false },
    locale: { control: "inline-radio", options: ["en", "es", "ar-EG"] },
    next: { control: false },
    previous: { control: false },
    goTo: { control: false },
    play: { control: false },
    pause: { control: false },
    toggle: { control: false },
    restart: { control: false },
    setSpeed: { control: false },
  },
} satisfies Meta<typeof StepControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => <Showcase description={description} eyebrow="Components" set={examples} title="Step controls" />,
};

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: ({ count, disabled, index, locale, reset }) => (
    <Player count={count} disabled={disabled} index={index} key={`${count}/${index}`} locale={locale} reset={reset} />
  ),
};

function Player({ count, index, ...props }: Pick<StepControlsProps, "count" | "disabled" | "index" | "locale" | "reset">) {
  const player = useStepPlayer({ count, defaultIndex: index });
  return <StepControls {...props} {...player} speeds={[0.5, 1, 2]} />;
}
