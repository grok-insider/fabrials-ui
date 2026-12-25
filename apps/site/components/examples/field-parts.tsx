"use client";

import {
  Button,
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldSeparator,
  FieldTitle,
  Input,
  useField,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const column = {
  display: "grid",
  gap: "var(--fui-space-4)",
  inlineSize: "min(100%, 24rem)",
} as const;

const muted = { margin: 0, color: "var(--muted-foreground)" } as const;

function OwnControl() {
  const field = useField();
  return (
    <output aria-describedby={field.describedBy} aria-labelledby={field.labelId} style={muted}>
      chat, models
    </output>
  );
}

export const fieldPartsExamples: ExampleSet = {
  examples: [
    {
      id: "parts",
      title: "The parts, around other things",
      description:
        "When something has to stand between them, `FieldLabel`, `FieldContent`, `FieldDescription` and `FieldError` are the same field one piece at a time. They find each other: the control is named by the label and described by the parts that are there, with no id written by hand.",
      code: `<Field required>
  <FieldLabel>Key name</FieldLabel>
  <FieldDescription>Shown in the panel.</FieldDescription>
  <FieldContent>
    <Input />
    <Button size="sm" variant="outline">Suggest one</Button>
  </FieldContent>
</Field>`,
      render: () => (
        <div style={column}>
          <Field required>
            <FieldLabel>Key name</FieldLabel>
            <FieldDescription>Shown in the panel and in every request&apos;s usage.</FieldDescription>
            <FieldContent>
              <Input defaultValue="Harbour" />
              <div>
                <Button size="sm" variant="outline">
                  Suggest one
                </Button>
              </div>
            </FieldContent>
          </Field>
        </div>
      ),
      align: "start",
    },
    {
      id: "titles",
      title: "A title, a rule, an optional field",
      description:
        "`FieldTitle` names a group whose fields have their own labels, and `FieldSeparator` is a rule that can hold a word. `optional` writes the word after the label.",
      code: `<FieldTitle>Delivery</FieldTitle>
<Field label="Street" required><Input /></Field>
<FieldSeparator>or</FieldSeparator>
<Field label="Collection point" optional><Input /></Field>`,
      render: () => (
        <div style={column}>
          <FieldTitle>Delivery</FieldTitle>
          <Field label="Street" required>
            <Input defaultValue="12 North Quay" />
          </Field>
          <FieldSeparator>or</FieldSeparator>
          <Field label="Collection point" optional>
            <Input />
          </Field>
        </div>
      ),
      align: "start",
    },
    {
      id: "error",
      title: "An error is read at once",
      description:
        '`FieldError` is a `role="alert"` of its own: it is read when it appears, and while it is there the control in the field is invalid and described by it.',
      code: `<Field>
  <FieldLabel>Alias</FieldLabel>
  <Input />
  {taken ? <FieldError>A key with this name already exists.</FieldError> : null}
</Field>`,
      render: () => (
        <div style={column}>
          <Field>
            <FieldLabel>Alias</FieldLabel>
            <Input defaultValue="harbour" />
            <FieldError>A key with this name already exists.</FieldError>
          </Field>
        </div>
      ),
      align: "start",
    },
    {
      id: "own",
      title: "What the field says, for a piece of your own",
      description:
        "`useField()` returns the ids of the parts, `describedBy` for those that are there, and whether the field is `invalid`, `required` or `disabled`. The library's controls read it by themselves.",
      code: `function Scopes() {
  const field = useField();
  return <output aria-labelledby={field.labelId} aria-describedby={field.describedBy}>chat, models</output>;
}`,
      render: () => (
        <div style={column}>
          <Field description="Set by the plan of the account." label="Scopes">
            <OwnControl />
          </Field>
        </div>
      ),
      align: "start",
    },
  ],
};
