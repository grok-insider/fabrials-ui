"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  Button,
  Calendar,
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  DatePicker,
  type DateRange,
  DateRangePicker,
  DropOverlay,
  Dropzone,
  EditableText,
  Field,
  FieldContent,
  FieldDescription,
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
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  Kbd,
  Label,
  MultiSelect,
  NativeCheckbox,
  NativeRadio,
  NativeRadioGroup,
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
  NumberField,
  type OnScreenKey,
  OnScreenKeyboard,
  PasswordInput,
  RadioGroup,
  RadioGroupItem,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  formatDate,
  useOnScreenKeyboard,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

function FieldDemo() {
  const [alias, setAlias] = useState("N");
  return (
    <Frame width="field">
      <Field
        label="Account alias"
        description="Shown in the account list."
        error={alias.trim().length < 3 ? "Use 3 letters or more." : undefined}
      >
        <Input name="alias" value={alias} onChange={(event) => setAlias(event.currentTarget.value)} />
      </Field>
    </Frame>
  );
}

function SwitchDemo() {
  const [on, setOn] = useState(true);
  return (
    <Frame width="fit">
      <Switch checked={on} label="Email a stale-sync notice" onCheckedChange={setOn} />
    </Frame>
  );
}

function FileInputDemo() {
  const [name, setName] = useState<string | null>(null);
  return (
    <FileInput
      label="Choose a file"
      name="attachment"
      description="PDF or an image, up to 5 MB."
      fileName={name}
      onFilesChange={(files) => setName(files[0]?.name ?? null)}
      onClear={() => setName(null)}
    />
  );
}

function NativeChoicesDemo() {
  const [rows, setRows] = useState([true, false, false]);
  const ticked = rows.filter(Boolean).length;
  return (
    <>
      <NativeRadioGroup legend="Sort messages by" name="sort-demo">
        <NativeRadio name="sort-demo" value="date" label="Date received" defaultChecked />
        <NativeRadio name="sort-demo" value="sender" label="Sender" />
        <NativeRadio name="sort-demo" value="size" label="Size" />
      </NativeRadioGroup>
      <div className="grid gap-2">
        <NativeCheckbox
          label="Select all"
          checked={ticked === rows.length}
          indeterminate={ticked > 0 && ticked < rows.length}
          onChange={(event) => setRows(rows.map(() => event.currentTarget.checked))}
        />
        {["Ana Lopez", "Kai Nakamura", "Priya Shah"].map((name, index) => (
          <NativeCheckbox
            key={name}
            label={name}
            checked={rows[index]}
            onChange={() => setRows(rows.map((value, at) => (at === index ? !value : value)))}
          />
        ))}
      </div>
    </>
  );
}

function MultiSelectDemo() {
  const [value, setValue] = useState<string[]>(["grok", "codex"]);
  return (
    <MultiSelect
      id="providers-filter"
      label="Providers"
      options={[
        { value: "grok", label: "Grok" },
        { value: "claude", label: "Claude Code" },
        { value: "codex", label: "Codex" },
        { value: "cursor", label: "Cursor" },
      ]}
      value={value}
      onValueChange={setValue}
    />
  );
}

function SearchDemo() {
  const [query, setQuery] = useState("");
  const accounts = ["North workspace", "Harbour lab", "Field office", "Night shift"];
  const shown = accounts.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Frame width="field">
      <SearchInput
        aria-label="Search accounts"
        placeholder="Search accounts"
        value={query}
        onValueChange={setQuery}
        shortcut={<Kbd>/</Kbd>}
      />
      <p className="text-sm text-muted-foreground" role="status">
        {shown.length ? shown.join(", ") : "No account matches."}
      </p>
    </Frame>
  );
}

function SliderDemo() {
  const [range, setRange] = useState<number | readonly number[]>([20, 80]);
  return (
    <Frame width="field">
      <Field label="Volume">
        <Slider defaultValue={64} showValue />
      </Field>
      <Field label="Price range">
        <Slider
          value={range}
          onValueChange={setRange}
          thumbLabels={["Minimum price", "Maximum price"]}
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          locale="en-GB"
          showValue
        />
      </Field>
      <Field label="Quality">
        <Slider
          defaultValue={3}
          min={1}
          max={5}
          marks={[{ value: 1, label: "Draft" }, 2, { value: 3, label: "Good" }, 4, { value: 5, label: "Best" }]}
        />
      </Field>
    </Frame>
  );
}

// A fixed day: the server and the reader's browser must draw the same month and the same today, whatever their time zones.
const CALENDAR_TODAY = new Date(2026, 10, 12);

function CalendarDemo() {
  const [day, setDay] = useState(CALENDAR_TODAY);
  return (
    <Frame width="fit">
      <Calendar mode="single" selected={day} onSelect={(_, chosen) => setDay(chosen)} required today={CALENDAR_TODAY} />
      <p className="text-center text-sm text-muted-foreground" role="status">
        Chosen: {formatDate(day, { format: "date" })}
      </p>
    </Frame>
  );
}

function DatePickerDemo() {
  const [due, setDue] = useState<Date | null>(null);
  const [trip, setTrip] = useState<DateRange | null>(null);
  return (
    <Frame width="field">
      <Field label="Due date">
        <DatePicker value={due} onValueChange={setDue} clearable />
      </Field>
      <Field label="Trip">
        <DateRangePicker value={trip} onValueChange={setTrip} clearable />
      </Field>
    </Frame>
  );
}

function DropzoneDemo() {
  const [files, setFiles] = useState<string[]>([]);
  const [error, setError] = useState<string | undefined>();
  return (
    <Frame width="form">
      <Dropzone
        description="PDF or images, up to 2 MB."
        accept=".pdf,image/*"
        maxSize={2 * 1024 * 1024}
        onFilesChange={(next) => {
          setFiles((now) => [...now, ...next.map((file) => file.name)]);
          setError(undefined);
        }}
        onFilesRejected={(refused) => setError(`${refused.map((item) => item.file.name).join(", ")} cannot be added.`)}
        error={error}
      >
        {files.length ? <p className="text-sm">{files.join(", ")}</p> : null}
      </Dropzone>
    </Frame>
  );
}

const dragged = [
  { value: "fits", label: "A picture" },
  { value: "refused", label: "A spreadsheet" },
  { value: "nothing", label: "Nothing" },
];

function DropOverlayDemo() {
  const [files, setFiles] = useState(["harbour.png", "orchard.png"]);
  const [drag, setDrag] = useState("fits");
  return (
    <Frame width="form">
      <DropOverlay
        accept="image/png,image/jpeg"
        description="PNG or JPEG, up to 8 MB each."
        // Without it the panel answers to a real drag. The keys below stand for one.
        active={drag === "nothing" ? undefined : true}
        refused={drag === "refused"}
        onDrop={(dropped) => setFiles([...files, ...dropped.map((file) => file.name)])}
      >
        <ul className="grid min-h-40 content-start gap-2 rounded-md bg-card p-5 text-sm">
          {files.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </DropOverlay>
      <ToggleGroup aria-label="What is being dragged" size="sm" value={[drag]} onValueChange={([next]) => next && setDrag(next)}>
        {dragged.map(({ value, label }) => (
          <ToggleGroupItem key={value} value={value}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Frame>
  );
}

function EditableTextDemo() {
  const [title, setTitle] = useState("Harbour notes");
  return (
    <Frame width="field">
      <div className="grid gap-1 rounded-md bg-card p-5">
        <EditableText className="text-base font-semibold" label="Rename the note" value={title} onCommit={setTitle} showTrigger />
        <p className="text-sm text-muted-foreground">Edited by Ada Rivera on 21 September</p>
      </div>
    </Frame>
  );
}

const ARABIC: OnScreenKey[][] = [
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
    { kind: "space", width: 4, value: " " },
    { value: "،", name: "Arabic comma" },
  ],
];

function OnScreenKeyboardDemo() {
  const field = useRef<HTMLInputElement>(null);
  const [word, setWord] = useState("");
  const keyboard = useOnScreenKeyboard({ defaultOpen: true, storageKey: "arabic-keyboard" });
  return (
    <Frame width="field">
      <Field label="A word in Arabic">
        <Input
          {...keyboard.inputProps}
          ref={field}
          dir="rtl"
          lang="ar"
          value={word}
          onChange={(event) => setWord(event.currentTarget.value)}
        />
      </Field>
      {keyboard.open && <OnScreenKeyboard dir="rtl" label="Arabic keyboard" rows={ARABIC} target={field} />}
      <Button className="justify-self-start" onClick={keyboard.toggle} size="sm" variant="outline">
        {keyboard.open ? "Hide the keyboard" : "Show the keyboard"}
      </Button>
    </Frame>
  );
}

function FieldPartsDemo() {
  const [name, setName] = useState("Harbour");
  return (
    <Frame width="field">
      <Field required>
        <FieldLabel>Key name</FieldLabel>
        <FieldContent>
          <Input value={name} onChange={(event) => setName(event.currentTarget.value)} />
          <Button className="justify-self-start" onClick={() => setName("Harbour 2")} size="sm" variant="outline">
            Suggest another
          </Button>
        </FieldContent>
        <FieldDescription>Shown in the panel and in the usage of every request.</FieldDescription>
        {name === "Harbour" && <FieldError>A key with this name already exists.</FieldError>}
      </Field>
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  calendar: () => <CalendarDemo />,
  checkbox: () => (
    <Frame width="fit">
      <FieldSet>
        <FieldLegend variant="label">Include in the export</FieldLegend>
        <Checkbox defaultChecked label="Messages" />
        <Checkbox defaultChecked label="Attachments" />
        <Checkbox label="Deleted messages" description="Those of the last 30 days." />
      </FieldSet>
    </Frame>
  ),
  combobox: () => (
    <Frame width="field">
      <Field label="Time zone">
        <Combobox items={["America/Lima", "Asia/Tokyo", "Europe/Madrid"]}>
          <ComboboxInput placeholder="Search a city" showClear />
          <ComboboxContent>
            <ComboboxEmpty>No city with that name.</ComboboxEmpty>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
    </Frame>
  ),
  "date-picker": () => <DatePickerDemo />,
  "drop-overlay": () => <DropOverlayDemo />,
  dropzone: () => <DropzoneDemo />,
  "editable-text": () => <EditableTextDemo />,
  field: () => <FieldDemo />,
  "field-parts": () => <FieldPartsDemo />,
  "field-set": () => (
    <Frame width="form">
      <form onSubmit={(event) => event.preventDefault()} className="grid gap-5">
        <FieldSet>
          <FieldLegend>Name</FieldLegend>
          <FieldGroup layout="columns">
            <Field label="Given name">
              <Input defaultValue="Ana" />
            </Field>
            <Field label="Family name">
              <Input defaultValue="Lopez" />
            </Field>
          </FieldGroup>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Email addresses</FieldLegend>
          <Field label="Address">
            <Input type="email" defaultValue="ana@example.com" />
          </Field>
        </FieldSet>
      </form>
    </Frame>
  ),
  "file-input": () => (
    <Frame width="field">
      <FileInputDemo />
    </Frame>
  ),
  input: () => (
    <Frame width="field">
      <Field label="Account alias">
        <Input name="alias" placeholder="Engineering" />
      </Field>
    </Frame>
  ),
  "input-group": () => (
    <Frame width="field">
      <InputGroup>
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput aria-label="Host" placeholder="fabrials.com" />
      </InputGroup>
    </Frame>
  ),
  "input-otp": () => (
    <Frame width="fit">
      <Field label="Verification code" description="Enter the 6-digit code we sent to your phone.">
        <InputOTP length={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot index={3} />
            <InputOTPSlot index={4} />
            <InputOTPSlot index={5} />
          </InputOTPGroup>
        </InputOTP>
      </Field>
    </Frame>
  ),
  label: () => (
    <Frame width="field">
      <div className="grid gap-1.5">
        <Label htmlFor="workspace-name">Workspace name</Label>
        <Input id="workspace-name" name="workspace" defaultValue="North" />
      </div>
    </Frame>
  ),
  "multi-select": () => (
    <Frame width="fit">
      <MultiSelectDemo />
    </Frame>
  ),
  "native-radio": () => (
    <Frame width="fit">
      <NativeChoicesDemo />
    </Frame>
  ),
  "native-select": () => (
    <Frame width="field">
      <Field label="Region">
        <NativeSelect name="region" defaultValue="fra">
          <NativeSelectOptGroup label="Europe">
            <NativeSelectOption value="fra">Frankfurt</NativeSelectOption>
            <NativeSelectOption value="hel">Helsinki</NativeSelectOption>
          </NativeSelectOptGroup>
          <NativeSelectOptGroup label="United States">
            <NativeSelectOption value="ash">Ashburn</NativeSelectOption>
          </NativeSelectOptGroup>
        </NativeSelect>
      </Field>
    </Frame>
  ),
  "number-field": () => (
    <Frame width="field">
      <Field label="Seats">
        <NumberField defaultValue={12} min={1} max={500} />
      </Field>
      <Field label="Timeout">
        <NumberField defaultValue={1500} min={0} step={100} unit="ms" />
      </Field>
    </Frame>
  ),
  "on-screen-keyboard": () => <OnScreenKeyboardDemo />,
  "password-input": () => (
    <Frame width="field">
      <Field label="Password" description="At least 12 characters.">
        <PasswordInput autoComplete="new-password" defaultValue="correct horse battery" />
      </Field>
    </Frame>
  ),
  "radio-group": () => (
    <Frame width="fit">
      <Field label="When the quota runs out">
        <RadioGroup defaultValue="wait">
          <RadioGroupItem value="wait" label="Wait for the reset" />
          <RadioGroupItem value="next" label="Use the next account" />
          <RadioGroupItem value="ask" label="Ask me" description="The request waits for the answer." />
        </RadioGroup>
      </Field>
    </Frame>
  ),
  "search-input": () => <SearchDemo />,
  select: () => (
    <Frame width="field">
      <Field label="Keep deleted messages">
        <Select defaultValue="month" items={{ week: "7 days", month: "30 days", quarter: "90 days" }}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">7 days</SelectItem>
            <SelectItem value="month">30 days</SelectItem>
            <SelectItem value="quarter">90 days</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </Frame>
  ),
  slider: () => <SliderDemo />,
  switch: () => <SwitchDemo />,
  textarea: () => (
    <Frame width="field">
      <Field label="Note">
        <Textarea name="note" autoResize minRows={2} maxRows={8} placeholder="What should the operator know?" />
      </Field>
    </Frame>
  ),
};
