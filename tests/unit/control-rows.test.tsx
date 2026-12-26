// The three sizes and the field, on the first render: what each control writes, before any script runs. The geometry, the names a
// browser gives and the keyboard are in tests/visual/control-rows.spec.ts; what needs a DOM is in apps/site/tests/controls.test.tsx.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Button,
  ButtonGroup,
  Checkbox,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxInput,
  Dropzone,
  EditableText,
  Field,
  FieldLabel,
  FileInput,
  IconButton,
  Input,
  InputGroup,
  InputGroupInput,
  InputOTP,
  LabelsProvider,
  MultiSelect,
  NativeCheckbox,
  NativeRadio,
  NativeSelect,
  NumberField,
  PasswordInput,
  Radio,
  RadioGroup,
  SearchInput,
  Select,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  Textarea,
  ThemeSwitcher,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Toolbar,
  ToolbarButton,
  useField,
  type FabrialsLabels,
  type SizeWord,
} from "@fabrials/ui";
import { canonicalSize } from "../../packages/ui/src/canonical-size";
import { declared, family, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const html = (node: ReactNode) => renderToStaticMarkup(node);
const nothing = () => undefined;

// --------------------------------------------------------------- sizes

const SIZED: Record<string, (size?: SizeWord) => ReactNode> = {
  Button: (size) => <Button size={size}>Go</Button>,
  ButtonGroup: (size) => <ButtonGroup size={size} />,
  ComboboxChips: (size) => <Combobox items={[]} multiple><ComboboxChips size={size}><ComboboxChipsInput /></ComboboxChips></Combobox>,
  ComboboxInput: (size) => <Combobox items={[]}><ComboboxInput size={size} /></Combobox>,
  FileInput: (size) => <FileInput label="Choose" size={size} />,
  Input: (size) => <Input size={size} />,
  InputGroup: (size) => <InputGroup size={size}><InputGroupInput /></InputGroup>,
  InputOTP: (size) => <InputOTP size={size} />,
  MultiSelect: (size) => <MultiSelect id="m" label="Places" onValueChange={nothing} options={[]} size={size} value={[]} />,
  NativeSelect: (size) => <NativeSelect size={size} />,
  NumberField: (size) => <NumberField size={size} />,
  PasswordInput: (size) => <PasswordInput size={size} />,
  SearchInput: (size) => <SearchInput size={size} />,
  SelectTrigger: (size) => <Select><SelectTrigger size={size} /></Select>,
  Textarea: (size) => <Textarea size={size} />,
  ThemeSwitcher: (size) => <ThemeSwitcher onValueChange={nothing} size={size} value="system" />,
  ToggleGroup: (size) => <ToggleGroup size={size} />,
};
const sizes = (markup: string) => [...markup.matchAll(/data-size="([\w-]+)"/g)].map((match) => match[1]);

test("every control takes sm, default and lg, and md is another name for the middle one", () => {
  for (const [name, draw] of Object.entries(SIZED)) {
    for (const size of ["sm", "default", "lg"] as const) assert.equal(sizes(html(draw(size)))[0], size, `${name} size="${size}"`);
    assert.equal(html(draw("md")), html(draw("default")), `${name} size="md"`);
  }
  // Without one a button and a group of keys are the middle size, and a field is the size of what is around it.
  for (const name of ["Button", "FileInput", "ToggleGroup"]) assert.equal(html(SIZED[name]!()), html(SIZED[name]!("default")), name);
  assert.deepEqual(sizes(html(<Input />)), []);
  // An icon button is the square of the same word.
  assert.deepEqual((["sm", undefined, "lg", "touch"] as const).map((size) => sizes(html(<IconButton label="Go" size={size} />))[0]), ["icon-sm", "icon", "icon-lg", "icon-lg"]);
  assert.deepEqual((["sm", "default", "lg"] as const).map((size) => sizes(html(<Toolbar aria-label="Text"><ToolbarButton label="Bold" size={size} /></Toolbar>))[0]), ["icon-sm", "icon", "icon-lg"]);
  // In a group a Toggle is one of its keys: the size and the look are the group's.
  assert.match(html(<ToggleGroup size="sm"><Toggle size="lg" value="a" variant="outline">A</Toggle></ToggleGroup>), /<button [^>]*class="fui-toggle"/);
  assert.equal(canonicalSize("md", "default"), "default");
  assert.equal(canonicalSize(undefined, "default"), undefined);
});

test("a number is the browser's own size attribute, on the two elements that have one", () => {
  assert.match(html(<Input size={4} />), /^<input class="fui-input" size="4"\/>$/);
  assert.match(html(<NativeSelect size={3} />), /<select [^>]*size="3"/);
  assert.deepEqual(sizes(html(<><Input size={4} /><NativeSelect size={3} /></>)), []);
});

test("one place says how tall a size is, and no control repeats a number", () => {
  // The two lists of the three words, in the family every other reads.
  const steps = styleRules(family("ui", "button")).filter(({ declarations }) => declarations.some(([property]) => property === "--fui-size"));
  assert.deepEqual(
    steps.map(({ declarations }) => declarations.find(([property]) => property === "--fui-size")![1]),
    ["var(--fui-control-height)", "var(--fui-control-height-sm)", "var(--fui-control-height-lg)", "var(--fui-control-height-xs)", "var(--fui-size-key)"],
  );
  for (const name of ["input", "input-group", "input-otp", "number-field", "password-input", "search-input", "toggle-group", "button-group"])
    for (const size of ["sm", "lg"]) assert.equal(declared(styles, `.fui-${name}[data-size="${size}"]`)["--fui-size"], `var(--fui-control-height-${size})`, `${name} ${size}`);
  // What is as tall as a control says so with the variable, never with a token of its own or a length.
  for (const piece of [".fui-button", ".fui-input", ".fui-input-group", ".fui-number-field-group", ".fui-toggle-default"])
    assert.match(declared(styles, piece)["min-height"], /^var\(--fui-size(?:, var\(--fui-control-height\))?\)$/, piece);
  for (const name of ["field", "choice", "select", "slider"])
    for (const { selectors, declarations } of styleRules(family("ui", name)))
      for (const [property, value] of declarations)
        if (/^(?:min-|max-)?(?:height|block-size)$/.test(property)) assert.doesNotMatch(value, /--fui-control-height-(?:sm|lg)/, `${selectors} { ${property} }`);
});

test("a button is never narrower than it is tall, but for a link, and neither a value nor a chosen row is bold", () => {
  assert.equal(declared(styles, ".fui-button")["min-inline-size"], "var(--fui-size)");
  assert.equal(declared(styles, '.fui-button:is([data-variant="link"], .fui-button-link)')["min-inline-size"], "0");
  // A field takes the type of what is around it, and a label around one is medium.
  assert.equal(declared(styles, ".fui-input")["font-weight"], "var(--fui-weight-regular)");
  // The tick or the box of a row says that it is chosen, and its name keeps its width.
  const rows = styleRules(family("ui", "menu")).filter(({ selectors }) => selectors.some((selector) => selector.startsWith(".fui-menu-item[data-")));
  assert.deepEqual(rows.filter(({ declarations }) => declarations.some(([property]) => property.startsWith("font"))), []);
});

// --------------------------------------------------------------- the field and its control

/** The attributes of the element that answers to the field, whichever it is, without the ones the test is not about. */
const FIELD = { label: "Plan", description: "Billed in March.", error: "Choose one.", id: "plan", required: true, disabled: true } as const;
const IN_A_FIELD: Record<string, [control: ReactNode, answers: RegExp, never?: string]> = {
  Input: [<Input />, /<input [^>]*>/],
  Textarea: [<Textarea />, /<textarea [^>]*>/],
  SearchInput: [<SearchInput />, /<input [^>]*>/],
  PasswordInput: [<PasswordInput />, /<input [^>]*>/],
  NumberField: [<NumberField />, /<input [^>]*id="plan"[^>]*>/],
  InputGroup: [<InputGroup><InputGroupInput /></InputGroup>, /<input [^>]*>/],
  NativeSelect: [<NativeSelect />, /<select [^>]*>/],
  SelectTrigger: [<Select><SelectTrigger><SelectValue /></SelectTrigger></Select>, /<button [^>]*>/],
  ComboboxInput: [<Combobox items={[]}><ComboboxInput /></Combobox>, /<input [^>]*id="plan"[^>]*>/],
  ComboboxChipsInput: [<Combobox items={[]} multiple><ComboboxChips><ComboboxChipsInput /></ComboboxChips></Combobox>, /<input [^>]*id="plan"[^>]*>/],
  Checkbox: [<Checkbox />, /<span [^>]*role="checkbox"[^>]*>/, "id"],
  Switch: [<Switch />, /<span [^>]*role="switch"[^>]*>/, "id"],
  NativeCheckbox: [<NativeCheckbox />, /<input [^>]*>/],
  FileInput: [<FileInput label="Choose a file" />, /<input [^>]*>/],
};

test("a field gives an element child its id, its descriptions, and that it is wrong, required and off", () => {
  for (const [name, [control, answers, never]] of Object.entries(IN_A_FIELD)) {
    const [tag] = html(<Field {...FIELD}>{control}</Field>).match(answers) ?? assert.fail(name);
    if (never !== "id") assert.match(tag, / id="plan"/, name);
    assert.match(tag, / aria-describedby="plan-description plan-error"/, name);
    assert.match(tag, / aria-invalid="true"/, name);
    assert.match(tag, / required=""| aria-required="true"/, name);
    assert.match(tag, / disabled=""| aria-disabled="true"/, name);
  }
  // A mark of Base UI's keeps the id on the input it posts with, and is named by the label's.
  assert.match(html(<Field {...FIELD}><Checkbox /></Field>), /role="checkbox"[^>]*aria-labelledby="plan-label"/);
  assert.match(html(<Field {...FIELD}><Checkbox /></Field>), /<input [^>]*id="plan" [^>]*type="checkbox"/);
});

test("what is not one element takes what it has a use for", () => {
  const inside = (control: ReactNode) => html(<Field {...FIELD}>{control}</Field>);
  // The words beside a value are off with it, so nothing measures them as text to be read.
  assert.match(inside(<InputGroup><InputGroupInput /></InputGroup>), /<div aria-disabled="true" data-slot="input-group"/);
  assert.match(inside(<NumberField unit="seats" />), /<div [^>]*aria-disabled="true"[^>]*class="fui-number-field-group"/);
  // A slider always has a value and never a wrong one.
  const slider = inside(<Slider />).match(/<input [^>]*type="range"[^>]*>/)![0];
  assert.match(slider, /aria-labelledby="plan-label"/);
  assert.match(slider, /aria-describedby="plan-description plan-error"/);
  assert.match(slider, / disabled=""/);
  assert.doesNotMatch(slider, /required|invalid/);
  // The radios have names of their own; the group has the field's, and says what the field says.
  const radios = inside(<RadioGroup><Radio label="Monthly" value="month" /></RadioGroup>);
  assert.match(radios, /<div [^>]*id="plan" role="radiogroup" [^>]*aria-required="true"[^>]*aria-labelledby="plan-label"/);
  assert.equal(radios.match(/plan-description/g)?.length, 2);
  // A group of keys has no required state and no aria-invalid: its edge says it.
  const keys = inside(<ToggleGroup><ToggleGroupItem value="a">A</ToggleGroupItem></ToggleGroup>).match(/<div [^>]*role="group"[^>]*>/)![0];
  assert.match(keys, /data-invalid="" id="plan" aria-describedby="plan-description plan-error" aria-labelledby="plan-label"/);
  assert.doesNotMatch(keys, /aria-invalid|required/);
  // The theme names itself only where no label does.
  assert.match(inside(<ThemeSwitcher onValueChange={nothing} value="system" />).match(/<div [^>]*role="group"[^>]*>/)![0], /^(?!.*aria-label=).* aria-labelledby="plan-label"/);
  // The code is a group whose slots are wrong, and its first one has the name.
  const code = inside(<InputOTP length={2} />);
  assert.match(code, /role="group" aria-describedby="plan-description plan-error" aria-labelledby="plan-label"/);
  assert.equal(code.match(/aria-invalid="true"/g)?.length, 2);
  // The picker of a zone is emptied after each choice, so `required` would hold the form back with its files in it.
  assert.doesNotMatch(inside(<Dropzone />).match(/<input [^>]*>/)![0], /required/);
  assert.match(inside(<Dropzone />).match(/<input [^>]*>/)![0], /id="plan"[^>]* disabled=""[^>]*aria-describedby="plan-description plan-error"/);
  // A title that is only read has nothing to give; the field it opens has it all, and one that is off opens nothing.
  assert.match(html(<Field {...FIELD} disabled={false}><EditableText defaultEditing onCommit={nothing} value="Harbour" /></Field>), /<input class="fui-input fui-editable-text-field" dir="auto" id="plan"/);
  assert.match(inside(<EditableText onCommit={nothing} showTrigger startOn="click" value="Harbour" />), /<button [^>]*disabled=""[^>]*aria-label="Rename"/);
});

test("what a control says itself wins over the field, and one with a name of its own leaves the label to the other", () => {
  const own = html(<Field {...FIELD}><Input aria-describedby="note" aria-invalid={false} disabled={false} id="own" required={false} /></Field>);
  assert.match(own, /<input class="fui-input" aria-describedby="note" aria-invalid="false" id="own"\/>/);
  const two = html(
    <Field description="In the currency of the account." id="amount" label="Amount">
      <NativeSelect aria-label="Currency" />
      <Input />
    </Field>,
  );
  assert.match(two, /<select [^>]*aria-label="Currency"/);
  assert.doesNotMatch(two.match(/<select [^>]*>/)![0], / id=/);
  assert.match(two, /<input class="fui-input" id="amount" aria-describedby="amount-description"\/>/);
  assert.equal(two.match(/ id="amount"/g)?.length, 1);
  // The description is about all of them.
  assert.match(two.match(/<select [^>]*>/)![0], /aria-describedby="amount-description"/);
  // The same for what a <label for> does not name: nothing in the field answers to the field's label then.
  const label = "Another";
  for (const control of [<Checkbox aria-label={label} />, <Checkbox label={label} />, <Switch aria-label={label} />, <NativeCheckbox aria-label={label} />, <Slider aria-label={label} />, <Slider label={label} />, <RadioGroup aria-label={label} />, <ToggleGroup aria-label={label} />, <ThemeSwitcher label={label} onValueChange={nothing} value="system" />, <InputOTP aria-label={label} />])
    assert.doesNotMatch(html(<Field id="plan" label="Plan">{control}</Field>).split("</label>").slice(1).join(""), / id="plan"|"plan-label"/);
});

test("a function child gets it all in its argument, a control of your own reads it with useField, and outside a field nothing is said", () => {
  const given = html(<Field {...FIELD}>{(props) => <input {...props} data-own="" />}</Field>);
  assert.match(given, /<input id="plan" aria-describedby="plan-description plan-error" aria-invalid="true" required="" disabled="" data-own=""\/>/);
  // It puts the ids where it means them, so nothing else in it takes them.
  const pair = html(<Field id="range" label="Range">{(props) => <><Input {...props} /><Input aria-label="To" /><Input /></>}</Field>);
  assert.equal(pair.match(/ id="range"/g)?.length, 1);

  function Stars() {
    const { labelledBy, describedBy, invalid } = useField();
    return <div aria-describedby={describedBy} aria-invalid={invalid || undefined} aria-labelledby={labelledBy} role="slider" />;
  }
  assert.match(html(<Field {...FIELD}><Stars /></Field>), /<div aria-describedby="plan-description plan-error" aria-invalid="true" aria-labelledby="plan-label" role="slider">/);
  assert.throws(() => html(<Stars />), /useField must be called inside a Field/);
  assert.equal(html(<Input />), '<input class="fui-input"/>');
});

test("the mark of a required field is on its label, written out or not, and `required` there says nothing to the control", () => {
  const mark = '<span aria-hidden="true" class="fui-field-required">*</span><span class="fui-sr-only">required</span></label>';
  assert.ok(html(<Field label="Plan" required><Input /></Field>).includes(`Plan${mark}`));
  assert.ok(html(<Field required><FieldLabel>Plan</FieldLabel><Input /></Field>).includes(`Plan${mark}`));
  const drawn = html(<Field><FieldLabel required>Plan</FieldLabel><Input /></Field>);
  assert.ok(drawn.includes(`Plan${mark}`));
  assert.doesNotMatch(drawn.match(/<input [^>]*>/)![0], /required/);
});

// --------------------------------------------------------------- marks with their words

test("a mark with a label is one label around both, and without one it is the mark alone", () => {
  for (const [name, mark, alone] of [
    ["Checkbox", <Checkbox description="Anyone can open it." label="Share" />, <Checkbox />],
    ["Switch", <Switch description="Anyone can open it." label="Share" />, <Switch />],
    ["NativeCheckbox", <NativeCheckbox description="Anyone can open it." label="Share" />, <NativeCheckbox />],
    ["Radio", <RadioGroup><Radio description="Anyone can open it." label="Share" value="a" /></RadioGroup>, <RadioGroup><Radio value="a" /></RadioGroup>],
    ["NativeRadio", <NativeRadio description="Anyone can open it." label="Share" name="who" value="a" />, null],
  ] as const) {
    const markup = html(mark);
    const [, label, described] = markup.match(/aria-labelledby="([^"]+-label)"[^>]*aria-describedby="([^"]+)"/) ?? markup.match(/aria-describedby="([^"]+)"[^>]*aria-labelledby="([^"]+-label)"/)?.map((_, index, all) => all[[0, 2, 1][index]!]!) ?? assert.fail(name);
    assert.equal(markup.match(/<label /g)?.length, 1, name);
    assert.ok(markup.includes(`<span id="${label}">Share</span>`), name);
    assert.ok(markup.includes(`<span class="fui-description" id="${described}">Anyone can open it.</span>`), name);
    if (alone) assert.doesNotMatch(html(alone), /<label|fui-choice/, name);
  }
  // The words before the switch, as a list of settings has them.
  assert.match(html(<Switch label="Alerts" labelPosition="start" />), /<label class="fui-choice" data-words="start"><span class="fui-choice-words">.*Alerts.*<span [^>]*role="switch"/);
});

// --------------------------------------------------------------- the words a control says by itself

const chips = <Combobox defaultValue={["Harbour"]} items={["Harbour"]} multiple><ComboboxChips><ComboboxChip>Harbour</ComboboxChip><ComboboxChipsInput /></ComboboxChips></Combobox>;

/** Each scope: what draws it, its words in English, and the same words of a product. */
const WORDS: { [Scope in keyof FabrialsLabels]?: [draw: ReactNode, english: string[], given: FabrialsLabels[Scope], said: string[]] } = {
  combobox: [<><Combobox defaultValue="Harbour" items={["Harbour"]}><ComboboxInput showClear /></Combobox>{chips}</>, ["Show options", "Clear", "Remove"], { trigger: "Ver la lista", clear: "Vaciar", remove: "Quitar" }, ["Ver la lista", "Vaciar", "Quitar"]],
  dropzone: [<Dropzone />, ["Drop files here", "Choose files"], { label: "Suelta aquí los archivos", button: "Elegir archivos" }, ["Suelta aquí los archivos", "Elegir archivos"]],
  editableText: [<EditableText onCommit={nothing} pending showTrigger value="Harbour" />, ["Rename", "Saving"], { trigger: "Cambiar el nombre", pending: "Guardando" }, ["Cambiar el nombre", "Guardando"]],
  fileInput: [<FileInput fileName="plan.pdf" label="Plan" onClear={nothing} />, ["Remove file"], { clear: "Quitar el archivo" }, ["Quitar el archivo"]],
  inputOtp: [<InputOTP length={2} />, ["Character 2 of 2"], { slot: (position, length) => `Cifra ${position} de ${length}` }, ["Cifra 2 de 2"]],
  numberField: [<NumberField />, ["Decrease", "Increase"], { decrement: "Uno menos", increment: "Uno más" }, ["Uno menos", "Uno más"]],
  passwordInput: [<PasswordInput />, ["Show password"], { show: "Ver la contraseña" }, ["Ver la contraseña"]],
  searchInput: [<SearchInput defaultValue="Harbour" />, ["Clear search"], { clear: "Vaciar la búsqueda" }, ["Vaciar la búsqueda"]],
  themeSwitcher: [<ThemeSwitcher onValueChange={nothing} value="system" />, ["Theme"], { label: "Tema" }, ["Tema"]],
};

test("the words a control says by itself come from a LabelsProvider, and its own prop still wins", () => {
  const says = (markup: string, word: string) => markup.includes(`"${word}"`) || markup.includes(`>${word}<`);
  for (const [scope, [draw, english, given, said]] of Object.entries(WORDS)) {
    const translated = html(<LabelsProvider labels={{ [scope]: given }}>{draw}</LabelsProvider>);
    for (const word of english) assert.ok(says(html(draw), word) && !says(translated, word), `${scope}: ${word}`);
    for (const word of said) assert.ok(says(translated, word), `${scope}: ${word}`);
  }
  const own = html(<LabelsProvider labels={{ numberField: { decrement: "Uno menos", increment: "Uno más" } }}><NumberField decrementLabel="Una plaza menos" /></LabelsProvider>);
  assert.ok(says(own, "Una plaza menos") && says(own, "Uno más") && !says(own, "Uno menos"));
});

test("a number is written in the language of the page, and the field's own wins", () => {
  const written = (node: ReactNode) => html(<LabelsProvider locale="de">{node}</LabelsProvider>).match(/<input [^>]*class="fui-number-field-input" value="([^"]*)"/)?.[1];
  assert.equal(written(<NumberField defaultValue={1240.5} />), "1.240,5");
  assert.equal(written(<NumberField defaultValue={1240.5} locale="en" />), "1,240.5");
  const several = <MultiSelect id="places" label="Places" onValueChange={nothing} options={[]} value={["Harbour", "Market", "Station"]} />;
  assert.match(html(<LabelsProvider locale="ar-EG">{several}</LabelsProvider>), />\+٢<.*> and ٢ more</);
});
