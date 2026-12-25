"use client";

import type { ReactNode } from "react";
import {
  Calendar,
  Checkbox,
  ChoiceGroup,
  ChoiceOption,
  Combobox,
  ComboboxInput,
  DatePicker,
  DropOverlay,
  Dropzone,
  EditableText,
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FileInput,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputOTP,
  Kbd,
  Label,
  MultiSelect,
  NativeRadio,
  NativeRadioGroup,
  NativeSelect,
  NumberField,
  OnScreenKeyboard,
  PasswordInput,
  RadioGroup,
  RadioGroupItem,
  SearchInput,
  Select,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  Textarea,
} from "@fabrials/ui";
import { Menu, NOOP, Small } from "./parts";

const DAY = new Date(2026, 5, 9);
const KEYS = ["ابتثج", "حخدذر", "سشصضط"].map((row) => [...row].map((value) => ({ value, name: value })));

/** A field and the list it opens. */
const Open = ({ children }: { children: ReactNode }) => <div className="grid w-full gap-1">{children}</div>;

export const specimens: Record<string, () => ReactNode> = {
  calendar: () => (
    <div className="h-full" style={{ zoom: 0.47 }}>
      <Calendar defaultSelected={DAY} locale="en" mode="single" today={DAY} />
    </div>
  ),
  checkbox: () => (
    <div className="grid gap-2">
      <Checkbox defaultChecked label="Archived records" />
      <Checkbox label="Notify the owner" />
    </div>
  ),
  "choice-group": () => (
    <ChoiceGroup aria-label="Tide" className="w-full" defaultValue="low" size="sm">
      <ChoiceOption value="high">High water</ChoiceOption>
      <ChoiceOption value="low">Low water</ChoiceOption>
    </ChoiceGroup>
  ),
  combobox: () => (
    <Open>
      <Combobox defaultInputValue="Ha" items={["Harbour", "Hangar"]}>
        <ComboboxInput aria-label="Workspace" />
      </Combobox>
      <Menu rows={["Harbour", "Hangar"]} />
    </Open>
  ),
  "date-picker": () => (
    <Field label="Due date">
      <DatePicker locale="en" value={DAY} />
    </Field>
  ),
  "drop-overlay": () => (
    <Small at={0.7}>
      <DropOverlay active description="PNG or JPEG, up to 8 MB each.">
        <div className="h-44 rounded-plate bg-card" />
      </DropOverlay>
    </Small>
  ),
  dropzone: () => (
    <Small at={0.7}>
      <Dropzone description="PDF or images, up to 2 MB." />
    </Small>
  ),
  "editable-text": () => (
    <EditableText className="font-semibold" label="Rename the note" onCommit={NOOP} showTrigger value="Harbour notes" />
  ),
  field: () => (
    <Field description="Shown in the account list." label="Account alias">
      <Input defaultValue="Harbour" />
    </Field>
  ),
  "field-parts": () => (
    <Field required>
      <FieldLabel>Key name</FieldLabel>
      <FieldContent>
        <Input defaultValue="Harbour" />
      </FieldContent>
      <FieldError>A key has this name already.</FieldError>
    </Field>
  ),
  "field-set": () => (
    <Small at={0.7}>
      <FieldSet>
        <FieldLegend>Address</FieldLegend>
        <FieldGroup layout="columns">
          <Field label="Street">
            <Input defaultValue="North quay" />
          </Field>
          <Field label="Number">
            <Input defaultValue="12" />
          </Field>
        </FieldGroup>
      </FieldSet>
    </Small>
  ),
  "file-input": () => <FileInput fileName="tides.pdf" label="Choose a file" onClear={NOOP} />,
  input: () => <Input aria-label="Name" defaultValue="Harbour" />,
  "input-group": () => (
    <InputGroup>
      <InputGroupAddon>https://</InputGroupAddon>
      <InputGroupInput aria-label="Host" defaultValue="fabrials.com" />
    </InputGroup>
  ),
  "input-otp": () => <InputOTP aria-label="Code" defaultValue="482" length={5} />,
  label: () => (
    <div className="grid w-full gap-1.5">
      <Label>Workspace name</Label>
      <Input aria-label="Workspace name" placeholder="North" />
    </div>
  ),
  "multi-select": () => (
    <MultiSelect
      id="specimen-providers"
      label="Providers"
      onValueChange={NOOP}
      options={["Grok", "Claude"].map((label) => ({ label, value: label }))}
      value={["Grok", "Claude"]}
    />
  ),
  "native-radio": () => (
    <NativeRadioGroup legend="Sort by" name="specimen-sort">
      <NativeRadio defaultChecked label="Date" name="specimen-sort" value="date" />
      <NativeRadio label="Sender" name="specimen-sort" value="sender" />
    </NativeRadioGroup>
  ),
  "native-select": () => (
    <Field label="Region">
      <NativeSelect>
        <option>Frankfurt</option>
      </NativeSelect>
    </Field>
  ),
  "number-field": () => <NumberField aria-label="Seats" defaultValue={12} />,
  "on-screen-keyboard": () => (
    <Small at={0.75}>
      <OnScreenKeyboard dir="rtl" label="Arabic keyboard" onKey={NOOP} rows={KEYS} />
    </Small>
  ),
  "password-input": () => <PasswordInput aria-label="Password" defaultValue="correct horse" />,
  "radio-group": () => (
    <RadioGroup aria-label="Routing mode" defaultValue="balanced">
      <RadioGroupItem label="Balanced" value="balanced" />
      <RadioGroupItem label="One at a time" value="drain" />
      <RadioGroupItem label="By hand" value="manual" />
    </RadioGroup>
  ),
  "search-input": () => <SearchInput aria-label="Search accounts" placeholder="Search accounts" shortcut={<Kbd>/</Kbd>} />,
  select: () => (
    <Open>
      <Select defaultValue="Standard">
        <SelectTrigger aria-label="Density">
          <SelectValue />
        </SelectTrigger>
      </Select>
      <Menu chosen={0} rows={["Standard", "Compact"]} />
    </Open>
  ),
  slider: () => <Slider aria-label="Volume" className="w-full" defaultValue={64} showValue />,
  switch: () => <Switch defaultChecked label="Daily digest" />,
  textarea: () => <Textarea aria-label="Note" defaultValue="The pump of the north quay needs a new seal." rows={3} />,
};
