import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconButton, OnScreenKeyboard, useOnScreenKeyboard, type OnScreenKey, type OnScreenKeyboardProps } from "@fabrials/ui";
import { Keyboard as KeyboardIcon } from "lucide-react";
import { ARABIC, DEVANAGARI, LATIN, THAI } from "../keyboard-layouts";
import { Sample, SamplePage } from "../showcase";

const description =
  "A keyboard for a script the device's own keyboard lacks. The layout is the host's data; it is one toolbar with one tab stop, the arrows move by what is on screen, and a press leaves the caret in the field.";

const meta = {
  title: "Components/On-screen keyboard",
  component: OnScreenKeyboard,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: description } } },
  args: {
    label: "Latin keyboard",
    dir: "ltr",
    disabled: false,
    rows: LATIN,
  },
  argTypes: {
    label: { control: "text" },
    dir: { control: "inline-radio", options: ["ltr", "rtl"] },
    disabled: { control: "boolean" },
  },
} satisfies Meta<OnScreenKeyboardProps>;

export default meta;
type Story = StoryObj<typeof meta>;

const note = { margin: 0, color: "var(--muted-foreground)", fontSize: "var(--fui-text-xs)" } as const;

/** A field and the keyboard under it, with the duty the hook keeps: open by itself on a touch screen, remembered after. */
function Dock({ dir = "ltr", label, rows }: { dir?: "ltr" | "rtl"; label: string; rows: OnScreenKey[][] }) {
  const { open, toggle, inputProps } = useOnScreenKeyboard({ storageKey: `fui-keyboard-${label}`, defaultOpen: true });
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-2)", inlineSize: "100%", maxInlineSize: "26rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
        <input
          aria-label="Answer"
          className="fui-input"
          dir={dir}
          onChange={(event) => setValue(event.target.value)}
          ref={field}
          style={{ flex: 1, minWidth: 0 }}
          value={value}
          {...inputProps}
        />
        <IconButton label={open ? "Hide the keyboard" : "Show the keyboard"} onClick={toggle} variant="secondary">
          <KeyboardIcon aria-hidden />
        </IconButton>
      </div>
      {open ? (
        <OnScreenKeyboard dir={dir} label={label} rows={rows} target={field} />
      ) : null}
      <p style={note}>{value || "Nothing typed yet"}</p>
    </div>
  );
}

export const Overview: Story = {
  tags: ["!autodocs"],
  render: () => (
    <SamplePage description="A field with the keyboard under it, in four scripts, and a disabled one. The layout is data: the package ships no language of its own." title="On-screen keyboard">
      <Sample title="A field and its keyboard" description="Type with the pointer or the keys: the field keeps the focus and the caret stays where the person left it.">
        <Dock label="Latin keyboard" rows={LATIN} />
      </Sample>
      <Sample title="A script written right to left" description="The same component with the host's Arabic rows: the first key of a row is at the right, and ArrowLeft is the next key.">
        <Dock dir="rtl" label="Arabic keyboard" rows={ARABIC} />
      </Sample>
      <Sample title="Marks over and under the letters" description="Devanagari and Thai: a mark shows on a dotted circle, and nothing of a letter is cut.">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--fui-space-8)" }}>
          <Dock label="Devanagari keyboard" rows={DEVANAGARI} />
          <Dock label="Thai keyboard" rows={THAI} />
        </div>
      </Sample>
      <Sample title="A keyboard that cannot be used" description="Every key is off, and the rows keep their shape.">
        <div style={{ inlineSize: "100%", maxInlineSize: "26rem" }}>
          <OnScreenKeyboard disabled label="Latin keyboard" rows={LATIN} />
        </div>
      </Sample>
    </SamplePage>
  ),
};

/** The controls of the page change the keyboard; the field it types into holds its own ref. */
function KeyboardPlayground(props: OnScreenKeyboardProps) {
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-2)", maxWidth: "26rem" }}>
      <input aria-label="Answer" className="fui-input" dir={props.dir} onChange={(event) => setValue(event.target.value)} ref={field} value={value} />
      <OnScreenKeyboard {...props} target={field} />
      <p style={note}>{value || "Nothing typed yet"}. Backspace removes a whole cluster and repeats while it is held.</p>
    </div>
  );
}

export const Playground: Story = {
  parameters: { layout: "padded" },
  render: (args) => <KeyboardPlayground {...args} />,
};
