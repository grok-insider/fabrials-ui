// Every control beside the others: a line of them at each size, each one inside a Field that names it, and the marks with their words.
import { useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bold, Italic, ListFilter, X } from "lucide-react";
import {
  Button,
  ButtonGroup,
  Checkbox,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  type ControlSize,
  DatePicker,
  Dropzone,
  EditableText,
  Field,
  FieldSet,
  FieldLegend,
  FileInput,
  FilterChip,
  IconButton,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputOTP,
  MultiSelect,
  NativeCheckbox,
  NativeRadio,
  NativeRadioGroup,
  NativeSelect,
  NumberField,
  PasswordInput,
  Radio,
  RadioGroup,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  Textarea,
  ThemeSwitcher,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from "@fabrials/ui";
import { Block, Frame, Page } from "./story-frame";

const meta = {
  title: "Tests/Control rows",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const nothing = () => undefined;
const PLACES = ["Harbour", "Lighthouse", "Market", "Station"];
const TAGS = ["fees", "invoices", "archive"];

// ------------------------------------------------------------------ the three sizes

/** One control of a line. The first element inside is its outer box, which is what the spec measures. */
function Piece({ name, width, children }: { name: string; width?: string; children: ReactNode }) {
  return (
    <div data-piece={name} style={{ flex: "none", inlineSize: width }}>
      {children}
    </div>
  );
}
const FIELD = "8.5rem";

function Options({ none }: { none: string }) {
  return (
    <ComboboxContent>
      <ComboboxEmpty>{none}</ComboboxEmpty>
      <ComboboxList>
        {(option: string) => (
          <ComboboxItem key={option} value={option}>
            {option}
          </ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxContent>
  );
}

function PlaceSelect({ size, label, readOnly }: { size?: ControlSize; label?: string; readOnly?: boolean }) {
  return (
    <Select defaultValue="Harbour" readOnly={readOnly}>
      <SelectTrigger aria-label={label} size={size}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PLACES.map((place) => (
          <SelectItem key={place} value={place}>
            {place}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TagsCombobox({ size, label, chosen = ["fees"] }: { size?: ControlSize; label?: string; chosen?: string[] }) {
  return (
    <Combobox defaultValue={chosen} items={TAGS} multiple>
      <ComboboxChips size={size}>
        <ComboboxValue>
          {(tags: string[]) =>
            tags.map((tag) => (
              <ComboboxChip key={tag} removeLabel={`Remove ${tag}`}>
                {tag}
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxChipsInput aria-label={label} />
      </ComboboxChips>
      <Options none="No tag matches." />
    </Combobox>
  );
}

const line = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-2)" } as const;

function Sized({ size }: { size: ControlSize }) {
  return (
    <>
      <div data-row={size} style={line}>
        <Piece name="Input" width={FIELD}>
          <Input aria-label="Place" defaultValue="Harbour" size={size} />
        </Piece>
        <Piece name="Select" width={FIELD}>
          <PlaceSelect label="Place, a menu" size={size} />
        </Piece>
        <Piece name="NativeSelect" width={FIELD}>
          <NativeSelect aria-label="Place, the browser's menu" size={size}>
            {PLACES.map((place) => (
              <option key={place}>{place}</option>
            ))}
          </NativeSelect>
        </Piece>
        <Piece name="Combobox" width={FIELD}>
          <Combobox defaultValue="Harbour" items={PLACES}>
            <ComboboxInput aria-label="Place, to filter" size={size} />
            <Options none="No place matches." />
          </Combobox>
        </Piece>
        <Piece name="NumberField" width={FIELD}>
          <NumberField aria-label="Seats" defaultValue={12} size={size} />
        </Piece>
        <Piece name="SearchInput" width={FIELD}>
          <SearchInput aria-label="Search" defaultValue="Harbour" size={size} />
        </Piece>
        <Piece name="Button">
          <Button size={size}>Apply</Button>
        </Piece>
        <Piece name="IconButton">
          <IconButton label="Filter" size={size} variant="outline">
            <ListFilter aria-hidden />
          </IconButton>
        </Piece>
        <Piece name="ToggleGroup">
          <ToggleGroup aria-label="Range" defaultValue={["7d"]} size={size}>
            <ToggleGroupItem value="24h">24 h</ToggleGroupItem>
            <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
          </ToggleGroup>
        </Piece>
      </div>
      <div data-row={size} style={line}>
        <Piece name="PasswordInput" width={FIELD}>
          <PasswordInput aria-label="Password" defaultValue="harbour" size={size} />
        </Piece>
        <Piece name="InputGroup" width={FIELD}>
          <InputGroup size={size}>
            <InputGroupAddon>#</InputGroupAddon>
            <InputGroupInput aria-label="Channel" defaultValue="harbour" />
          </InputGroup>
        </Piece>
        <Piece name="ComboboxChips" width="12rem">
          <TagsCombobox label="Tags" size={size} />
        </Piece>
        <Piece name="DatePicker" width={FIELD}>
          <DatePicker aria-label="Day" defaultValue={new Date(2026, 2, 9)} size={size} />
        </Piece>
        <Piece name="ButtonGroup">
          <ButtonGroup aria-label="Weight" size={size}>
            <Button variant="outline">Bold</Button>
            <Button variant="outline">Italic</Button>
          </ButtonGroup>
        </Piece>
        <Piece name="Toggle">
          <Toggle defaultPressed size={size}>
            Live
          </Toggle>
        </Piece>
        <Piece name="Toggle, outline">
          <Toggle size={size} variant="outline">
            Live
          </Toggle>
        </Piece>
        <Piece name="Toggles in a group">
          <ToggleGroup aria-label="Style" defaultValue={["bold"]} multiple size={size}>
            <Toggle aria-label="Bold" value="bold">
              <Bold aria-hidden />
            </Toggle>
            <Toggle aria-label="Italic" value="italic">
              <Italic aria-hidden />
            </Toggle>
          </ToggleGroup>
        </Piece>
        <Piece name="ThemeSwitcher">
          <ThemeSwitcher onValueChange={nothing} size={size} value="system" />
        </Piece>
        <Piece name="FileInput">
          <FileInput label="Choose a file" size={size} />
        </Piece>
        <Piece name="InputOTP">
          <InputOTP aria-label="Code" defaultValue="47" length={3} size={size} />
        </Piece>
      </div>
      <MultiSelect id={`places-${size}`} label="Places" onValueChange={nothing} options={PLACES.map((label) => ({ value: label, label }))} size={size} value={["Harbour", "Market"]} />
    </>
  );
}

/** Rows as a host writes them: the pieces are its children, nothing has a width, and it does not wrap. */
function Beside() {
  const row = { display: "flex", gap: "var(--fui-space-2)" } as const;
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", gridTemplateColumns: "minmax(0, 1fr)", maxInlineSize: "24rem" }}>
      <div data-beside style={row}>
        <Input aria-label="Name" placeholder="Name" />
        <NativeSelect aria-label="Region">
          <option>Harbour</option>
        </NativeSelect>
        <Button>Add</Button>
      </div>
      <div data-beside style={row}>
        <SearchInput aria-label="Accounts" placeholder="Search accounts" />
        <Button variant="outline">New account</Button>
      </div>
      <div data-beside style={row}>
        <ToggleGroup aria-label="View" defaultValue={["list"]}>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
          <ToggleGroupItem value="board">Board</ToggleGroupItem>
        </ToggleGroup>
        <Combobox items={PLACES}>
          <ComboboxInput aria-label="Berth" placeholder="Berth" />
          <Options none="No berth matches." />
        </Combobox>
      </div>
      <div data-beside style={row}>
        <Slider aria-label="Zoom" defaultValue={40} />
        <Toggle variant="outline">Fit to width</Toggle>
      </div>
      <div data-beside style={{ ...row, alignItems: "center" }}>
        <span>The ledger of October holds 148 entries that nobody has reviewed yet</span>
        <Button variant="outline">Open</Button>
      </div>
    </div>
  );
}

export const Sizes: Story = {
  render: () => (
    <Page wide title="Control rows" description="Every control at each of the three sizes. In a line they are equally tall and their words share a baseline.">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Block key={size} title={`size="${size}"`}>
          <Sized size={size} />
        </Block>
      ))}
      <Block title="Beside a field a key keeps its words">
        <Beside />
      </Block>
    </Page>
  ),
};

// ------------------------------------------------------------------ each one in a field

type FieldState = { description?: string; error?: string; disabled?: boolean; required?: boolean; readOnly?: boolean };

/** One field for each kind of control. Nothing is wired by hand: the control takes its name and its state from the field. */
function Fields({ readOnly, ...state }: FieldState) {
  const said = state.error ? { error: state.error } : { description: state.description };
  const field = (label: string, control: ReactNode) => (
    <Field {...said} disabled={state.disabled} label={label} required={state.required}>
      {control}
    </Field>
  );
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-5)", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 16rem), 1fr))" }}>
      {field("Name", <Input defaultValue="Northern harbour" readOnly={readOnly} />)}
      {field("Search", <SearchInput defaultValue="Harbour" readOnly={readOnly} />)}
      {field("Password", <PasswordInput defaultValue="correct horse" readOnly={readOnly} />)}
      {field("Seats", <NumberField defaultValue={12} min={1} readOnly={readOnly} />)}
      {field(
        "Address",
        <InputGroup>
          <InputGroupAddon>https://</InputGroupAddon>
          <InputGroupInput defaultValue="harbour.example" readOnly={readOnly} />
        </InputGroup>,
      )}
      {field("Code", <InputOTP defaultValue="4720" length={4} readOnly={readOnly} />)}
      {field("Notes", <Textarea defaultValue="Open from March to October." readOnly={readOnly} rows={2} />)}
      {field("Place", <PlaceSelect readOnly={readOnly} />)}
      {readOnly
        ? null
        : field(
            "Country",
            <NativeSelect defaultValue="Portugal">
              <option>Portugal</option>
              <option>Norway</option>
            </NativeSelect>,
          )}
      {field(
        "Nearest place",
        <Combobox defaultValue="Harbour" items={PLACES} readOnly={readOnly}>
          <ComboboxInput showClear />
          <Options none="No place matches." />
        </Combobox>,
      )}
      {readOnly ? null : (
        <>
          {field("Opens", <DatePicker defaultValue={new Date(2026, 2, 9)} />)}
          {field("Tags", <TagsCombobox chosen={["fees", "invoices"]} />)}
          {field("Volume", <Slider defaultValue={40} showValue />)}
          {field(
            "Range",
            <ToggleGroup defaultValue={["7d"]}>
              <ToggleGroupItem value="24h">24 h</ToggleGroupItem>
              <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
            </ToggleGroup>,
          )}
          {field("Theme", <ThemeSwitcher onValueChange={nothing} value="system" />)}
          {field(
            "Plan",
            <RadioGroup defaultValue="month">
              <Radio label="By the month" value="month" />
              <Radio label="By the year" value="year" />
            </RadioGroup>,
          )}
          {field("Weekly summary", <Checkbox defaultChecked />)}
          {field("Print a receipt", <NativeCheckbox defaultChecked />)}
          {field("Alerts", <Switch defaultChecked />)}
          {field("Title", <EditableText onCommit={nothing} showTrigger value="Northern harbour" />)}
          {field("Contract", <FileInput label="Choose a file" />)}
          {field("Pictures", <Dropzone label="Drop pictures here" />)}
        </>
      )}
    </div>
  );
}

const fieldsPage = (title: string, description: string, state: FieldState): Story => ({
  render: () => (
    <Page wide title={title} description={description}>
      <section>
        <Fields {...state} />
      </section>
    </Page>
  ),
});

export const Named = fieldsPage("Controls in a field", "The field names each control and describes it. No id is written by hand.", { description: "Shown to everyone in the workspace." });
export const Required = fieldsPage("Required", "The asterisk is on the label, and the control says it too.", { required: true });
export const Off = fieldsPage("Off", "One look for a control that cannot be used. The words around it stay readable.", {
  description: "Only an owner can change this.",
  disabled: true,
});
export const Wrong = fieldsPage("Wrong", "A red edge and the words that say what to do.", { error: "Choose something else and try again." });
export const ReadOnly = fieldsPage("Read only", "To be read and copied, not written.", { readOnly: true });

// ------------------------------------------------------------------ a list with something under it

const BERTHS = Array.from({ length: 40 }, (_, index) => `Berth ${String(index + 1).padStart(2, "0")}`);

function Berths() {
  const [berths, setBerths] = useState<string[]>(["Berth 02"]);
  return (
    <Select defaultOpen multiple onValueChange={setBerths} value={berths}>
      <SelectTrigger aria-label="Berths">
        <SelectValue placeholder="Any berth" />
      </SelectTrigger>
      <SelectContent
        aria-label="Berths"
        footer={
          <Button onClick={() => setBerths([])} size="sm" variant="ghost">
            <X aria-hidden />
            Clear berths
          </Button>
        }
      >
        <SelectScrollUpButton />
        {BERTHS.map((berth) => (
          <SelectItem disabled={berth === "Berth 05"} key={berth} value={berth}>
            {berth}
          </SelectItem>
        ))}
        <SelectScrollDownButton />
      </SelectContent>
    </Select>
  );
}

/** A list longer than its window, open: its keys stay over the rows and the footer stays under them. */
export const Several: Story = {
  render: () => (
    <Page title="Several of a long list" description="Each row carries its box, and what is not an option stays in view under the rows.">
      <section style={{ inlineSize: "14rem" }}>
        <Berths />
      </section>
    </Page>
  ),
};

// ------------------------------------------------------------------ marks with their words

const column = { display: "grid", alignContent: "start", justifyItems: "start", gap: "var(--fui-space-2)" } as const;
const LONG = "Send a copy of every receipt to the people who approve them, on the last working day of the month";

export const Words: Story = {
  render: () => (
    <Page title="Marks with their words" description="A mark and its words are one piece with one target. The mark stands on the first line.">
      <Block title="Check boxes, radios and switches" description="A name, a line under it, a name that wraps, off and wrong.">
        <div className="catalogue-grid">
          <div style={column}>
            <Checkbox defaultChecked label="Weekly summary" />
            <Checkbox description="Anyone in the workspace can open it." label="Share the report" />
            <Checkbox indeterminate label="Every place" />
            <Checkbox label={LONG} />
            <Checkbox defaultChecked description="Your plan keeps them for 30 days." disabled label="Keep the originals" />
            <Checkbox aria-invalid label="I have read the terms" />
          </div>
          <RadioGroup aria-label="Plan" defaultValue="month" style={column}>
            <Radio label="By the month" value="month" />
            <Radio description="Two months are free." label="By the year" value="year" />
            <Radio label={LONG} value="long" />
            <Radio description="Ask an owner of the workspace." disabled label="By invoice" value="invoice" />
          </RadioGroup>
          <div style={column}>
            <Switch defaultChecked label="Alerts" />
            <Switch description="Between 22:00 and 07:00." label="Quiet hours" />
            <Switch label={LONG} />
            <Switch defaultChecked description="Set by an owner of the workspace." disabled label="Two-step sign-in" />
          </div>
        </div>
      </Block>
      <Block title="A row of settings" description="labelPosition start puts the words first and the switch at the end of the row.">
        <Frame width={480}>
          <div style={{ display: "grid", gap: "var(--fui-space-3)" }}>
            <Switch defaultChecked label="Alerts" labelPosition="start" />
            <Switch description="Nothing makes a sound between 22:00 and 07:00." label="Quiet hours" labelPosition="start" />
            <Switch defaultChecked description="Set by an owner of the workspace." disabled label="Two-step sign-in" labelPosition="start" />
          </div>
        </Frame>
      </Block>
      <Block title="The browser's own" description="They post with the form, and the whole row is the target.">
        <Frame width={480}>
          <div style={{ display: "grid", gap: "var(--fui-space-5)" }}>
            <FieldSet>
              <FieldLegend divider={false}>Receipts</FieldLegend>
              <div style={{ display: "grid", gap: "var(--fui-space-2)" }}>
                <NativeCheckbox defaultChecked description="To the address of the account." label="Send a copy" />
                <NativeCheckbox label={LONG} />
                <NativeCheckbox description="Ask an owner of the workspace." disabled label="Print them" />
              </div>
            </FieldSet>
            <NativeRadioGroup legend="Paper">
              <NativeRadio defaultChecked label="A4" name="paper" value="a4" />
              <NativeRadio description="For the offices that still use it." label="Letter" name="paper" value="letter" />
            </NativeRadioGroup>
          </div>
        </Frame>
      </Block>
      <Block title="Right to left">
        <Frame dir="rtl" width={480}>
          <div style={{ display: "grid", justifyItems: "start", gap: "var(--fui-space-3)" }}>
            <Checkbox defaultChecked description="يمكن لأي شخص في مساحة العمل فتحه." label="مشاركة التقرير" />
            <Switch defaultChecked label="التنبيهات" />
            <div style={{ inlineSize: "100%" }}>
              <Switch defaultChecked description="بين العاشرة مساءً والسابعة صباحًا." label="ساعات الهدوء" labelPosition="start" />
            </div>
          </div>
        </Frame>
      </Block>
    </Page>
  ),
};

// ------------------------------------------------------------------ words longer than their control

const NAME = "Benachrichtigungseinstellungen für Vertragsverlängerungen";
/** Two words with no place to break them. */
const ADDRESS = "renewals_and_notices_of_the_northern_quay@contracts.harbour.example";
const FILE = "renewals_and_notices_of_the_northern_quay_countersigned.pdf";

export const Long: Story = {
  render: () => (
    <Page title="Long words" description="In the column of a phone, words that do not fit wrap or are cut. Nothing leaves the column.">
      <section>
        <div style={{ display: "grid", gap: "var(--fui-space-5)", gridTemplateColumns: "minmax(0, 1fr)", maxInlineSize: "20rem" }}>
          <Piece name="Field">
            <Field error={`Nobody answers at ${ADDRESS}`} label={NAME} required>
              <Input defaultValue={ADDRESS} />
            </Field>
          </Piece>
          <Piece name="NativeSelect">
            <NativeSelect aria-label="Notice">
              <option>{NAME}</option>
            </NativeSelect>
          </Piece>
          <Piece name="FilterChip">
            <FilterChip label={NAME} onRemove={nothing} value={ADDRESS} />
          </Piece>
          <Piece name="ToggleGroup">
            <ToggleGroup aria-label="Notice" defaultValue={["all"]}>
              <ToggleGroupItem value="all">Benachrichtigungen</ToggleGroupItem>
              <ToggleGroupItem value="some">Vertragsverlängerungen</ToggleGroupItem>
              <ToggleGroupItem value="address">{ADDRESS}</ToggleGroupItem>
            </ToggleGroup>
          </Piece>
          <Piece name="Slider">
            <Slider defaultValue={40} label={NAME} unit="Verträge" />
          </Piece>
          <Piece name="Button">
            <Button>{NAME}</Button>
          </Piece>
          <Piece name="ButtonGroup">
            <ButtonGroup aria-label="Notice">
              <Input aria-label="Notice" defaultValue={ADDRESS} />
              <Button variant="outline">Benachrichtigen</Button>
            </ButtonGroup>
          </Piece>
          <Piece name="FileInput">
            <FileInput description={ADDRESS} fileName={FILE} label={`${NAME} auswählen`} onClear={nothing} />
          </Piece>
          <Piece name="Dropzone">
            <Dropzone description={NAME} error={`Nobody answers at ${ADDRESS}`} label={ADDRESS} />
          </Piece>
          <Piece name="FieldSet">
            <FieldSet>
              <FieldLegend>{ADDRESS}</FieldLegend>
              <Checkbox description={NAME} label={ADDRESS} />
            </FieldSet>
          </Piece>
        </div>
      </section>
    </Page>
  ),
};
