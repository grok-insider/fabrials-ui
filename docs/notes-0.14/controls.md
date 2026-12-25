# Notes for 0.14: controls and forms

## Migration

### The look

Seen on upgrading, without touching code.

- **One height for each word.** `sm` is 32 px, `default` 40, `lg` 44, on every control, so a field, a select, a button and a group of keys of one size line up, and so does their text. In compact density they are 28, 32 and 44, and 44 below 768 px and on touch.
- **`IconButton` is 40 px.** It was 44, 4 px taller than the button beside it. `size="lg"` is the 44 px square.
- **A `Toolbar` is 4 px shorter.** Its keys are 40 px, and 44 where the pointer is coarse.
- **Off is one look.** A control that cannot be used keeps its place on the neutral fill, without the edge of a field, and its ink steps back to 45 %. Nothing is half transparent any more, and the words around it keep their contrast. An icon of yours that is muted inside a control reads `var(--fui-quiet, var(--muted-foreground))`, and goes off with the rest.
- **Wrong stays red** under the pointer and with the focus, on every control, check boxes, radios and switches included. In forced colours, where there is no red, its edge is dashed.
- **What is `readOnly` has the neutral fill and its own ink**, a `Select` and a `Combobox` included, and none of the keys that would change it: no − and +, no X.
- **Pressed is one look.** A `Button` or an `IconButton` with `aria-pressed` keeps its fill and its words while it is held and while it is off. In forced colours it has the bar of a pressed `Toggle`. A `PasswordInput` that shows its text keeps the eye it had, and the pressed key says it; the eye with a line through it is gone.
- **Words longer than their control stay in its column.** The label and the error of a `Field`, the words of a mark, a legend, the keys of a `ToggleGroup` and the words of a `Dropzone` wrap, and the label of a `Slider` takes half of the row at most. The text of a field, a `FilterChip` and the name of a file end in an ellipsis. A label of two lines stands off the edges of its button.
- **At 200 % text** the tick of a mark, the chevron of a select, the icon of a date picker and the keys of a list grow with the words.
- **What a field holds is in the regular weight**, also inside a `<label>`, which used to make it medium.
- **A chosen row of a menu, a `Select` or a `Combobox` is not heavier.** Its tick, dot or box says it.
- **The list of a `Select` opens at the start of its trigger**, and is never narrower. It was centred under it. The chevron is centred on the line of the text and stays still: the list that opens is the answer.
- **One chip.** A `FilterChip` and a chip of `Combobox` are the same 24 px, in the sans, and only the key at the end answers. Cleared with a pointer a chip fades in 100 ms; with a key it is gone at once.
- **Joined outline buttons share one line** instead of drawing two.
- **A button at work keeps its ink**, and the spinner stands where the icon was, in the same room. In forced colours the spinner is drawn; it was an empty place.
- **In a row a field takes the room that the keys leave.** Beside a `Button`, a `Toggle`, a `ToggleGroup` or a `ButtonGroup`, and inside a `ButtonGroup`, it gives way first and the key keeps its words on one line. Each gave way in proportion, so "Add" beside an `Input` broke in two. A key beside a long text still gives way with it: write `flex: none` on that key.
- **What a key does is there at once.** The plate of a `ToggleGroup`, the thumb of a `Switch`, the dot of a `Radio` and the tick of a `Checkbox` move for a pointer only. The plate takes 150 ms (it was 240), the icon of a theme no longer goes past its place, and the tick is drawn without growing. A `MultiSelect` that opens with rows ticked shows them ticked; it used to draw every tick each time.
- **A `Slider`** starts and ends on the edges of its column, and its thumb is a solid cap. Its ticks stand under the middle of the cap, and an upright one has the same track and cap. Under `Loading` it is its bare track, and the bar of a loading field starts where the words of the field do.
- **`EditableText` opens on its own line.** The field has the type of the title and stands around it, so nothing moves. It takes the focus ring of every other field.
- **A mark with its words is 44 px tall on touch**, the whole row, and 24 with a mouse. A `NativeCheckbox` or a `NativeRadio` with a `label` was 44 with both. A `NativeRadioGroup` puts 8 px between its options; where you stack the check boxes yourself, give them a `gap`.
- **A `Field` keeps its height** beside a taller one: its rows no longer stretch, and neither does the control in it.
- **Room.** `touch` has the 20 px of padding of `lg` (it had 14), a small `Toggle` 10 px (8), and the words of an `InputGroup` stand 8 px from the text of the field.

### Sizes

- **`size` takes three words on every control:** `sm`, `default`, `lg`. New on `Input`, `Textarea`, `NativeSelect`, `SelectTrigger` (it took the prop and ignored it), `MultiSelect`, `ComboboxInput`, `ComboboxChips`, `InputGroup`, `InputOTP` and `ButtonGroup`; the same on `SearchInput`, `PasswordInput`, `NumberField`, `Button`, `IconButton`, `ToolbarButton`, `Toggle`, `ToggleGroup` and `ThemeSwitcher`. `md` still means `default`. The type is `ControlSize`.
- `InputGroup size` and `ButtonGroup size` go for everything in them. A `Toggle` inside a `ToggleGroup` takes the size of the group.
- On `Input` and `NativeSelect` a number is still the attribute of the browser (`size={8}` is eight characters, or eight options). `ComboboxInput size` takes the words only.
- `Textarea size` changes its text and its padding. Its height is `rows`, or `autoResize`.
- **`touch` is another name for `lg`**, and `icon-touch` for `icon-lg`. Write `size="lg"`. A host that changes `--fui-control-height-lg` changes both.
- **`CollectionToolbar`, filters and forms**: give one `size` to every control of the row, and delete the heights a product wrote by hand to make them meet.

### `Field`

- **The control inside needs nothing.** It takes its `id`, its description, its error, `required` and `disabled` from the field around it:

  ```tsx
  <Field label="Work email" description="We send the receipt here." error={error} required>
    <Input type="email" autoComplete="email" />
  </Field>
  ```

  That goes for the text fields, `NumberField`, `InputOTP`, `FileInput`, `Dropzone`, `Select`, `MultiSelect`, `NativeSelect`, `Combobox`, `DatePicker`, `DateRangePicker`, `Checkbox`, `Switch`, `RadioGroup`, `Slider`, `ToggleGroup`, `ThemeSwitcher` and `EditableText`. A prop on the control wins. A control with a name of its own (`aria-label`, or a `label`) keeps it, so the label of the field names the other one.
- The function child works as it did: `{(props) => <Input {...props} />}`. It is now for a control that is not of the library.
- **`required` reaches the control.** With an element inside, and in what a function child receives, `required` is now the attribute too, so the browser holds back an empty form and says so in its own words. A form that says them itself takes `noValidate`. `Dropzone`, `Slider` and `ToggleGroup` have no such attribute: there the field only says it.
- **`Field disabled`** turns the control off and leaves its words readable.
- `Field` takes every prop of a `div` (`dir`, `style`, `data-*`). The ids of its parts are `<id>-label`, `<id>-description` and `<id>-error`.
- `useField()` also returns `labelId`, `labelledBy`, `required` and `disabled`, for a control of your own that a `<label for>` cannot name.

### Marks with their words

- **`label` and `description` on `Checkbox`, `Radio`, `RadioGroupItem` and `Switch`:** the mark and its words are one target, and one name. `NativeCheckbox` and `NativeRadio` had `label` and gain `description`. Without a `label` the markup is the one of before.

  ```tsx
  <Checkbox label="Send me the weekly digest" description="Mondays, at nine." />
  <Switch label="Read receipts" labelPosition="start" />
  ```

- `labelPosition="start"` puts the words of a `Switch` first and the switch at the end of the row, as a list of settings does.
- `className` goes to the mark and `labelClassName` to the label around both.
- The words of a `NativeCheckbox` and a `NativeRadio` are one `span` deeper (`.fui-choice-words`).
- New types: `CheckboxProps`, `RadioProps`, `SwitchProps`, `NativeRadioProps`, `NativeSelectProps`.

### `Select`, `MultiSelect` and `Combobox`

- **`SelectContent footer`:** a line under the rows and outside the list, so it is no option. `align` is `start` unless you say otherwise.
- **`Select multiple`** draws a box to tick in each row, and stays open.
- **`MultiSelect` is a `Select multiple` with its name over it.** Its props and its words do not change, and it takes `size`. The key that clears it is a `Button` under the list. With no options it is off, and a value that is no longer an option still shows, as before.
- **`ComboboxChips` has the key that opens the list**, as `ComboboxInput` does. `showTrigger={false}` takes it away and `triggerLabel` names it.
- **The dotted parts of `Combobox` leave in 0.15** (`Combobox.Input`, `Combobox.Popup`, `Combobox.Item` and the rest). Each says in your editor which flat part replaces it: `ComboboxInput`, `ComboboxContent`, `ComboboxItem`.

### Others

- **`EditableText`** is a tab stop only when the text is the one way in (`startOn` without `showTrigger`). Enter and Escape give the focus back to what opened it; leaving the field leaves it where it went.
- **More words through `LabelsProvider`**, for what a control says by itself: `combobox` (`trigger`, `clear`, `remove`), `dropzone` (`label`, `button`, `drop`), `editableText` (`trigger`, `pending`), `fileInput` (`clear`), `inputOtp` (`slot`), `numberField` (`decrement`, `increment`), `passwordInput` (`show`, `capsLock`) and `searchInput` (`clear`). `themeSwitcher` gains `label`, the name of the group. The props that named them still win.
- **`<Button render={<a href="…" />}>` is a link** for a screen reader, `IconButton` too, and needs no `nativeButton={false}`. It was announced as a button.
- **`NumberField` writes in the language of `LabelsProvider`.** Without a provider and without `locale` it is still the reader's own.
- `NativeSelect` and `NativeRadio` are client components now, as `NativeCheckbox` was, because they read the field around them. `NativeSelectOption`, `NativeSelectOptGroup` and `Label` still render on the server.

### Styles

- Gone with `MultiSelect`'s own list: `.fui-multi-select-popup`, `-list`, `-item`, `-box`, `-name`, `-icon`, `-clear` and `-footer`. `.fui-multi-select`, `-label`, `-trigger`, `-summary`, `-first` and `-more` stay, and the trigger is a `.fui-select-trigger`. The list is a `.fui-select-popup`.
- `FieldLabel` and `FieldDescription` lose `.fui-field-label` and `.fui-field-description`, which drew nothing. They are the `.fui-label` and the `.fui-description` of every field.
- `buttonVariants({ size: "touch" })` gives `fui-button-size-lg`, and `data-size` never says `touch`: `[data-size="touch"]` and `.fui-button-size-touch` match nothing.
- `data-size` is on every control that was given a `size`, with the three words.
- `data-indicator` on a `ToggleGroup` no longer says `ready`: the attribute alone means there is a plate, and it slides while the group has `data-direction`.
- The name and the value of a `FilterChip` are cut as one run by `.fui-filter-chip-text`. `.fui-filter-chip-value` is still in the markup and draws nothing.
- New: `.fui-choice-words`, `.fui-select-rows`, `.fui-select-footer`, and `.fui-select-icon` around the chevron of a select.
- **A sheet of the product that draws the fields again** takes the red edge away under the pointer: `.fui-input:not(:disabled):not([data-disabled]):hover { border-color: … }` weighs more than the rule for what is wrong. Delete those rules, or leave out `[aria-invalid="true"]`.

## Design

`DESIGN.md` has all of it since `2645ea46`, but for one sentence. After "What is off keeps its place…" (`:97`): "What is only read has the same fill and keeps its ink, and shows no key that would change it."

## Catalogue

Changed in `ui-catalog.ts`: button, icon-button, button-group, input, textarea, search-input, password-input, number-field, input-otp, input-group, file-input, dropzone, slider, label, field, field-parts, field-set, checkbox, switch, radio-group, native-select, native-radio, select, multi-select, combobox, toggle, toggle-group, theme-switcher, toolbar, action-bar, filter-chip and editable-text. `button` names `buttonVariants` and says what `render` does. No route is new and none disappears.

## Skill

`references/components.md`:

- `:42`: "`IconButton` (a name, a tooltip, 40 px)". `:52`: a password that is shown keeps its eye.
- `:96`, Button: sizes "`default` (40 px), `sm` (32), `lg` (44, on every pointer and in every density), `xs` (28, for a key inside another control), and `icon`, `icon-sm`, `icon-lg`, `icon-xs`". `touch` and `icon-touch` go. "`render={<a href>}` is a link". "Beside a field it keeps its words on one line; beside a long text give it `flex: none`".
- `:98`, Field: "Names, describes and marks the control inside it: `<Field label=\"Email\" error={error} required><Input type=\"email\" /></Field>`. `required` (an asterisk, the word for a screen reader, and the attribute), `optional`, `disabled`. A function child gets the same props for a control of your own, and `useField()` gives `{ id, labelId, labelledBy, describedBy, invalid, required, disabled }`. `FieldContent`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldTitle`, `FieldSeparator` and `FieldCount` draw the same field a piece at a time. Validation stays in the host".
- `:99`: "`Checkbox`, `Switch` (`label`, `description`, `labelClassName`; `labelPosition=\"start\"` on `Switch` for a row of settings) | A choice saved with a form; a setting that applies now. With a `label` the words are part of the target: no `<label>` around it".
- `:100`, Select: add `size` on `SelectTrigger`, `footer` on `SelectContent`, and "`multiple` draws a box in each row".
- `:101`, native controls: add `size` on `NativeSelect` and `description` on `NativeCheckbox` and `NativeRadio`.
- `:103`: "`IconButton` (`label`, `tooltip`, `shortcut`, `textName`, `size`) | An icon-only button: a 40 px square (`sm` 32, `lg` 44), named, with a tooltip; a Base UI trigger can `render` it".
- `:104`, Toolbar: "keys of 40 px, 44 on touch".
- `:109`, Slider: "a track, a Stormlight fill, a solid cap and ticks under it", in place of the sunken track and the raised cap. `:116`, FieldSet: "`disabled` turns off everything in it but its legend". `:125`, ButtonGroup: add `size`.
- `:118`, ToggleGroup: "`size` is the height of the whole group. A choice made with a pointer slides one plate to the pressed item".
- `:120`, MultiSelect: "Several values, for filters: a `Select multiple` with its name over it (`size`), a summary, and a key under the list that clears it".
- `:121`, Combobox: add `size` to `ComboboxInput`, `ComboboxChips` (`size`, `showTrigger`, `triggerLabel`), and "the dotted names leave in 0.15" in place of "the same names on the `Combobox` object still work".
- `:143`, the example: `<Field label="Proxy key name" description="Shown in usage reports." error={error}><Input value={name} onChange={…} /></Field>`, without the function child.
- `:230`, EditableText: "Enter and Escape give the focus back to what opened it".

The other three references already say it.

## Third party

Nothing new. `button-group.tsx` and `input-group.tsx` keep the line that says they come from shadcn/ui.

## Requests

- `docs/requests.md:63`, "one size vocabulary": answered for every control. `Badge`, `Avatar` and the rest of the library keep the scales they have.
- `docs/requests.md:20`, a button of 44 px on a fine pointer: `size="lg"`.
- `DatePicker` and `DateRangePicker` have the three sizes too, and read the `Field` around them (`charts.md`).
- Stories that still write a `<label>` around a mark by hand and could take `label`: `stories/generic-patterns.stories.tsx:196`, `stories/instrument.stories.tsx:366` and `apps/site/components/examples/data.tsx:69, 320`.
- `web` (`app/globals.css:328-366`), `ai-relay` (`frontend/src/app/globals.css:258-319`), `palanaeum` (`src/web/app.css:243-290`) and `radiant` (`src/app/globals.css:239-291`) draw the fields and the groups of keys again, to have the flat look that is the library's now. They delete those rules when they take the release.

## Tokens

None needed and none freed. Two lengths could be tokens if other families want them: the ink of what is off (`color-mix(in oklab, var(--foreground) 45%, var(--background))`, in `button.css`) and the 40 ms by which one edge of a plate follows the other.
