"use client";

import { useRef, useState } from "react";
import { Button, Field, Input, type OnScreenKey, OnScreenKeyboard, useOnScreenKeyboard } from "@fabrials/ui";
import type { ExampleSet } from "./types";

const column = {
  display: "grid",
  gap: "var(--fui-space-4)",
  inlineSize: "min(100%, 24rem)",
} as const;

const LETTERS: OnScreenKey[][] = [
  [
    { value: "ا", name: "alif" },
    { value: "ب", name: "ba" },
    { value: "ت", name: "ta" },
    { value: "ث", name: "tha" },
    { value: "ج", name: "jim" },
  ],
  [
    { value: "ح", name: "ha" },
    { value: "خ", name: "kha" },
    { value: "د", name: "dal" },
    { value: "ذ", name: "dhal" },
    { value: "ر", name: "ra" },
  ],
  [
    { value: "س", name: "sin" },
    { value: "ش", name: "shin" },
    { value: "ص", name: "sad" },
    { value: "ض", name: "dad" },
    { kind: "backspace", value: "" },
  ],
  [
    { kind: "space", value: " ", width: 4 },
    { value: "،", name: "Arabic comma" },
  ],
];

function ArabicField() {
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  return (
    <div style={column}>
      <Field label="A word in Arabic">
        <Input dir="rtl" lang="ar" onChange={(event) => setValue(event.currentTarget.value)} ref={field} value={value} />
      </Field>
      <OnScreenKeyboard dir="rtl" label="Arabic keyboard" rows={LETTERS} target={field} />
    </div>
  );
}

function KeyboardOnDemand() {
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const keyboard = useOnScreenKeyboard({ storageKey: "example-keyboard" });
  return (
    <div style={column}>
      <Field label="A name in Arabic">
        <Input
          {...keyboard.inputProps}
          dir="rtl"
          lang="ar"
          onChange={(event) => setValue(event.currentTarget.value)}
          ref={field}
          value={value}
        />
      </Field>
      {keyboard.open && <OnScreenKeyboard dir="rtl" label="Arabic keyboard" rows={LETTERS} target={field} />}
      <Button onClick={keyboard.toggle} size="sm" style={{ justifySelf: "start" }} variant="outline">
        {keyboard.open ? "Hide" : "Show"} the keyboard
      </Button>
    </div>
  );
}

export const onScreenKeyboardExamples: ExampleSet = {
  examples: [
    {
      id: "letters",
      title: "Letters under a field",
      description:
        "`rows` is the host's layout and `target` the field the keys write into: a key writes at the caret, replaces the selection and dispatches a real input event, so a controlled field updates. A press never takes the focus from the field, so the caret stays where it was.",
      code: `const field = useRef<HTMLInputElement>(null);

<Input ref={field} dir="rtl" lang="ar" value={word} onChange={update} />
<OnScreenKeyboard rows={LETTERS} target={field} dir="rtl" label="Arabic keyboard" />`,
      render: () => <ArabicField />,
      align: "start",
    },
    {
      id: "on-demand",
      title: "Up when it is needed",
      description:
        "`useOnScreenKeyboard` opens it by itself where the pointer is a finger, and from the first press of the key the person holds it open or shut, which is remembered. `inputProps` keeps the device's own keyboard down while this one is up.",
      code: `const keyboard = useOnScreenKeyboard({ storageKey: "arabic" });

<Input {...keyboard.inputProps} ref={field} dir="rtl" />
{keyboard.open && <OnScreenKeyboard rows={LETTERS} target={field} dir="rtl" label="Arabic keyboard" />}
<Button onClick={keyboard.toggle}>{keyboard.open ? "Hide" : "Show"} the keyboard</Button>`,
      render: () => <KeyboardOnDemand />,
      align: "start",
    },
  ],
};
