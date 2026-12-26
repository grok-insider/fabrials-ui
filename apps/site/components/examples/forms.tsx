"use client";

import { useState } from "react";
import {
  Button,
  Checkbox,
  Field,
  Input,
  NumberField,
  PasswordInput,
  Radio,
  RadioGroup,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  SliderGroup,
  Switch,
  Textarea,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const form = { display: "grid", gap: "var(--fui-space-4)", width: "min(100%, 22rem)" } as const;
const choices = { display: "grid", justifyItems: "start", gap: "var(--fui-space-2)" } as const;

function Alias() {
  const [alias, setAlias] = useState("");
  return (
    <Field description="Shown in the account list." error={alias.trim() === "" ? "Enter an alias." : undefined} label="Account alias">
      <Input name="alias" onChange={(event) => setAlias(event.currentTarget.value)} placeholder="Engineering" value={alias} />
    </Field>
  );
}

function Notifications() {
  const [on, setOn] = useState(true);
  return (
    <div style={form}>
      <Switch checked={on} description="A desktop notice when a quota resets." label="Quota resets" labelPosition="start" onCheckedChange={setOn} />
    </div>
  );
}

const REGIONS = ["Frankfurt", "Helsinki", "Ashburn", "Singapore"];

function Regions() {
  const [regions, setRegions] = useState<string[]>(["Frankfurt", "Helsinki"]);
  return (
    <div style={{ width: "min(100%, 14rem)" }}>
      <Select multiple onValueChange={setRegions} value={regions}>
        <SelectTrigger aria-label="Regions">
          <SelectValue placeholder="Any region" />
        </SelectTrigger>
        <SelectContent
          aria-label="Regions"
          footer={
            <Button onClick={() => setRegions([])} size="sm" variant="ghost">
              Clear regions
            </Button>
          }
        >
          {REGIONS.map((region) => (
            <SelectItem key={region} value={region}>
              {region}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export const fieldExamples: ExampleSet = {
  examples: [
    {
      id: "field",
      title: "Label, hint and error",
      description:
        "`Field` names the control inside it, describes it with the `description` and the `error`, and marks it invalid. The library's controls read that by themselves, so nothing is wired by hand. The error is announced when it appears.",
      code: `<Field label="Account alias" description="Shown in the account list." error={error}>
  <Input name="alias" value={alias} onChange={update} />
</Field>`,
      render: () => (
        <div style={form}>
          <Alias />
        </div>
      ),
    },
    {
      id: "own",
      title: "A control of your own",
      description:
        "A function child receives `id`, `aria-describedby`, `aria-invalid`, `required` and `disabled` to spread on an element that is not one of the library's. Deeper in a tree, `useField()` gives the same.",
      code: `<Field label="Daily report" description="In the time zone of the workspace.">
  {(props) => <input {...props} type="time" className="fui-input" defaultValue="07:30" />}
</Field>`,
      render: () => (
        <div style={form}>
          <Field description="In the time zone of the workspace." label="Daily report">
            {(props) => <input {...props} className="fui-input" defaultValue="07:30" type="time" />}
          </Field>
        </div>
      ),
    },
    {
      id: "kinds",
      title: "Fields for what they hold",
      description: "`SearchInput` clears with Escape and a button, `PasswordInput` shows and hides its value, `NumberField` steps with arrows and keys, `Textarea autoResize` grows with its text.",
      code: `<SearchInput aria-label="Search senders" placeholder="Search senders" />
<PasswordInput aria-label="App password" />
<NumberField aria-label="Batch size" defaultValue={500} min={100} max={5000} step={100} unit="rows" />
<Textarea autoResize minRows={2} maxRows={6} aria-label="Note" />`,
      render: () => (
        <div style={form}>
          <SearchInput aria-label="Search senders" placeholder="Search senders" />
          <PasswordInput aria-label="App password" defaultValue="correct horse" />
          <NumberField aria-label="Batch size" defaultValue={500} max={5000} min={100} step={100} unit="rows" />
          <Textarea aria-label="Note" autoResize maxRows={6} minRows={2} placeholder="What should the operator know?" />
        </div>
      ),
    },
    {
      id: "required",
      title: "Required, optional, and the words for them",
      description:
        "`required` adds an asterisk, the word itself for a screen reader and `required` on the control; `optional` writes the word in muted ink, and `required` wins when both are given. A `LabelsProvider` sets both words for every field (scope `field`).",
      code: `<Field label="Street address" required><Input /></Field>
<Field label="Second line" optional><Input /></Field>`,
      render: () => (
        <div style={form}>
          <Field label="Street address" required>
            <Input defaultValue="12 North Quay" />
          </Field>
          <Field label="Second line" optional>
            <Input />
          </Field>
        </div>
      ),
    },
    {
      id: "disabled",
      title: "Off, and why",
      description: "`disabled` turns the control off and leaves the words around it readable, so the description can say why.",
      code: `<Field label="Workspace address" description="Only an owner can change this." disabled>
  <Input defaultValue="harbour" />
</Field>`,
      render: () => (
        <div style={form}>
          <Field description="Only an owner can change this." disabled label="Workspace address">
            <Input defaultValue="harbour" />
          </Field>
        </div>
      ),
    },
  ],
};

export const selectExamples: ExampleSet = {
  examples: [
    {
      id: "basic",
      title: "One of a few",
      description:
        "`Select` is a button that opens a list under it: the trigger shows `SelectValue`, and the list holds one `SelectItem` per choice. `items` maps each value to the words the trigger shows. A `Field` names it; so does a `Label` whose `htmlFor` is the trigger's `id`.",
      code: `<Field label="Density">
  <Select defaultValue="standard" items={{ standard: "Standard", compact: "Compact" }}>
    <SelectTrigger><SelectValue /></SelectTrigger>
    <SelectContent>
      <SelectItem value="standard">Standard</SelectItem>
      <SelectItem value="compact">Compact</SelectItem>
    </SelectContent>
  </Select>
</Field>`,
      render: () => (
        <div style={{ width: "min(100%, 14rem)" }}>
          <Field label="Density">
            <Select defaultValue="standard" items={{ standard: "Standard", compact: "Compact" }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="compact">Compact</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      ),
    },
    {
      id: "several",
      title: "Several, with a key under the list",
      description:
        "With `multiple` each row carries a box to tick and the list stays open. `footer` holds what is not an option: here, the key that clears the choice. `MultiSelect` is this with a label over it and a summary in the trigger.",
      code: `<Select multiple value={regions} onValueChange={setRegions}>
  <SelectTrigger aria-label="Regions"><SelectValue placeholder="Any region" /></SelectTrigger>
  <SelectContent
    footer={
      <Button size="sm" variant="ghost" onClick={() => setRegions([])}>
        Clear regions
      </Button>
    }
  >
    <SelectItem value="Frankfurt">Frankfurt</SelectItem>
    <SelectItem value="Helsinki">Helsinki</SelectItem>
  </SelectContent>
</Select>`,
      render: () => <Regions />,
    },
  ],
};

export const checkboxExamples: ExampleSet = {
  examples: [
    {
      id: "label",
      title: "With its words",
      description: "`label` puts the words beside the box and makes both one target; `description` is a line under them, read after the name. Without a `label` it is the box alone, for a row that names it in its own way.",
      code: `<Checkbox defaultChecked label="Include archived records" />
<Checkbox label="Notify the owner" description="One message when the export is ready." />`,
      render: () => (
        <div style={choices}>
          <Checkbox defaultChecked label="Include archived records" />
          <Checkbox description="One message when the export is ready." label="Notify the owner" />
        </div>
      ),
    },
    {
      id: "indeterminate",
      title: "Some of a list",
      description: "`indeterminate` shows a dash for a parent whose children are partly chosen; pressing it chooses all of them.",
      code: `<Checkbox label="2 of 5 senders" indeterminate={some && !all} checked={all} onCheckedChange={toggleAll} />`,
      render: () => <Checkbox indeterminate label="2 of 5 senders" />,
    },
  ],
};

export const switchExamples: ExampleSet = {
  examples: [
    {
      id: "setting",
      title: "A setting that applies at once",
      description: "A switch changes something now, without a Save. In a list of settings `labelPosition=\"start\"` puts the words first and the switch at the end of the row; the whole row answers.",
      code: `<Switch
  label="Quota resets"
  description="A desktop notice when a quota resets."
  labelPosition="start"
  checked={on}
  onCheckedChange={setOn}
/>`,
      render: () => <Notifications />,
    },
    {
      id: "inline",
      title: "On its own",
      description: "Outside a list the words follow the switch, as they follow a check box.",
      code: `<Switch defaultChecked label="Show archived accounts" />`,
      render: () => <Switch defaultChecked label="Show archived accounts" />,
    },
  ],
};

export const radioGroupExamples: ExampleSet = {
  examples: [
    {
      id: "group",
      title: "One of several, all in view",
      description: "`RadioGroup` holds one `Radio` per choice, each with its `value`; the arrows move between them. Its name is the label of the `Field` around it, or `aria-label`. A choice has a `label` and, when it needs one, a `description`.",
      code: `<Field label="Routing mode">
  <RadioGroup defaultValue="balanced">
    <Radio value="balanced" label="Balanced across accounts" />
    <Radio value="drain" label="Drain one account at a time" />
    <Radio value="manual" label="Manual only" description="Nothing moves until you say so." />
  </RadioGroup>
</Field>`,
      render: () => (
        <Field label="Routing mode">
          <RadioGroup defaultValue="balanced">
            <Radio label="Balanced across accounts" value="balanced" />
            <Radio label="Drain one account at a time" value="drain" />
            <Radio description="Nothing moves until you say so." label="Manual only" value="manual" />
          </RadioGroup>
        </Field>
      ),
    },
  ],
};

export const sliderExamples: ExampleSet = {
  examples: [
    {
      id: "value",
      title: "A value with its reading",
      description: "`showValue` prints the value at the end of the track; `marks` draws a ruler under it, each mark optionally labelled.",
      code: `<Slider aria-label="Batch size" defaultValue={40} showValue marks={[0, 25, 50, 75, 100]} />`,
      render: () => (
        <div style={{ width: "min(100%, 22rem)" }}>
          <Slider aria-label="Batch size" defaultValue={40} marks={[0, 25, 50, 75, 100]} showValue />
        </div>
      ),
    },
    {
      id: "range",
      title: "A range",
      description: "Pass an array for two thumbs and `thumbLabels` to name each one.",
      code: `<Slider defaultValue={[20, 80]} thumbLabels={["Minimum price", "Maximum price"]} showValue />`,
      render: () => (
        <div style={{ width: "min(100%, 22rem)" }}>
          <Slider defaultValue={[20, 80]} showValue thumbLabels={["Minimum price", "Maximum price"]} />
        </div>
      ),
    },
    {
      id: "row",
      title: "A name, a track and a reading",
      description:
        "`label` makes the slider a row of name, track and value, and the name is the thumb's; `unit` is said and written after the value, including in `aria-valuetext`. `onValueCommitted` runs once when a drag ends or a key is released. `SliderGroup` lines several of them up column by column.",
      code: `<Slider label="Rows per page" defaultValue={40} max={200} step={10} unit="rows" showValue />

<SliderGroup>
  <Slider label="Try again after" defaultValue={5} max={60} unit="min" showValue />
  <Slider label="Give up after" defaultValue={45} max={60} unit="min" showValue />
</SliderGroup>`,
      render: () => (
        <div style={{ ...form, width: "min(100%, 32rem)" }}>
          <Slider defaultValue={40} label="Rows per page" max={200} showValue step={10} unit="rows" />
          <SliderGroup>
            <Slider defaultValue={5} label="Try again after" max={60} showValue unit="min" />
            <Slider defaultValue={45} label="Give up after" max={60} showValue unit="min" />
          </SliderGroup>
        </div>
      ),
    },
  ],
};
