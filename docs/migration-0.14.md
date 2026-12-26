# Migrating to 0.14

0.14 is one finish for the whole library. Plates are flat, each state has one sign, and what moves answers a person, data, or work that is going on. What two pieces did twice is one piece now, and what no product used is gone. It also costs less: the working light uses 1.6 ms of main-thread time per second instead of 55.6, and the command palette loads 16.4 KB less compressed JavaScript.

Most screens change their look and none of their code. This note says first what every product sees, then what no longer exists and what to write in its place, then each family in detail. Read the first three sections, then only the families you use. From 0.12, read [the note of 0.13](migration-0.13.md) first.

## Before you start

1. **Raise both packages in one change.** `@fabrials/ai-ui` asks for exactly the same version of `@fabrials/ui`.

   ```sh
   bun add @fabrials/ui@0.14.0 @fabrials/ai-ui@0.14.0
   bun run vendor ../../radiant --write   # from the library, for a product that carries a copy
   ```

2. **Raise what they share with you.** A product with `lucide-react` or `@base-ui/react` of its own takes them to `^1.95.0` and `^1.10.0`, and its lock file names one version of each: with Bun an older one stays beside the new one, without a message.

   ```sh
   bun update lucide-react @base-ui/react && bun pm ls --all | rg 'lucide-react|@base-ui/react'
   ```

3. **List what you import.** The packages no longer bring `sonner`, `cmdk` or `recharts`. A product that imports one of them itself has it in its own `package.json`.
4. **Let the types find the rest.** `tsc --noEmit` names every export and every prop that is gone; *Gone, and what to write* has the answer to each. What the types do not see is text in a stylesheet, a test or a script:

   ```sh
   rg -n -f fabrials-0.14.txt src   # the patterns are at the end of this note
   ```

5. **Look at the screens.** What changes most is a label that a product sets in capitals, a `destructive` button that only opens a question, a state that was a coloured plate, and a series colour that stood for a state. The products are listed at the end, with files and lines.

## What every product sees

- **Flat.** Gradients, bevels, gloss, inner shadows and resting shadows are gone. A plate separates from the page by its tone, a field is a well with a quiet edge, and only what floats casts a shadow.
- **Light theme.** Plates are light grey (`#f4f4f4`) on the page (`#fbfbfb`) and fields are white, so a field reads as a well. In dark, plates are `#111111` on `#050505` and what floats is `#181818`.
- **The edge of a field** is quieter at rest (about 1.5:1 against its surroundings). It is the 3:1 edge under the pointer, when the reader asks for more contrast (`prefers-contrast: more`) and, always, on check boxes, radios and switches. A host that needs 3:1 on every field at rest sets `--fui-control-border: var(--fui-control-border-strong)`.
- **One height for each word.** `sm` is 32 px, `default` 40, `lg` 44, on every control, so a field, a select, a button and a group of keys of one size line up, and so does their text.
- **Labels are the sans** with tabular figures, at 12 px. Plex Mono is for what a person copies: code, commands, addresses, identifiers and one-time codes. A host that sets `.fui-label` or `.fui-eyebrow` in tracked capitals drops that rule: it was written for the mono voice.
- **One sign for each state.** The current row of a sidebar is a fill, and no longer also a weight, a shadow and a bar. A state is a small square mark beside its words, with no plate behind them. A notice is a neutral plate whose glyph has the colour.
- **`destructive` is a solid red button.** It was a faint red tint with red words. It belongs on the click that destroys something; the button that only opens the question is `outline` or `ghost`.
- **The series have other hues.** `--chart-1` to `-5` are blue, sky, violet, pink and olive, where they were blue, green, amber, red and violet: none of them reads as a state any more.
- **Off is one look.** A control that cannot be used keeps its place on the neutral fill and its ink steps back to 45 %; a row that cannot be chosen steps back as much. The words around it keep their contrast.
- **The working light is warm**, ember to white heat, and is the only thing that glows. It runs on the compositor.
- **What a key does is there at once.** A plate that slides, a tick that is drawn, a panel that grows: a pointer sees them in 150 ms, a key never waits. Reduced motion keeps only the fade of what comes over the page.

## Gone, and what to write

Every name here is found by the types unless it says so. Where a piece needs more than a line, the family has the code.

| Gone | Write |
| --- | --- |
| **Text and motion** | |
| `ScrambleText`, `ScrambleTextProps`, `useScramble`, `scrambleFrame` | The text itself |
| `Readout` | The text, with `font-variant-numeric: tabular-nums` for a figure; `NumberTicker` when its change matters, `RelativeTime` or `LocalTime` for a time |
| `Spinner variant`, `SpinnerVariant` | Nothing: there is one mark |
| `ShimmerText duration`, `spread`, `variant="letters"` | Nothing |
| `Progress segments`, `onSegmentSelect`, `labels`; `ProgressSegment`, `ProgressSegmentState`, `ProgressLabels` | `steps` with `value`, `max` and a `hint` that names the step. A strip of keys is `StepControls` |
| `Progress variant="scan"` | `Progress` without a `value` |
| `Progress marks`, `ProgressMark` | The threshold in `hint`; `Meter` for a level with limits, `Slider marks` for a value a person sets |
| **The shell** | |
| `AppHeader`, `AppHeaderBrand`, `AppHeaderLogo`, `AppHeaderLabel`, `AppHeaderCaret`, `AppHeaderNav`, `AppHeaderLink`, `AppHeaderAction`, `AppHeaderPlaceholder`, `AppHeaderProps` | The `header` of `WorkspaceShell`, or a `<header>` of yours inside `SidebarInset` ([code](#an-applications-bar)) |
| `NavSwitcher`, `NavSwitcherTrigger`, `NavSwitcherContent`, `NavSwitcherItem`, `NavSwitcherSeparator` and the types of their props (`NavSwitcherProps`, `NavSwitcherTriggerProps`, `NavSwitcherContentProps`, `NavSwitcherItemProps`) | A `Popover` with a `nav` of `SidebarMenuButton` links ([code](#a-switcher-of-accounts-or-projects)) |
| `Accordion variant="rows"`; `icon`, `aside`, `headingRef` of `AccordionTrigger` | One `Disclosure` for each tool of the stack |
| `DisclosureSummary chevron` | Nothing: there is one, after the words |
| **Over the page** | |
| `DialogActions` | The button in the `DialogFooter`: `<Button type="submit" form={formId}>` |
| `StatusPopover` | A `Popover` behind a ghost button named with the status ([code](#a-status-that-takes-a-sentence)) |
| `CommandOption`, `CommandOptionList` | `<Command shouldFilter={false}>` with `CommandList` and `CommandItem` |
| `Command vimBindings` | Nothing: a letter with Ctrl is the page's |
| `CommandItem asChild` | `render` |
| `toast.custom`, `toast.getToasts`, `toast.getHistory`, `.unwrap()`; `Toaster theme`, `expand`, `toastOptions` and more | See *Toasts*: no product passes them |
| **Voice** | |
| `RecorderPanelView`, `VoiceInputButtonView`, `RecorderPanelViewProps`, `VoiceInputButtonViewProps`, `VoiceInputStatus` | `RecorderPanel` or `VoiceInputButton` with a `recorder` you made up |
| `showLevel` of `RecorderPanel` and `VoiceInputButton` | Nothing: the bars follow the voice |
| `RecorderPanel onAgain` | Watch `recorder.status` |
| `region` of its `labels` | `title` |
| `isVoiceInputSupported()`, `DEFAULT_MAX_RECORDING_MS`, `pickRecorderMimeType()`, `describeMicError()` | `useRecorder()`: `supported`, `maxDurationMs`, `mimeTypes`, `failure` |
| **Charts, dates and sheets** | |
| `SeriesChart texture`, `pattern="dither"` of `Swatch` and `LegendItem` | Nothing. `dashed` tells one line from another in a chart that is printed in grey |
| `data-range-start`, `-middle` and `-end` on the days of a calendar (no type finds them) | `data-in-range` on the cells |
| **An agent at work** | |
| `SourceTally`, `SourceTallyProps`, `SearchLabels.reviewing` | `steps` and `sourceCount` of `SearchStepsDisclosure`, and `Sources` under the answer |
| `dither`, `scan`, `lines`, `type`, `raster` and `fill` of `AgentMark variant` and `AgentThinking variant` | Nothing, or one of the two there are: `wave`, `orbit` |
| `GenerationFrame effect` | Nothing |
| `GenerationFrame kind="document"`, its `children` and its labels | `<ChatMessage streaming>`, and `<AgentThinking activity="writing" />` until there is something to read |
| `SearchLabels.searches`, `ToolCallLabels.errorTitle` | Nothing |
| **A conversation** | |
| `SCROLL_BUTTON_LABELS`, `CHECKPOINT_LABELS` | Only the words you change, in `labels` of `ConversationScrollButton` and `ConversationCheckpoints` or in the scopes `conversationScrollButton` and `conversationCheckpoints` |
| `loadingLabel` of `MessageAction` and `EditMessageAction` | Nothing: a mark has no words to change. `loading` is still there |
| **Code, answers and steps** | |
| `"variable"` of `SyntaxKind` | Nothing: a plain name is a token with no `type` |
| `backspaceAtCaretWithoutSegmenter` | Nothing: `OnScreenKeyboard` does it in every engine |
| `onContextMenu`, `onMouseDown`, `onPointerDown` of `OnScreenKeyboard` | Nothing: it overwrote them |
| **Media and brand** | |
| `MoonPhase`, `Starfield`, `MoonPhaseProps`, `StarfieldProps` | The product's own art, or a `DitherCanvas` with `paint` for the scene and `after` for the stars. The maths of the moon stay at `@fabrials/ui/moon` |
| `Files`, `Folder`, `File` | A tree of the browser's own `<details>`, or `packages/ui/src/files.tsx` of `v0.13.0` copied with its styles |
| `RepoInfo`, `RepoInfoLabels` | A link with your words, and `formatCount(stars, { compact: true })` for a count |
| `order`, `stars` and `fixed` of `DitherCanvas`; `DitherStars` | The ramp in the order it is read, `after`, and `style={{ position: "fixed" }}` |
| `paintField`, `ditherToRamp`, `sortByLuma` of `@fabrials/ui/dither` | `paintRampField` and `ditherLumaToRamp`, with the ramp in order |
| `onClick` and `onDoubleClick` of `VideoPlayer`, `normalSpeed` of its labels | Nothing |
| **Accounts and usage** | |
| The objects of English words: `providerCardLabels`, `consumptionViewLabels`, `apiKeyFieldsLabels`, `apiKeyFormLabels`, `balanceCardLabels`, `hostedMigrationLabels`, `linkedAccountUsageLabels`, `migrationReviewLabels`, `observationStatusLabels`, `privateHistoryLabels`, `resetInventoryLabels`, `routingExplanationLabels`, `routingPolicyFormLabels`, `synchronizedAccountsLabels`, `synchronizedConsumptionLabels` | Only the words you change, in `labels` or in the scope `accounts` of `LabelsProvider` |
| **Numbers and time** | |
| `formatRecordingClock(ms, locale)` | `formatDuration(ms, { locale, hours: "never" })` |
| `spokenClock(seconds)` | `formatDuration(seconds * 1000, { style: "spoken" })` |
| `formatWorkTime(ms)`, `formatElapsed(ms)` of `@fabrials/ai-ui` | `formatDuration(ms, { style: "short" })`, `formatDuration(ms)` |
| `formatBytes(bytes, locale)` of `@fabrials/ai-ui` | `formatBytes(bytes, { locale })` of `@fabrials/ui` |

These still work and leave in 0.15. The editor strikes them through.

| Deprecated | Write |
| --- | --- |
| `Combobox.Input`, `Combobox.Popup` and the other dotted parts | `ComboboxInput`, `ComboboxContent` and the other flat ones |
| `Alert variant` | `tone`: `destructive` is `danger`, `default` is `neutral` |
| `PageHeader eyebrow` | `breadcrumb` for the way back, `description` for a fact |
| `DropdownMenuItem destructive` | `variant="destructive"` |
| `children` and `returnFocusRef` of `InlineConfirm` | `details` and `finalFocus` |
| `hide`, `show`, `showOnly`, `only` and `showAll` in the scope `chart` and in `labels` of `LegendItem` | Nothing: they are not read |
| `AgentThinking shimmer` | Nothing: the words are still |
| `formatTokens(value)` | `formatCount(value, { compact: true, locale })` |
| `ApiKeyForm` | `ApiKeyFields` in a `<form>` of yours, with `pending` and `error` |
| `RoutingPolicyForm`, `RoutingExplanation` | A `NativeCheckbox` and an `Input` in a `Field`; a sentence of yours for what the rule means |
| `formatBytes(locale, bytes)`, `formatRelativeTime(date, now, locale)`, `formatLocalTime`, `formatAbsoluteTime`, `formatCountdown` | `formatBytes(bytes, { locale })`, `formatRelativeTime(date, { now, locale })`, `formatDate`, `formatDuration` |

## Controls and forms

### Sizes

- **`size` takes three words on every control:** `sm` (32 px), `default` (40), `lg` (44). In compact density they are 28, 32 and 44, and 44 below 768 px and on touch. New on `Input`, `Textarea`, `NativeSelect`, `SelectTrigger` (it took the prop and ignored it), `MultiSelect`, `ComboboxInput`, `ComboboxChips`, `InputGroup`, `InputOTP` and `ButtonGroup`. `md` still means `default`. The type is `ControlSize`, and `data-size` says one of the three.
- **`IconButton` is 40 px.** It was 44, 4 px taller than the button beside it. `size="lg"` is the 44 px square. The keys of a `Toolbar` are 40 px too, and 44 where the pointer is coarse. An icon button stays a square of its size in a grid, a column or a row that stretches what it holds; it took the whole width, and as much height.
- **`touch` is another name for `lg`**, and `icon-touch` for `icon-lg`. Write `size="lg"`. `[data-size="touch"]` and `.fui-button-size-touch` match nothing.
- A large toggle group or theme switcher is 44 px as a whole; it was 50 with its padding.
- `InputGroup size` and `ButtonGroup size` go for everything in them, and a `Toggle` takes the size of its `ToggleGroup`.
- On `Input` and `NativeSelect` a number is still the attribute of the browser (`size={8}` is eight characters). `Textarea size` changes its text and its padding; its height is `rows`, or `autoResize`.
- Give one `size` to every control of a row of filters, and delete the heights a product wrote by hand to make them meet.

### `Field`

- **The control inside needs nothing.** It takes its `id`, its description, its error, `required` and `disabled` from the field around it:

  ```tsx
  <Field label="Work email" description="We send the receipt here." error={error} required>
    <Input type="email" autoComplete="email" />
  </Field>
  ```

  That goes for every control of the library, the choices, the pickers and `EditableText` included. A prop on the control wins, and a control with a name of its own (`aria-label`, or a `label`) keeps it. What opens over the page from inside a field (a popover, a dialog, the list of a combobox) is not in it.
- The function child works as it did, `{(props) => <Input {...props} />}`. It is now for a control that is not of the library; `useField()` is the same as a hook, with `labelId`, `labelledBy`, `required` and `disabled`.
- **`required` reaches the control**, so the browser holds back an empty form and says so in its own words. A form that says them itself takes `noValidate`.
- **`Field disabled`** turns the control off and leaves its words readable. **`<FieldSet disabled>`** turns off everything inside, `Checkbox`, `Switch`, `RadioGroup`, `Slider`, `Select` and `ChoiceGroup` included: a product that also gave each of them `disabled` can stop. What stands in the `FieldLegend` stays on, as in HTML, so the switch that turns the rest on goes there.
- `Field` takes every prop of a `div`. The ids of its parts are `<id>-label`, `<id>-description` and `<id>-error`.
- `FieldLabel` and `FieldDescription` lose `.fui-field-label` and `.fui-field-description`, which drew nothing.
- A `Field` keeps its height beside a taller one: its rows no longer stretch.

### Checks, radios and switches

- **`label` and `description` on `Checkbox`, `Radio`, `RadioGroupItem` and `Switch`:** the mark and its words are one target and one name, 44 px tall on touch. `NativeCheckbox` and `NativeRadio` had `label` and gain `description`. Without a `label` the markup is the one of before.

  ```tsx
  <Checkbox label="Send me the weekly digest" description="Mondays, at nine." />
  <Switch label="Read receipts" labelPosition="start" />
  ```

- `labelPosition="start"` puts the words of a `Switch` first and the switch at the end of the row, as a list of settings does. `className` goes to the mark and `labelClassName` to the label around both.
- The words of a `NativeCheckbox` and a `NativeRadio` are one `span` deeper (`.fui-choice-words`). With a `label` they are 24 px tall with a mouse, as the others, where they were 44: where you stack them yourself, give them a `gap`.

### `Button`

- **A button at work keeps its ink and its width.** The spinner stands where the icon was, or over the words when there are only words; the name stays for a screen reader. Words you change by hand while it works are now under the spinner: give them as `loadingLabel`, which is shown.

  ```tsx
  // before
  <Button loading={busy}>{busy ? "Saving…" : "Save"}</Button>
  // now
  <Button loading={busy} loadingLabel="Saving">Save</Button>
  ```

  To find them: `rg -U 'loading=\{(\w+)\}[^>]*>\s*\{\1 \?' -g '*.tsx' --pcre2`.
- **In a row a key keeps its words on one line.** A field or a text beside it gives way first; each gave way in proportion, so "Open" could read "Ope/n". A row of several keys that may be wider than a phone takes `flex-wrap: wrap`.
- A `Button` that draws a link (`render={<a href="…" />}`) is a link for a screen reader too, with no `type`, no `role` and no need of `nativeButton={false}`.
- **Pressed is one look.** A `Button` or an `IconButton` with `aria-pressed` keeps its fill and its words while it is held and while it is off, and has a bar in forced colours: a rule of yours that drew one can go.
- `--fui-button-image` and `--fui-button-shadow` do nothing any more: delete the lines that set them.
- Joined outline buttons share one line instead of drawing two.

### `Select`, `MultiSelect` and `Combobox`

- A `Select` with nothing chosen writes its words in the muted ink, as an empty `Input` does; they looked like a value. So does an item whose value is an empty string (`<SelectItem value="">All providers</SelectItem>`), which Base UI and a `required` form also take for no value.
- The list of a `Select` opens at the start of its trigger and is never narrower; it was centred under it. `align` says otherwise. `SelectContent footer` is a line under the rows and outside the list, so it is no option.
- **`Select multiple`** draws a box to tick in each row and stays open. **`MultiSelect`** is that select with its name over it: its props and its words do not change. The key that clears it is a `Button` under the list. `.fui-multi-select-popup`, `-list`, `-item`, `-box`, `-name`, `-icon`, `-clear` and `-footer` are gone; its list is a `.fui-select-popup`.
- **Escape never empties a `Combobox`.** With its list closed the key used to take the value away and to stop there, so a dialog around the field stayed open with nothing chosen. Now it goes on to the dialog, and the value stays. The key that empties the field is `showClear`.
- **`ComboboxChips` has the key that opens the list**, as `ComboboxInput` does. `showTrigger={false}` takes it away.
- A `ComboboxTrigger` rendered as a `Button`, with the `ComboboxInput` inside the `ComboboxContent`, is the control that a `Field` names.
- The dotted parts of `Combobox` leave in 0.15. Each says in your editor which flat part replaces it.
- A `FilterChip` and a chip of `Combobox` are the same 24 px, in the sans, and only the key at the end answers.

### Others

- **`EditableText` opens on its own line.** The field has the type of the title and stands around it, so nothing moves. It is a tab stop only when the text is the one way in (`startOn` without `showTrigger`). Enter and Escape give the focus back to what opened it; leaving the field leaves it where it went.
- **`NumberField` writes in the language of `LabelsProvider`.** Without a provider and without `locale` it is still the reader's own.
- A `Slider` starts and ends on the edges of its column.
- `data-indicator` on a `ToggleGroup` no longer says `ready`: the attribute alone means there is a plate, and it slides while the group has `data-direction`.
- What a field holds is in the regular weight, also inside a `<label>`, which used to make it medium.
- **Wrong stays red** under the pointer and with the focus, on every control; in forced colours its edge is dashed. A sheet of yours that draws the fields again (`.fui-input:not(:disabled):hover { border-color: … }`) hides it: delete those rules.
- **What is `readOnly`** has the neutral fill and its own ink, a `Select` and a `Combobox` included, and none of the keys that would change it: no − and +, no X.
- Words longer than their control stay in its column: labels, errors and legends wrap, and the text of a field, a `FilterChip` and the name of a file end in an ellipsis.
- `NativeSelect`, `NativeRadio`, `FieldSet` and `FieldLegend` are client components now, because they read the field around them. A Server Component still writes them.

## Over the page

### Dialogs and sheets

- **One veil.** Every veil and every dialog is on one level, `--fui-z-overlay`, and only the top one has a veil. A dialog over a dialog, over a sheet, or opened from a popover or a menu, and the question of `useConfirm`, need nothing: delete the `z-index` a product adds to put one over the other.
- **`DialogActions` is gone.** Put the button in the `DialogFooter` and point it at the form of the body. A button that needs the state of a child of the body takes it from the component that holds both.

  ```tsx
  <DialogBody>
    <form id={formId} onSubmit={save}>…</form>
  </DialogBody>
  <DialogFooter>
    <Button type="submit" form={formId}>Save</Button>
  </DialogFooter>
  ```

- **The X** is a 32 px key (44 under a finger) on the first line of the title, and its mark ends where the content ends. A product that placed `.fui-dialog-close` by hand drops that rule.
- **The actions of a sheet** are on its bottom edge, whether what is over them is two fields or forty, and a field that takes the focus stops above them. What stands straight in a sheet with actions is an item of a column: a button is as wide as its words, and the margins of two paragraphs add up.
- **The footer** wraps by the window and no longer by its own width: up to 30rem two answers share the row and the main one of three has its own. Its keys are 40 px on a fine pointer. `--fui-dialog-footer-size` and the container name `fui-dialog` are gone. `closeVariant` is `outline` by default; it was `secondary`.
- **Widths and insets.** A question and a dialog over another are 26rem wide. The inset of a dialog is 24 px with a `DialogBody` too (it was 20), and 20 on a phone.
- `AlertDialogAction` does not close the dialog, as before, and says so. `closeOnClick` closes it on the click; `event.preventDefault()` in the handler keeps it open. Its shim keeps shadcn's behaviour, which is the first.
- **Safe areas.** A padded sheet keeps the insets of a notch and of the home indicator. Content that draws its own padding reads `--fui-dialog-pad`, and in a sheet `--fui-sheet-safe-block-start`, `-block-end` and the new `-left` and `-right`.

### `Drawer`, new

`Drawer` is the sheet of a phone: it comes from the bottom edge, goes with the finger that pulls it, and leaves past half its height or with a flick. Its parts are the dialog's, so one body serves a drawer on a phone and a `Dialog` where there is room. There is a shim for shadcn's `drawer`.

```tsx
<Drawer>
  <DrawerTrigger render={<Button variant="outline" />}>Filter messages</DrawerTrigger>
  <DrawerContent>
    <DrawerHeader>
      <DrawerTitle>Filter messages</DrawerTitle>
    </DrawerHeader>
    <Field label="Sender"><Input /></Field>
    <DrawerFooter>
      <DrawerClose render={<Button />}>Show messages</DrawerClose>
    </DrawerFooter>
  </DrawerContent>
</Drawer>
```

It has less than shadcn's: no `showSwipeHandle` (the handle is drawn where there is a touch screen), no `swipeDirection` (a `Sheet` stands at the sides), no `snapPoints` and no `modal={false}`.

### `SidePanel`

- **One panel at every width.** Crossing `sheetBelow` no longer mounts the content again: a draft, the scroll, the selection and the focus stay, and so do `id`, `style`, `data-*` and `ref`, which the sheet used to drop. In Safari, which has no `moveBefore`, an `iframe` in the panel loads again.
- Docked, it takes no focus when it opens, as before. When it closes, or its host stops drawing it (`{row && <SidePanel … />}`), the focus goes back to where it came in from; `finalFocus`, a ref, says otherwise. Keep the button that opens it on the page and enabled: one that goes when it is pressed takes the focus with it.
- It is a `<div role="complementary">`, no longer an `<aside>`, so a `ref` is an `HTMLDivElement`. Docked it is drawn in its place in the row, and as a sheet it is last in the page. Both go through a portal, which a server does not draw: a panel that is open from the start appears when the page hydrates, and until then its room is kept on a window wide enough to dock it.
- `onWidthChange` is called when a drag lets go and at each key, no longer at every pixel of a drag, so it can write to storage as it is.
- An Escape for a menu or a question opened from a docked panel closes that alone. What such a panel opens is drawn in its place in the row, so an ancestor that clips keeps it within its edges.

### Questions

- **`ConfirmDialog` and `InlineConfirm` take the same props**: `details`, `pending`, `error`, `fallbackError`, `acknowledgement`, `acknowledgementKey` and `finalFocus`.
- **Asked again, a question has nothing of the last time**: no failure, no tick, and no late answer of an action that was given up.
- **`useConfirm` takes `onConfirm`.** With it the dialog stays for the work and says its failure, and the promise is `true` when the action is done. Without it nothing changes.

  ```tsx
  const removed = await confirm({
    title: "Remove Ada from the project?",
    confirmLabel: "Remove",
    pendingLabel: "Removing",
    destructive: true,
    onConfirm: () => removeMember(ada.id),
  });
  ```

- "Are you sure?" is gone. The title is the host's; a question without one says "Continue?".
- The words of an `InlineConfirm` are those of a notice, 14 px in a page of any text size, and 16 px in from its edge.
- A failure is one line in ink with a red glyph, over the answers, in both. `.fui-inline-confirm-error` and `-acknowledgement` are `.fui-confirm-error` and `.fui-confirm-acknowledgement`.

### Toasts

- **`toast` and `Toaster` stand on Base UI's Toast.** The calls stay: `toast(title, options)`, `.message`, `.success`, `.info`, `.warning`, `.error`, `.loading`, `.promise` and `.dismiss`, with `id`, `description`, `duration`, `action` and `cancel`; `Toaster` keeps `position` and `closeButton`. Import `toast` from `@fabrials/ui`: one imported from `sonner` no longer reaches our `Toaster`.
- **How long.** 6 seconds, which were 4. An error, a notice with an `action` and one with `duration: Infinity` stay until they are closed. The time stops under the pointer, with the focus inside, while the window is not the one in use and while the page is out of sight. A `duration` given by the caller always wins.
- **How they look.** Neutral plates, each as wide as its words up to 28rem, in a list with the newest nearest the edge; three at most, and the older ones come back when there is room. Its keys stand on the line of the title, or under the words when there is a description or no room beside them.
- **An error said again** in the same words, title and description, takes the place of the first without an `id`. What is said before a `Toaster` is on the page waits for it.
- **Keys.** F6 goes to the newest notice and back to where the focus was (it was Alt+T), Tab to its buttons, and Escape closes it and nothing under it. Over a modal dialog a notice is in front, is read out and can be used.
- `right` in `position` is where a line ends, so in a right-to-left page it is the left.
- Not kept, because no product passes them. On `Toaster`: `expand`, `visibleToasts`, `duration`, `gap`, `offset`, `mobileOffset`, `hotkey`, `theme`, `icons`, `invert`, `swipeDirections`, `toastOptions`, `containerAriaLabel`, `customAriaLabel` and `id` (which is now only the attribute). On `toast`: `icon`, `closeButton`, `dismissible`, `position`, `invert`, `onDismiss`, `onAutoClose`, `testId`, the class and style options, `unstyled`, `toasterId`, a function as the words, an element as `action`, `toast.custom`, `toast.getToasts`, `toast.getHistory`, and `.unwrap()` on what `toast.promise` returns, which is the id.
- **Selectors.** Sonner's attributes are gone: `[data-sonner-toast]` is `.fui-toast`, with `data-type` as before; `[data-title]`, `[data-description]`, `[data-close-button]` and `[data-button]` are `.fui-toast-title`, `.fui-toast-description`, `.fui-toast-close` and `.fui-toast-keys > .fui-button`. Everything is in the `components` layer, so one class is enough to restyle it.

### The palette

- **The list no longer comes from cmdk.** Exports, props, the `cmdk-*` attributes and the `data-*` states are the same, and so are the scores. A word is found without its accents too: "cronologia" finds Cronología.
- **What it finds is in order.** The groups are sorted by their best row, and an empty input gives the order of the page back.
- **A row that arrives late** is found by its text, and the keys stay on the first row until a person moves them.
- **No row left.** The list is a `status` then, with what `CommandEmpty` says. A test that looks for the list by its role while it is empty looks for `status`.
- **A letter with Ctrl is the page's.** Ctrl with N, J, P or K moved the row and kept the key, so the Ctrl K that opened a palette went up a row instead of closing it. One key opens and closes:

  ```tsx
  useHotkeys({ "mod+k": { handler: () => setOpen((open) => !open), whenTyping: true, inOverlays: open } });
  ```

- `CommandItem` takes `render`: `<CommandItem render={<a href="/inbox" />}>` is a link, which opens in a tab of its own with the middle button. `asChild` and the custom property `--cmdk-list-height` are not kept.
- **`CommandOptionList` and `CommandOption` are gone.** A palette you filter yourself is `<Command shouldFilter={false}>` with `CommandList` and `CommandItem`. A row that must say why it is not available stays enabled, with `aria-disabled`, and says it in `onSelect`: the arrows skip a disabled one.
- **`CommandTrigger` is an outline button** of the height of the buttons and fields beside it: 40 px, or `size="sm"` and `"lg"`. It was a grey fill and always 44 px. For its icon alone where there is little room, name the slot: `container: command / inline-size` on the element around it. `--command-target` is gone: the height is `size`.

### Menus, and the rows of every list that floats

- **One row** in a menu, a context menu, a select, a combobox and a palette: 32 px, 44 under a finger. The row the keys or the pointer are on is a neutral fill and nothing else: no bar, no red plate under a destructive row, no accent tint.
- **What ends a row ends on one line**: its keys, the arrow of a submenu, the tick. Only a row that can be on keeps room for the tick.
- A radio row is marked with a tick, as a check row is; it was a ring. A row that is on is no bolder than the others.
- A row that is a link (`render={<a href="…" />}`) needs no rule for its colour or its underline.

### A status that takes a sentence

`StatusPopover` is gone. It is a `Popover` behind a ghost button named with the status. Colour the icon yourself when the state needs attention:

```tsx
<Popover>
  <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label="Permissions: some actions are not available" />}>
    <CircleAlert aria-hidden style={{ color: "var(--fui-warning-ink)" }} />
  </PopoverTrigger>
  <PopoverContent>
    <PopoverHeader>
      <PopoverTitle>Permissions</PopoverTitle>
      <PopoverDescription>Some actions are not available on this account.</PopoverDescription>
    </PopoverHeader>
    <Button variant="outline" size="sm">Ask for access</Button>
  </PopoverContent>
</Popover>
```

### Notices in the page

- **`tone` is the prop of `Alert`.** `variant` still works and is deprecated: `destructive` is `danger` and `default` is `neutral`. The role stays: an alert for `danger`, a status for the others.
- **One neutral plate for every tone**, a step from whatever is under it. The glyph says the tone, and `Alert` draws it: drop an icon that only repeated it. One that says something else, such as being offline, is still a child and takes its place. `neutral` has none. `--fui-alert-tone`, `-ink`, `-tint` and `-border` are gone.
- **An inline notice is 44 px high with an action and without one** (it was 56 and 46). The action is on the line of the title.
- A sentence with a link or some code in it is a sentence: each piece had a row to itself.
- The children are inside `.fui-alert-body` in both layouts: a rule written as `.fui-alert > …` goes through it.

### How they arrive and leave

- Everything that comes over the page fades in 150 ms and leaves in 100. A menu, a popover and a sheet come 4 px from the side they belong to, and a dialog grows from 98 %. A tooltip, a veil and the palette take 100 ms both ways. What a key opened is there at once.
- One that animates `.fui-menu` or `.fui-popover` from their `data-side` can write the distance in `--fui-overlay-from` on `.fui-positioner`.
- `"mod"` in the `shortcut` of `IconButton` and `ToolbarButton` is the main modifier, as in the `keys` of `CommandTrigger`: the tooltip prints Ctrl, or ⌘ on an Apple computer.
- `useHotkeys` leaves alone a key pressed behind an open dialog, menu or list. A key that must also work there says `inOverlays`; `ignoreInOverlays: false` turns the rule off for a whole map.

## The shell, and moving around

### Sidebar

- Folded away (`collapsible="offcanvas"`), the sidebar is hidden: its rows leave the Tab order and the accessibility tree. `SidebarRail` stays, and a `SidebarTrigger` belongs outside the sidebar.
- On a phone the sheet gets the `id`, `className`, `style`, `aria-label` and `ref` of `Sidebar`. A class that hid or sized the sidebar on wide screens now reaches the sheet too.
- Folded to icons, it marks the row that holds the current page of a sub menu.
- The row of `SidebarAccount` is a `SidebarMenuButton size="lg"`. The classes `fui-sidebar-account-chevron`, `-identity-name` and `-identity-email` are gone, and an active account has `aria-current`.
- The box of a floating `SidebarMenuBadge` ends 8 px from the edge of the row, where a badge inside a row ends. A `StatusDot` at the end of a row ends there too.
- `variant="inset"` also works on the end side and folded to icons.
- **What comes first in a row is cut like a name when it is a plain `span`.** A mark of your own there takes `flex: none`, or is an `Avatar`.
- A row that is `disabled` and has a `tooltip` is off. In a sidebar that folds to icons it could still be pressed.
- `SidebarInset skipLabel` only draws the link. It also made the inset a column of the window's height, which is what `frame` does.
- The shortcut goes through `useHotkeys`: Ctrl+B alone folds the sidebar (Ctrl+Shift+B did as well), and it does nothing behind an open dialog or menu.
- The bar of the current row is there only for a host that sets `--fui-sidebar-active-bar`, and in forced colours.

### Tabs and navigation

- **Line tabs have no side padding.** The first word starts where the panel starts and the line under a word is as wide as the word. A product that gave the list a negative margin to line them up deletes it. In a box without padding, pad the list: `<TabsList style={{ padding: "0 var(--fui-space-5)" }}>`.
- `TabsList scrollable` wraps the list in `div.fui-tabs-strip`, and that is the element that scrolls. `data-scrollable` is gone. A product that set `overflow-x: auto` on `.fui-tabs-list` itself uses `scrollable`.
- **`NavTabs` keeps the current page in view** in a strip that does not fit, as `Tabs` does. A product that scrolled it by hand can delete that code. A count is plain muted text beside the word.
- **A strip of tabs and a table that scroll sideways fade towards the side where there is more**, so a cut between two columns is not taken for the end. It is CSS alone (a scroll timeline: Chrome and Edge 115, Safari 26); other browsers, reduced motion and forced colours show the cut instead. The fade also clears for keyboard focus.
- **Vertical tabs** are rows with a fill: no bar, no plate, no edge. With `variant="segmented"` the plate of the segments marks the chosen one instead. Below 48rem they stand above the panel. In a dialog without padding, pad the list.
- The panel of a tab is a stop of Tab, and it shows the focus ring when it has the focus. The ring needs a place, so 6 of the 20 px between the tabs and the panel are margin now: a rule of yours that sets the `padding-top` of `.fui-tab-panel` sets its `margin-top` too.
- `Tabs` in a `DialogBody scroll={false}` need no height and no `overflow` of their own: the tabs stay, and the panel has the rest and scrolls.
- **`NavigationMenu` shows where you are.** `active` on a `NavigationMenuLink`, or a plain `aria-current="page"`, fills it. A trigger whose panel holds the current page takes `aria-current="true"`. From one trigger to the next the panel is one plate that takes the place and the size of the next one.
- `SiteHeader` styles the plain `a` and `button` of its `navigation` (those with no `fui-` class): 32 px high, the current page a fill instead of an underline.
- `Breadcrumb` draws a "/" between two steps when nobody wrote a `BreadcrumbSeparator`, and its default separator is text: `.fui-breadcrumb-slash` is gone.
- `Pagination`: the current page is a fill. On a phone "Previous" and "Next" are their arrows and keep their names.

### What opens in the page

- `Disclosure`, `Accordion` and `Collapsible` open the same way: 150 ms, in height and opacity, without a blur. A key opens and closes them at once. In Firefox, which cannot grow to `auto` yet, a `Disclosure` always opens at once.
- **Which one:** `Disclosure` for a title over its content, native, so it opens before any script has run; `Accordion` for questions and answers between hairlines; `Collapsible` for a panel opened from somewhere else.
- **`DisclosureSummary` is a row**, as wide as its column, with the chevron at the end. `size="sm"` stays as wide as its words. A summary that was widened by hand drops its `w-full`. `DisclosurePanel` starts 4 px under the title (it was 8) and ends 16 px under its content, except after `size="sm"`: a product that wrote that space itself (`pb-3`) deletes it.
- **`CollapsibleContent` and `AccordionContent` put `className` and `style` on an element inside the panel**, so padding, margins and edges open with the rest instead of making it jump. `render` replaces the panel, not that element: a list goes inside, as in `<CollapsibleContent><ol className="…">`.
- `CollapsibleTrigger` is a bare button instead of the browser's grey one. The look and the chevron are yours, and any class you put on it wins.
- **`Accordion variant="rows"` is gone**, and so are the `icon`, `aside` and `headingRef` of `AccordionTrigger` and the custom property `--fui-accordion-pad`. A stack of independent tools is one `Disclosure` per tool. Three things have no replacement: tags outside the name of the trigger (a `count` is part of it), the mark on the open row (the chevron says it) and focusing the heading from code (focus the `summary`).

  ```tsx
  <Disclosure>
    <DisclosureSummary count={<Badge>3</Badge>}>Reminders</DisclosureSummary>
    <DisclosurePanel>…</DisclosurePanel>
  </Disclosure>
  ```

- A row of `Accordion` is 44 px (it was 48). `.fui-accordion-chevron` is `.fui-disclosure-chevron`.
- In `@fabrials/ai-ui`, a trigger of your own inside `.fui-activity-trigger` or `.fui-sources-trigger` names its chevron `fui-activity-chevron`; `fui-disclosure-chevron` is no longer styled there.

### The page

- **No glass.** The headers of `SiteHeader` and `WorkspaceShell` are solid, in the tone of the page. Their hairline is there while something is under them; it stays visible with reduced motion or without scroll timelines. A rule that made that line transparent, or the header translucent, goes.
- **A bar is 56 px (`--fui-header-height`) and its line, at every width.** They were 61 px on a phone or with a `CommandTrigger`. What sticks under one starts at `calc(var(--fui-header-height) + 1px)`.
- A `SidebarTrigger` that comes first in the header puts its glyph on the edge of the page, over the title.
- **`PageHeader` has a slot for the way back.** A `Breadcrumb` goes in `breadcrumb`, on a line of its own over the title. `eyebrow` is deprecated and still drawn: a fact such as a date or a count goes in `description`, and the name of a section that the navigation already shows goes away. `rg 'eyebrow=' -g '*.tsx'` finds them.
- What is at the end of a `PageHeader` or a `SectionHeader` is centred on the title's line and adds no height: 36 px for a page, 24 for a section, and 30 on a phone, where its button is 44. The description of a page starts 8 px under the title (it was 4).
- The card of `AuthLayout` is a plate: no edge (forced colours draw one), no shadow, and 24 px on every side.
- `HeadingLevel` goes from 1 to 6, and every `headingLevel` takes it.

### An application's bar

`AppHeader` and its parts are gone. An application's bar is the `header` of `WorkspaceShell`, or your own `<header>` inside `SidebarInset`; a public site's is `SiteHeader`. Nothing replaces the navigation that shrank to icons: on a phone the pages take a row of their own and scroll in it. The whole of it:

```tsx
<WorkspaceShell
  header={
    <>
      <a href="/"><ProductLockup product="Harbour" /></a>
      <div className="app-launcher"><CommandTrigger label="Search mail" keys={["mod", "K"]} /></div>
      <AccountMenu />
      <NavTabs label="Pages" className="app-pages">
        <NavTab href="/mail" current>Mail</NavTab>
        <NavTab href="/contacts">Contacts</NavTab>
      </NavTabs>
    </>
  }
>
```

```css
.app-launcher { container: command / inline-size; inline-size: 14rem; margin-inline-start: auto; }
.app-pages { flex: 1 0 100%; margin-block: calc(var(--fui-space-2) * -1) calc(var(--fui-space-1-5) * -1 - 1px); }
.app-pages > .fui-tabs-list { border-color: transparent; } /* the hairline is the bar's */
@media (max-width: 47.99rem) { .app-launcher { inline-size: var(--fui-control-height-lg); } }
```

It is the story Tests/Structure › Application Bar. `AccountMenu` is a `DropdownMenu` whose trigger is a `Button variant="ghost" size="icon-sm"` with an `Avatar size="sm"`.

### A switcher of accounts or projects

`NavSwitcher` and its parts are gone. A switcher is a `Popover` with a `nav` of `SidebarMenuButton` links, which need no `SidebarProvider`: links stay links, so a middle click opens a tab and Tab goes through them.

```tsx
const here = useRef<HTMLAnchorElement>(null);

<Popover>
  <PopoverTrigger render={<Button variant="ghost" aria-label={`Switch mailbox: ${current.address}`} />}>
    <span dir="auto">{current.address}</span>
    <ChevronsUpDown aria-hidden />
  </PopoverTrigger>
  <PopoverContent align="start" aria-label="Switch mailbox" initialFocus={here} style={{ padding: "var(--fui-space-1)" }}>
    <nav aria-label="Accounts">
      <SidebarMenu>
        {accounts.map(({ id, address }) => (
          <SidebarMenuItem key={id}>
            <SidebarMenuButton size="touch" isActive={id === current.id} render={<Link href={`/${id}`} ref={id === current.id ? here : undefined} />}>
              <span dir="auto">{address}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </nav>
  </PopoverContent>
</Popover>
```

For a short list where the arrow keys suit better, use a `DropdownMenu` whose items render links (`<DropdownMenuItem render={<Link href="/a" />}>`).

### Settings and states

- **A `SettingsSection` brings its own space**, 24 px over the line and 24 under it (it had none over it). Take the gap off what holds several of them, such as `flex flex-col gap-10`, or the space is there twice, and the lines, such as `divide-y`, or there are two before the last section. A padding that each section has of its own keeps working.
- Beside the name, a button, a field or a group of toggles is centred on its line, a text shares its baseline, and what is taller starts where it starts. A margin that lined up a control by hand goes. On a phone every control goes under the words, on their edge.
- **`StatePanel` is a neutral plate in every state.** The glyph has the colour, so a rule that repainted `[data-state="error"]` can go. Its words start 20 px in at either size, as those of a card. The actions are on the title's line where there is room, and under the words where there is not.
- **`StatePage` draws its title, text and actions with the body of `StatePanel`.** Its props do not change: `code` ("404") follows the title in muted ink, and `children` come before the actions. `fui-state-page-title`, `-description`, `-actions` and `-body` are `.fui-state-title`, `.fui-description`, `.fui-actions` and `.fui-state-body` inside `.fui-state-page`.
- The line of a `ResizableHandle` is neutral under the pointer and while it is dragged, and Stormlight only with the focus of the keyboard.
- The thumb of `ScrollArea` has two inks, both tokens. `--fui-scrollbar-ink` is a colour now, where it was a percentage.
- **`DropOverlay` answers only a drag that carries files.** A selection of text or a link dragged across it neither shows the panel nor hides it. The area is as high as its content, so an empty one needs a height of its own.

## Records, figures and time

### States and tags

- **A state is a `StatusDot`**, a square mark beside its words. It gains `hollow` (paused, archived), `size="sm"` (11 px in the ink of its tone, for a dense row) and a public `--fui-status-color` for a colour that is data, set on the element itself.
- A soft `Badge` with a `dot` and no `render` keeps working and is drawn without a plate, with that same mark: the states of a product lose their plate with no change of its code, so look at them. `dot` stays on outline and solid tags, links and buttons. The class `fui-badge-dot` is gone.
- `badgeVariants` draws exactly what `Badge` draws: a tone is a tint, `accent` is a tone, and a solid one keeps its fill under the pointer.
- The baseline of a `Badge` and of a `StatusDot` is that of their words: a nudge you gave one to line it up can go.

### `Progress` and `Meter`

- `Progress` loses `segments`, `onSegmentSelect`, `labels`, `marks` and `variant="scan"`. A plan of known steps:

  ```tsx
  <Progress label="Session" value={2} max={5} steps={5} showValue={false} hint="Reading" />
  ```

  What nothing replaces: parts of different widths, and right, wrong and skipped told apart on the bar.
- The first amount after an unknown one grows from the start of the track. A task whose `tone` is `success` or `danger` and that has no `value` holds its line still, because it is over. The root carries `data-working` while the light is on.
- The line of an unknown amount is drawn by `.fui-progress-indicator[data-indeterminate]::before`: a rule of yours on the indicator itself moves there.
- `Meter` cuts its track at a threshold only when you give that threshold; the tones still begin at 75 and 90. `variant="ruler"` is two paths instead of a rectangle for each tick: `.fui-meter-tick` and `.fui-meter-tick-on` are the scale and its inked copy, and their colour is `stroke`, not `fill`.

### Figures

- `NumberTicker` puts the number in the page as text, `<span class="fui-ticker">48,210</span>` at rest, with no columns and no second, hidden copy. It is selected, copied and found by the browser's search, and a test reads it with `textContent`. The classes `fui-ticker-char` and `fui-ticker-glyph` are gone.
- `StatGroup` shows two figures in a row on a phone. A third takes the row under them, and four are four in a row or two and two, so no cell of the plate is empty. A figure is as large as its cell allows, from 40 px down to 16, and stays in one piece. `unit` has the face and the ink of the figure at half its size. A grid of your own that only made two columns can go.
- `Stat` says the direction of its `trend` to a screen reader, "Up" or "Down" before the change. The words are `labels`, or the scope `stat` of `LabelsProvider`. A test that reads the text of a change finds "Up +3.1%".
- `Sparkline` leaves out what is not a number (it drew a zero), and with fewer than two readings there is no picture. `fui-sparkline-hatched` is gone.
- `ActivityStrip`: the cells are steps of `--chart-1` (they were Stormlight), and a cell with the tone `success` is grey, so that a warning or a failure is what is seen. Where the cells would be narrower than 3 px they join into one strip.

### Tables, rows and lists

- **`Table`**: the first column starts, and the last one ends, 20 px from the edge of the plate, on the line of the text in a `Card` (it was 16). The name of a row, `<TableHead scope="row">`, reads as the cell beside it. `numeric` keeps a number on one line. A table alone in a `CardContent` runs from edge to edge of the card.
- A `Table` is a named region with a tab stop only while it overflows. `regionLabel` also names the table when it has no `aria-label`: a test that finds a table by its region finds it by `getByRole("table", { name })`.
- **`Item`**: the open row (`current`) is filled, and a ticked one (`selected`, or a checked box in its `ItemCheck`) is tinted; both were one blue fill. A hairline stands between two rows, so the last row of an `ItemGroup` has none below it. The text of a row starts 20 px in (it was 16; `sm` is still 12).
- Straight inside a `CardContent` the rows run from edge to edge of the card, with their text on the card's line: the negative margin you gave the list has to go, and so has a `p-0` on the content.
- `ItemActions`: a button no longer makes its row taller; plain text in it is 12 px and muted. In a list narrower than 24rem one control keeps the end of its row, and only several go under the text. A long reading goes under it at any width when it would leave the name less than 9rem, or half of the row: the name was broken into letters.
- `ItemUnread` is the square of a `StatusDot`, in ink. In an `ItemTitle` it hangs in the margin of the row, so the titles of read and unread rows start on one line. A `Badge` or a `StatusDot` after the words of an `ItemTitle` stands 8 px from them; written on a line of its own it touched them.
- **`ListBox`**: an option is drawn by the rules of `Item`. The one choice is `data-current`, several are `data-selected`. A row of one line is 45 px with its hairline and 63 with a description: say so in `estimateSize`. The class `fui-listbox-mono` is gone.
- `ListBox`, `VirtualList` and `Spreadsheet` render when the rows on screen change, not at every step of a scroll. Page Up and Page Down move by what the list shows.
- `DescriptionList` starts and ends with its words: the first row has no padding over it and the last none under it. Where you gave the list a small padding of your own, make it a whole one.
- `Timeline`: an event is a 6 px mark on the rail, in its tone; an `icon` is drawn as it is, without the tinted box. The text of an event starts 36 px from the edge (it was 48). The class `fui-timeline-dot` is gone.

### Cards, people, keys

- `Card interactive` and `SuggestionCard` change tone under the pointer and stay where they are; they rose a pixel. `CardAction` stands on the first line of the title and adds no height to the header.
- `AvatarGroup`: a face covers less of the one before it. Without `size` the group and its count take the size of the first avatar.
- `Kbd` in a button has the ink of the label, a step softer, and in the row a palette is on it has the ink of the page.
- `Separator` has no margin: the gap of its parent is the space on both sides (it was 8 px). It is drawn as a border in `--fui-separator`, so a colour of yours on it is `border-color` and not `background`.
- `TruncatedText` is a plain `<span>` while its text fits, and gains a tooltip while it is cut.

### Waiting

- `Loading` and `Skeleton` in forced colours are greys mixed from the palette's own two colours; a view that was loading was solid slabs in the colour of text. A part with `data-skeleton="keep"` is painted by the browser, as before.
- `ShimmerText` keeps `children`, `as` and `tone`. The words breathe between full and muted ink. `Spinner` is a `<span>`, no longer an `<svg>`: `className` sizes still work, SVG attributes do not. With `aria-hidden` it says nothing, so `label=""` and `role="presentation"` can go.
- `AgentThinking` and `ActivityDisclosure` answer a new label by themselves: the words that are new fade in and the ones that were already there do not move. The label no longer takes a duration.

### One family of formatters

The value comes first, the options after it, and English is the language when none is given. The `Intl` formatters behind them are kept instead of made again for each value, so a list of 500 dates costs 2 ms where it cost 70.

| Write | To get |
| --- | --- |
| `formatCount(12840, "es")`, `formatCount(12840, { compact: true })` | 12.840, 12.8K |
| `formatMoney(12.5, { currency: "EUR", locale: "es" })` | 12,50 € |
| `formatBytes(1536, { locale, unknown: "Unknown size" })` | 1.5 kB |
| `formatDuration(ms)`, `{ style: "short" }`, `{ style: "spoken" }`, `{ round: "up" }` for what is left | 1:04:59, 1h 04m, 1 hour 4 minutes 59 seconds |
| `formatDate(value, { format: "message", locale, timeZone, now })` | 09:31, or Sep 26, 09:31 on another day |
| `formatRelativeTime(date, { now, locale, timeZone })` | 3 minutes ago |
| `plural(count, forms, locale)` | 3 sources (unchanged) |

- `formatBytes` no longer throws for a size nobody knows: it writes `unknown`, which is nothing by default. What rounds to a full step is the next unit: 1 MB, not 1,024 kB.
- `formatRelativeTime` counts days on the calendar of its `timeZone`, so "yesterday" is the day before and never the one before that. A week, a month and a year are numbers: 1 week ago, not last week.
- An amount that rounds to nothing has no sign: a balance of -0.003 is $0.00, not -$0.00.
- `RelativeTime`, and `LocalTime` with `format="message"` or `"shortDate"` and no `now`, are written again by the browser after a server render, in the reader's zone. The `<time>` of the server is replaced once: a `ref` of yours on it is called again.
- `useClock` lives in `@fabrials/ui` and takes the interval, a minute by default; `@fabrials/ai-ui` still exports it. A page has one timer for each interval and none while it is hidden.
- `groupByRecency` writes the months in English when it is given no locale. `fileTypeLabel` calls the Office types XLSX, DOCX and PPTX when a file has no name; it said VND.

## Charts, dates, sheets and carousels

### `SeriesChart`

- **The legend is over the plot, with one key for each series.** A press shows that series by itself, and a second one brings the others back. With Ctrl, ⌘, Alt or Shift a press takes off just that one, or puts it back. A key is named by its series: a test that looked for "Hide Requests" looks for `getByRole("button", { name: "Requests", pressed: true })`. The keys are a group with the name of the `caption`. The old words of a legend (`hide`, `show`, `showOnly`, `only`, `showAll`) are not read any more.
- **A value that is not there is a gap.** `null`, a missing field and what is not a number interrupt the line, leave the place of the bar empty and are a dash in the table. The line went on over them, and the table said 0. So write `null`, not 0, for what was not measured.
- **A line is straight between two values.** The curve of before is `lineType="monotone"`.
- Numbers are grouped, the axis is as wide as its longest number, and the name of the last point is always written. The tip has a total only when the bars are stacked.
- A long name goes on in another line of the legend or of the tip, and where the reader has made the text larger the plot gives way to it.
- With no rows the chart says so (`labels.empty`): a `StatePanel` of yours in its place can go.
- A chart you style from outside: `.fui-chart-frame` is the plot with its focus, and `.fui-chart-plot` the drawing in it. No `.recharts-*` class is left.

### `Calendar`, `DatePicker`, `DateRangePicker`

- **A picker is a field like the others**: `size`, and inside a `Field` it needs nothing. An `id`, an `aria-describedby` or an `aria-invalid` that you passed for the label or the error can go.

  ```tsx
  <Field label="Trip" error={error} required>
    <DateRangePicker name="trip" clearable />
  </Field>
  ```

- **Its trigger is a `combobox`**, and was a button: a test finds it with `getByRole("combobox", { name })`. It is a `.fui-select-trigger`, with `data-placeholder` while nothing is chosen. `.fui-date-picker-icon` and `-value` are gone.
- `required` says that a date is needed. The value is in a hidden input, which a browser does not check: the form does, when it is sent.
- **A range is one plate under its days.** In the markup it is `data-in-range` on the cells, where the days had `data-range-start`, `-middle` and `-end`.
- **Today is a dot**; it was a blue tick, which looked like a choice.
- With several months the days around each one are not drawn (`showOutsideDays` brings them back). On a narrow screen a range shows one month.
- A `Date` that is not one, such as `new Date("")`, is no date, and the page stays up. It threw.
- The month is the Gregorian one in every language, and choosing a day of the month beside it takes the focus along.

### `Spreadsheet`

- **A sheet of 130,000 rows no longer breaks the page**, a row on screen is not drawn again while the sheet scrolls, and `readSpreadsheet` and `readXlsx` give the page its thread back while they read.
- Merged cells are whole across a frozen edge, a hidden column is not drawn, frozen panes keep two thirds of a narrow window at most, and from right to left the sheet starts at the right.
- **The sheet grows with the reader's text.** `rowHeight`, `columnWidth` and the widths of the file are px where the root is 16 px, and are as much larger as it is.
- A length of time (`[h]:mm`) reads as one, "36:00:00"; it was an hour of a day. A number too large to be a date no longer stops the file.
- `onSheetChange` is called when the sheet changes, and no longer for a press on the one on show. `Worksheet` has `truncated`: a cast to reach it can go.
- The tabs are those of `Tabs` (`.fui-tab`). `.fui-spreadsheet-tab`, `-corner` and `-letters`, `data-frozen` and `data-merged` are gone.

### `Carousel`

- **It has room for its own keys.** They stood 3rem outside the region, over whatever was there, and are inside it now. The padding or the margin you put round a carousel for them can go.
- Any other child of the region has a row of its own, over the slides or under them as it is written.
- What a key does is there at once; for a pointer the slides travel, in about 0.3 s. `opts.duration` still decides.
- Its words are labels, in the scope `carousel`. `useCarousel()` no longer returns `plugins` and `setApi`.

## Code, answers and steps

### Code

- In a `Card`, `SidePanel`, `StatePanel` or `AuthLayout` the code plate takes the next tone. On a similar custom plate set `--fui-code: var(--fui-surface-inset)`.
- The open tab has a bar in forced colours. Tabs that do not fit fade at the end of the strip.
- Selecting code by hand preserves its line breaks. Read `textContent` rather than `innerText` in tests: some browsers count the break twice there. If you supply your own highlighted lines, include the break in each line except the last.

- **One flat plate.** `CodePanel`, `CodeTabs`, `PackageInstall`, `CodeBlock` and `Snippet` have no edge, no line and no band under the head: a rule of yours that drew one can go. In forced colours each has an edge.
- **It starts 20 px in, 16 in an answer**: the title, the tabs, the numbers and the code. A line to look at is filled from edge to edge, and a line of a change has its tint and its sign, without the bar at the left.
- **The head says one thing**: the file, or the language when there is no file. `CodeBlock` no longer writes the language beside the name of a file.
- **The key that copies keeps its name.** Its glyph turns into a green tick, or into a red mark when the clipboard refuses, and then words beside it say how to copy by hand. A test that waited for a button named "Copied" waits for the words of its status. A copy also works on a page without HTTPS.
- **`CopyButton` does the same.** It was renamed "Copied", and a clipboard that refuses left no sign. `failedLabel` (`copyButton.copyFailed` in `LabelsProvider`, "Could not copy") is said, and shown under the pointer. What it says stands beside the button and not inside it: a rule of yours that counts on it being the last child of its parent looks at `.fui-copy-button`.
- **None of its inks is Stormlight**, and a plain name is in the ink of the code. They hold in a panel, an answer, a tool call and a `pre` of your own around `CodeLines`.
- **TSX is read right**: `useState<string | null>(null)` is not a tag, and what stands between two tags is text.
- The logo of a language that is not highlighted (Swift, Kotlin, Java, C and twelve more) is fetched the first time one is drawn. Until then the glyph of a file stands in its room.
- **A `CodeBlock` outside `.fui-markdown` has no margin of its own.** In an answer every kind of code keeps 16 px over and under it.
- A block is a named region with a tab stop only while it holds more than it shows. `CodePanel` names it with `labels.region`. In `CodeTabs` the panel of the tab is what scrolls, so there is one stop and not two.

Your own CSS and markup:

| It was | It is |
| --- | --- |
| `.fui-code-block-body`, `.fui-code-tabs-panel` | `.fui-code-panel-body`, which is the `pre`, with `data-line-numbers` and `data-wrap` on it |
| `.fui-code-block-title`, `-filename`, `-language` | `.fui-code-panel-title`, with `.fui-code-panel-file` on a name in mono |
| `.fui-code-block-actions`, `.fui-code-block-action` | `.fui-code-panel-keys`; the key that copies is `.fui-copy-button` |
| `.fui-code-panel-float`, `.fui-snippet-copy`; `.fui-code-panel-status` | `.fui-copy-key`, around the key and what it says; `.fui-copy-key-failure` |
| `.fui-code-tabs-language` | `.fui-language-icon` |
| `.fui-token-variable`, `--fui-code-gutter` | Nothing |

`.fui-code-block` is a `.fui-code-panel` too, so a rule for the panel reaches the block. `CodeLines` gives a `code.fui-code-lines`: in a `pre` of the class `fui-code-panel-body` it scrolls, folds and numbers as the panel does.

### Marks and differences

- **A mark leads to its note, and the note leads back.** A range with an `id` is a link, `a.fui-mark` around a `mark`, and so is the number of its note. The focus goes to the other end and the address of the page stays as it was. A range without an `id` is still a `mark.fui-mark`.
- A removal is muted and struck through, an addition is in ink and underlined.
- `MarkedText`, `AnnotationList` and `TextDiff` are client components now.

### Answers and steps

- **`ChoiceGroup` is flat.** An answer is a neutral fill with its letter in muted ink; the one that was picked has an edge, and once the group is judged its verdict is one glyph at the end. The verdict of `ChoiceFeedback` is in ink, and its glyph has the colour.
- **`RevealCard` is a `Card` and `RatingBar` is made of `Button`s.** `tone` is a square before the word, no longer the colour of the word.
- **`StepControls` never moves its keys.** The speeds are a `ToggleGroup` at the end of the bar: a press on the one that is on changes nothing.
- **`OnScreenKeyboard`** has keys of one size and no plate behind them. It no longer takes `onContextMenu`, `onMouseDown` or `onPointerDown`, which it overwrote.
- Gone from the styles: `.fui-choice-feedback-body`, `.fui-step-controls-speed`, `-speeds` and `-speed-label`; `--fui-choice-gap`, `-edge`, `-surface` and `-ink`, `--fui-reveal-gap` and `--fui-rating-ink`. A group sets `--fui-choice-size`, the height of an option of one line.

### `Countdown`

- **It shows days while there are any**: "1d 02h" and not "26:00:00". `format="mm:ss"`, `"h:mm:ss"` and a function of yours are as they were.
- **Its tone is the ink of the glyph and of the figure**, on a neutral fill. `--fui-countdown-tone` and `--fui-countdown-figure` are gone, and `--fui-countdown-ink` is the one that is left to set. `data-size` says `default` or `sm`.
- `formatDuration` has days too: from a day up the short style is "1d 02h" and the spoken one "1 day 2 hours". `{ style: "short", tenths: false }` leaves the tenths out under ten seconds, for a clock that ticks once a second.

## Pictures, players, clips and brand

### Players

- **At first a video is its picture and one key.** The bar comes with the first play: a plate at the foot of the picture that rests after 2.5 s while it plays. On a phone it takes a third of the picture, and took half.
- **`AudioPlayer` has no plate of its own.** It is a row: put it in a card, or on the page.
- **The line of time goes with the sound**, not in steps of a second. In what lasts less than 20 seconds an arrow moves 1 second, 5 elsewhere, and J and L move 10. The keys work wherever the focus is in the player.
- **The speed is the browser's own list** over the figure, a `<select>` named "Speed": a test that opened a menu uses `selectOption`.
- **One thing at a time is heard**, so a video without sound no longer stops a recording. It does when somebody unmutes it.
- `muted` given by the host stays. A `ref` reaches the `<video>` or the `<audio>`. `onClick` and `onDoubleClick` of `VideoPlayer` are gone: they were taken and never called.
- The words are in the scopes `player` and `animatedImage`. A translation adds `videoPlayer`, `audioPlayer` and `position` ("5 seconds of 1 minute 10 seconds"); `normalSpeed` is gone.

### Pictures, gallery and viewer

- **What `renderMedia` draws gets its presses in the viewer.** A mouse could press none of the keys of a `VideoPlayer` there, and a finger along its line of time went to the next item. The player is as large as its shape allows in the height there is, with its controls in the window: a class of yours that limited it can go. An `AnimatedImage` without `width` and `height` is shown whole. A `<video>` or a drawing of your own can hold to the stage with `max-width: 100%` and `max-height: 100%`, which did not hold it in a short window.

- **A gallery has no empty cell**: where an odd count would leave a hole, the first tile takes its room. Between the tiles is the page.
- **The line over a tile** (`caption`, `credit`) is one line, and only where the tile is at least 12rem wide. A narrower one still says it to a screen reader, and the viewer shows it whole.
- `onItemError` also hears of a picture that failed before the page was hydrated, and hears of each once.
- **`ImageViewerProvider` fetches the viewer when a picture is about to be opened.** The dialog arrives a moment after the first press, so a test waits for it: `await screen.findByRole("dialog")`.
- A picture always opens fitted. The zoom key says what it does next and is no longer a pressed key too. Previous, Next and the zoom key keep the focus at the end of the set.
- **On a phone there is always something to press for the next picture.** With `compact`, Previous and Next stand at the two ends of the dots; with `thumbnails={false}` they are under the picture. With the strip, which can be pressed, they are out of sight and there for a screen reader and the keyboard: they used to leave the page.
- `Image` passes its `ref` to the `<img>`; it was dropped.

### `ZoomPan`

- **It opens with all of its content in view.** `defaultScale={1}` opens it at full size, as before. `minScale` is the fitted scale unless you give one.
- One with `interactive={false}` fits its drawing to the width of its frame, and clips. It drew outside it.
- At rest the wheel and one finger are the page's; zoomed, they move the drawing.

### Clips and the voice that reads

- `useClipPlayer` and `useSpeech` keep their shape. An address that no longer plays is asked for again, in `useSpeech` too, and `speak()` settles when the reading is stopped.
- **The speeds of `SpeedToggle` are a `Toggle` or a `ToggleGroup`**, and each key keeps `aria-pressed`. To stop the change in your `onClick`, call `event.preventBaseUIHandler()`.

### Dither and brand

- **`DitherCanvas` reads a ramp in the order it is written**, which is what `order="ramp"` did: delete that prop. For a picture write the ramp from dark to light, in both themes. Without `order` a picture was spread by the brightness of each colour, so look at it.
- `ProductLockup`: the name is 16 px in the default size, where it was 15. The lockup is as high as it was there, about 1 px less in `sm` and 2 in `lg`, and in a header nothing beside it moves up or down. The end of a long name is cut, never its accents.
- `FileThumb` stands on the neutral fill, and under 36 px it is its icon alone.
- `CornerMarks` cross on the outermost pixel of the plate in the four corners.
- `useResolvedTokens` reads again when `class`, `style`, `data-theme` or `data-density` changes above the element, and when the system changes its scheme, its contrast or its forced colours. A token that your own sheet changes with another attribute is not followed.

## Voice

### A level is a signal

- **`useRecorder().level` is a `Signal`**, no longer a number: `{ get(), subscribe(onChange) }`, the same one for as long as the hook lives. It renders nothing by itself. Hand it to a `SignalMeter`, `<SignalMeter state="listening" level={recorder.level} />`, or write an element of your own as it changes:

  ```tsx
  useEffect(
    () => recorder.level.subscribe(() => bar.current?.style.setProperty("scale", `1 ${recorder.level.get()}`)),
    [recorder.level],
  );
  ```

  `onLevel` is called each time the level is measured. A host that wants the number as state sets it there, and pays a render for each.
- **`elapsedMs` is in whole seconds while it records.** A screen that records renders once a second, where it rendered more than fifty times. The length of a take (`durationMs`) is exact, as before.
- While the tab is hidden nothing is measured and the clock waits. The recording goes on, and the limit still ends it.
- New: `createSignal(initial)` makes a `Signal` with a `set`, for a voice that comes from elsewhere (an analyser of your own, a socket, a native bridge).

### `RecorderPanel`

- **One row that keeps its height**, 68 px and 76 with 44 px keys, from the microphone to the take. What happened is on the row; what to do and the other way to answer are in a line under it. The plate is `.fui-recorder-row`: the root has no padding, edge or background.
- **`RecorderPanelView` is gone.** `RecorderPanel` takes a `recorder`, which is a plain object, so a story or a test passes one it made up:

  ```tsx
  const recorder: Recorder = {
    status: "recording",
    elapsedMs: 7_000,
    level: createSignal(0.6),
    maxDurationMs: 40_000,
    blob: null,
    url: null,
    durationMs: 0,
    tooShort: false,
    autoStopped: false,
    failure: null,
    supported: true,
    start: async () => {},
    stop: () => {},
    reset: () => {},
  };

  <RecorderPanel recorder={recorder} />;
  ```

- `showLevel` is gone: the bars follow the voice. `useRecorder({ level: false })` measures nothing, and the bars stay at rest.
- `onAgain` is gone. What has to go with a dropped take goes when `recorder.status` is no longer `"recorded"`.
- `pending` takes the keys away until the work ends.
- `fallback` is a line of text under the row, so give it a link or a `Button variant="link"`.
- **Labels.** The panel takes them from `LabelsProvider` too, under `recorder`. A translation has to add the new ones, or they fall back to English:

  | It was | It is |
  | --- | --- |
  | `region`, the group's name | `title`, which is on the row as well before the first take |
  | `denied`, `noMicrophone`, `busy`, `error`, `unsupported`, `tooShort`: one long sentence each | The same keys, a short sentence without its full stop, and what to do in `deniedFix`, `noMicrophoneFix`, `busyFix`, `errorFix`, `unsupportedFix`, `tooShortFix` |
  | `limit`, "Up to 0:40." | `limit`, "up to 0:40", muted beside the title |
  | | `of`, "of 0:40", beside the clock; `cancel`, the key that gives up waiting for the microphone |

### `VoiceInputButton`

- **One you already have needs no change.** It is the microphone at rest, five bars and a clock on a neutral plate while it records, a wave and "Transcribing" while the words come, and a cut line with the sentence beside it when it fails. Pressing it then tries again.
- The sentence of a failure is on screen beside the key now. A toast from `onError` says it a second time: keep it where the composer is too narrow for the sentence, or drop it.
- Put the key last in the composer's `tools`. It opens into the room its row has left, so the keys beside it keep their place, down to a phone of 320 px.
- **`recorder` is new**: your own `useRecorder`, for another stream or another limit, or to show the same voice elsewhere (a `LivePill`). `VoiceInputButtonView` is gone: pass a `recorder` you made up, as above.
- `className` lands on the key with its sentence (`span.fui-voice`), no longer on the `<button>`.
- The key has no `aria-pressed`: its name already changes, from "Dictate" to "Stop recording". A test that looked for it uses the name.
- It asks for the microphone as `useRecorder` does, with echo cancellation and noise suppression. To ask for something else, give it your own `recorder`.
- Labels: `remaining` is new, `(time) => "0:46 left"`, which was fixed in English.

### New: the pieces of a voice

- **`LivePill`** says what a voice is doing over the page it was called from: `state` (`"listening"`, `"working"`, `"done"`, `"failed"`), `label`, `text` (all of it so far, each time it changes), `settled` (how many of its first characters will not change any more), `level` (a number or a `Signal`) and `action`, one key at its end. It keeps one height, opens as the words come and draws no frame at rest. While it listens it keeps the room of a word that is corrected, so the words that are settled do not go to and fro with it. Where it sits, the key that opens it, Escape and the focus are yours:

  ```tsx
  <LivePill
    state="listening"
    label="Listening"
    level={recorder.level}
    text={committed + preview}
    settled={committed.length}
    style={{ position: "fixed", insetInline: "1.5rem", insetBlockEnd: "1.5rem", marginInline: "auto", inlineSize: "fit-content" }}
  />
  ```

- **`LiveText`** is only the words: `text`, whole, each time it changes, `settled` and `done`. A word that can still be corrected is muted, and takes its ink where it stands once all of it is settled; a host that does not pass `settled` has every word in ink. A word on screen keeps its place and never fades again; what is new comes in, word by word. It is not a live region, or a screen reader would hear every correction: announce the final text where it lands (`useAnnounce`).
- **`SignalMeter`** is only the bars: `state` and `level`. It is decorative: the words beside it say the state.

### The working light

- It keeps its pace along a wide surface, and its ring is the same width on every side. `state="failed"`: the light gutters once and goes out in under a second.
- The light covers the edge of its host. In a `Card`, which has none, it lies inside. A surface of your own without an edge sets `--fui-light-inset: 0px`.

## A conversation

Nearly all of it arrives with the upgrade. A host has something to do about three things: Enter on a phone, the fade of new words, and a loader of link previews that returns `null` when it fails.

### The log

- **`Conversation` takes the height of whatever holds it**: a plain parent, a flex one or a cell of a grid. A wrapper that was a flex column only for it can go.
- **What loads above the reader does not move what they read**, at the very top of the log too, and the jump key does not count it as new.
- **A question stands by its answer**, 30 px from it and 62 from the turn before; both were 54. Under a finger, where the keys of a message are always there, 46 and 62.
- **Under an answer there is room for its keys from its first word**, so nothing moves when `actions` come at the end. That holds for a `ChatMessage` that is a direct child of `ConversationContent`.
- **`turnAnchor="start"`** is new and off by default. The question that was just sent goes near the top and its answer fills the screen under it. Nothing moves while the answer grows, and the jump key comes when it goes past the end of the screen. The question keeps its place when it is drawn again, under the id its server gave it or in its editor.

  ```tsx
  <Conversation stickKey={sentId} turnAnchor="start">…</Conversation>
  ```

- **One pair of edges.** The composer is as wide as the words over it, with a rail or a scrollbar and without them. The gutter is 24 px, 16 under a finger, at least 48 beside a rail, and `--fui-page-padding` with `measure` from 48rem on. `--fui-conversation-gutter` sets it where there is neither, and `--fui-conversation-gap` and `--fui-chat-measure` go on the conversation. `--fui-conversation-scrollbar` is gone.
- **`ConversationEmpty` goes inside `ConversationContent`**, where the messages will be, and takes the first questions as `children`: the composer does not move when the first message comes. In the place of the whole log it works as before.

### The composer

- **One plate and one edge**, and the edge is all that turns blue with the focus. A tool that is on has the fill of a pressed key, not a blue pill.
- **Enter writes a line where the first pointer is a finger**, as the keyboard of a phone expects, and sends everywhere else. Shift with Enter always writes a line, and Ctrl or ⌘ with Enter always sends. `submitOnEnter` decides it for every screen: a composer that holds one line, a title or a search, sets it.
- With `queueWhileBusy` on a phone, a composer with nothing written shows only the stop key while an answer arrives. The send key had nothing to send and pushed the other keys to a second row.
- **The working light is on only while the message is being sent** (`status="submitting"`). While the answer arrives, the answer shows it and the stop key says it. `working` still decides it by hand.
- Whoever presses Send or Stop from the keyboard is back in the field. Backspace in an empty field takes the last file away once, and stops there while it is held down.
- **A composer without a `value` is empty once it sends.** Its words stayed in the field and nothing could take them out. With `value` the field is the host's to empty, as before.
- What is written runs its own way: an English sentence has its full stop at its end in an Arabic page too, and an empty field runs as the page does, with its placeholder. A `dir` in `textareaProps` wins, so a `dir="auto"` of yours there can go.
- `ChatComposer` takes the props of a `<form>`, `ComposerButton`, `ComposerToggle` and `ComposerMenu` those of a button, `ComposerSelect` those of its trigger. The type `ComposerSelectLabels` requires `name`; the prop `labels` takes a part of it. A key has no `data-icon-only` any more: its `data-size` says it.
- `<SelectTrigger render={<Button variant="ghost" />}>` is drawn as that button. It was drawn as a field too.

### How words arrive

The library does not render Markdown. With Streamdown the words of an answer arrive as those of the live pill do: what is on screen never moves, a new word fades in for 130 ms, and none waits longer than 220.

```tsx
import { Streamdown } from "streamdown";
import { ChatMessage } from "@fabrials/ai-ui";
import { useMediaQuery } from "@fabrials/ui";
import "streamdown/styles.css";

const WORDS = { animation: "fadeIn", duration: 130, stagger: 24, maxBacklogMs: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" } as const;

export function Answer({ text, done }: { text: string; done: boolean }) {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  return (
    <ChatMessage caret={still} from="assistant" streaming={!done}>
      <Streamdown animated={still ? false : WORDS} className="fui-markdown" isAnimating={!done}>
        {text}
      </Streamdown>
    </ChatMessage>
  );
}
```

`maxBacklogMs` came with Streamdown 2.6.0: before it the words fall behind a fast answer, so upgrade first. No version of it stops the fade for somebody who asked for less motion, which is why the recipe does. **`caret={false}` is new**, for a renderer that fades: a caret would stand after words that cannot be seen yet. Without a fade leave the caret on, because it is the only thing that says that the answer goes on.

### Messages

- **An answer is ink on the page and a question a neutral fill**, neither with an edge. The keys under them are 28 px with a pointer and 44 under a finger; the row reaches 7 px out of the words, 14 under a finger, and a log of your own needs that much gutter.
- **`error` on a `ChatMessage`** is what went wrong with it, in a sentence: one line in ink beside a mark, read out when it appears. A notice of yours in the same place can go.
- `EditableMessage` is the field of the composer, with its first word where the first word of the message was. While there is nothing to send its key is off, still a stop of Tab, and the hint says why. A send that fails keeps the draft and says why under it. A host that returns nothing from `onSubmit` and answers through `pending` or `error` can send the same words again: the second try did nothing.
- **`ReadAloudAction` says one thing**: its name changes while it reads and it is not a pressed key any more. A test that looks for `aria-pressed` looks for the name. `text` can be a function, so a long answer is not turned into words at every render.
- **`SuggestionChips` are plain keys**, each a stop of Tab. They were one stop, with arrows that nothing announced: a test that pressed the arrows presses Tab.

### The markdown of an answer

- **A callout is a neutral plate**, its words in ink and its mark in the colour of the kind. `--fui-callout-tone`, `-tint` and `-edge` are gone.
- `--fui-markdown-ink` sets the ink of an answer that stands in a muted place, such as the steps of an agent.
- A `pre` that your renderer leaves without a component is on the plate of code, in Plex Mono, with no edge. A table has one rule under its head and hairlines between its rows. The first and the last block have no margin of their own.

### Files and sources

- **A file says one thing at a time.** Its type comes from its extension and stands beside its size: "PDF 1.5 MB", with no dot between them. While it goes up the spinner is in the place of its icon. A picture that fails becomes a chip, which has room for the reason.
- **A `previewLoader` returns `null` for a page that has no preview, and that is remembered. When it could not ask, it throws**, and the page is asked again the next time. The answers are kept for each loader, its last 200: keep the function in a constant, not in the JSX.
- A number that is pointed at draws itself and its source, no longer every number of the answer. The card of a link whose preview could not be read shows the title and the address it had, and no notice.
- **`meta` of a `LinkPreviewCard` stands after the site**, which the card always names now. It took the site's place, so a host that wrote both ("Source 2 · docs.example.org") writes "Source 2".
- In a right-to-left page the title of a source and the name of a file run their own way, so a long one in English is cut at its end.
- `data-category` on the preview of a file and `data-done` on its percent are gone.

## An agent at work

### The rows

- **Everything an agent does is one row**, in `ReasoningDisclosure`, `SearchStepsDisclosure`, `ActivityDisclosure`, `ToolCall`, `AgentThinking` and the steps of a `TaskList`: 32 px (44 under a finger), a sign on the first line, the words, the time at the end, and what the row holds under its words. No rail, badge or plate.
- **The ink says where it stands.** What waits, works, asks or failed is in ink, and what is over is muted. A failure has its colour in the cross alone.
- **The mark is what moves.** It takes the place of the icon while the row works, and the words stand still; they were in the working light. When the words change, the new ones fade in.
- **Rows that follow one another straight inside a `ChatMessage` touch**, so four steps read as one list. A host that wraps each one in an element of its own keeps the gap.
- **The time** is in whole seconds, `3s`, `1m 04s`. A step that arrives finished with a `startedAt` and no `endedAt` has none; it counted up to now.
- **Nothing undoes what the reader did.** Reasoning that a reader closed while it streamed was opened again by the next word. By itself a row opens for reasoning that streams, and for a call that asks, fails or is not allowed, whenever that comes.
- `onOpenChange` is called for the reader, never for what a row does by itself. `ToolCall` and `SearchStepsDisclosure` take `open` and `onOpenChange` too, and every row passes `ref`, `id`, `style` and `data-*` to its root.
- **A screen reader hears the words of a row** when they change while it works, and once as the work ends: 9 sentences over an answer that had 19. The rows have no `role="status"` any more, except `AgentThinking`: a test that looked for that role looks for the words.

The words that changed shape:

| It was | It is |
| --- | --- |
| "Searched the web · 2 searches · 5 sources" | "Searched the web, 5 sources" |
| `SearchLabels.searches`, and `sources` after `searched` | `searchedSources(count, locale)`, the whole sentence. A translation adds it, or that sentence stays in English |
| `searchDoneLabel` and `searchLabel` with `searches` | The same without it |
| `ReasoningLabels.thoughtFor(seconds)`, "Thought for 64s" | `thoughtFor(seconds, locale)`, "Thought for 1m 04s" |
| `ToolCallLabels.done(name)`, with " in 1.2s" after it | `done(name, duration)`. A translation that takes only the name shows no time |
| `TaskListLabels`: the word of a state, a colon and the title | `announce(title, state)` |
| `ContextMeterLabels.of(used, limit)`, with the unit and the share after it | `of(used, limit, unit, percent)` |

Classes: `fui-activity`, `-row`, `-trigger` with its `data-panel-open`, `-icon`, `-label`, `-time`, `-chevron` and `-body` stay. A row says its state in `data-status` (`pending`, `running`, `approval`, `done`, `failed`, `denied`), which was `data-live`. `fui-tool-call` is on the row itself. `fui-agent-thinking-label` and `-time` are `fui-activity-label` and `-time`.

### Tool calls

- **A call can ask before it runs.** `state="approval"` opens the row on what would run, and `actions` holds the answers, which are there while the row is closed too:

  ```tsx
  <ToolCall
    name="run_command"
    state="approval"
    input="bun run migrate --table invoices --batch 4018"
    actions={
      <>
        <Button size="sm" onClick={() => answer("once")}>Allow once</Button>
        <Button size="sm" variant="outline" onClick={() => answer("always")}>Always allow</Button>
        <Button size="sm" variant="ghost" onClick={() => answer("no")}>Don't allow</Button>
      </>
    }
  />
  ```

  The question is `labels.approval(name)`, "Allow run_command to run?". The focus stays where it is when a call asks, and goes to the row when an answer takes its key away, or turns it off while it travels.
- `actions` is drawn in every state, so a failed call can offer "Try again" there.
- **Pass a command as a string.** A string is shown as it was given, and an object as JSON.
- **A failure is a sentence** in ink under "read_file failed"; it was a red plate with the title "Error". `denied` opens by itself as `error` does, and `error` is its reason too.
- The states of a tool part of the AI SDK: `input-streaming` is `pending`, `approval-requested` is `approval`, `approval-responded` is `running` (or `denied` when `approval.approved` is false), `input-available` is `running`, `output-available` is `done`, `output-error` is `error` and `output-denied` is `denied`.

### The mark, the plan, the context window and a picture

- **`AgentMark` has two drawings**, `wave` and `orbit`: one light walks a still grid, across it while the agent thinks or writes and round it while it uses a tool. The mark is a `<span>`, so a `ref` is an `HTMLSpanElement`.
- `AgentThinking shimmer` does nothing now.
- **`TaskList`** has no bar over its steps. Its header counts the ones that are over, "3 of 5".
- **`ContextMeter` writes its numbers in the language of the page**, "12.8K" where it was "12.8k". The parts have the colours a chart gives its series, in the same order.
- **`GenerationFrame` is a flat plate** in the shape of the result: the words at its foot, one line when the progress is known, and the working light on its edge. A failure is on the same plate, with its reason and what to do.
- A known progress is one `progressbar`, and a screen reader no longer hears each percentage. With `onOpen` the finished picture is a button named "Open" and its text alternative.
- Classes: `fui-generation`, `-frame`, `-status`, `-prompt`, `-error`, `-caption`, `-actions` and `-open` stay. The picture and the video are `fui-generation-picture`. `data-kind` and `data-effect` are gone.

## Accounts and usage

### Dates, numbers and the clock

- **Every moment is a `LocalTime`**, in the reader's zone: the server leaves its room empty, so the two never differ. A `timeZone="UTC"` that was there only to make them agree can go. A day of a log is a date of the calendar, the same in every zone.
- A moment of today is its hour alone. A limit comes back "Saturday at 9:00 AM" in the week ahead, and "Apr 1 at 12:00 AM" beyond it.
- Counts are whole and in the language of the page ("12,480", not "12.5k"), and a percentage has its sign where the language puts it.
- **`now` on every piece that has a moment**, for a test or a picture: new on `ProviderCard`, `BalanceCard`, `ObservationStatus`, `PrivateHistoryView` and `LinkedAccountUsage`.

### `ProviderCard` and its parts

- **Each limit is one `Meter`**, which changes its tone at 75 and at 90 %, with the amounts in words under it ("460 of 500 requests") and when it comes back at the start of that line. It was a bar in one colour, with a date to the second.
- **An amount without a known limit has no bar**: "48,200 tokens" and "Limit not reported". The bar was drawn, and full.
- A failure stands first, one line in ink with its glyph. The plan is muted text under the name, and a provider without one has no line there.
- **`children` go under the readings**: a `CardContent`, a `CardFooter` or a `CardCaption` of yours.
- **`ProviderReadings`** is new: what the card has under its name, without a plate, for a card with a name and actions of its own. It takes the `provider`, `labels`, `now`, `locale` and `timeZone` of the card.
- `ResetInventory` says when the next credit expires, in a line of its own, and opens the dates of all of them. The clock with up to three countdowns is gone.
- `ObservationStatus` takes any object with `freshness`, `observedAtMs` and `error`. With none of the three it draws nothing.

### What was used, and where

- **`ConsumptionView`**: the three figures are one `StatGroup`, and the breakdown is a `Table` with its title and the choice of the group on one line. `headingLevel` is the level of that title. The first column is headed "Day", "Model" or "Account"; it was the key of the group.
- **`SynchronizedConsumption` reads again every minute without a word.** Only the first load and the refresh key are busy; each minute turned the key off, announced "Loading consumption…" and took a failure away to say it again. Keep `load` in a `useCallback`: a new function reads everything again. In a page that has its title already give it `headingLevel={2}`.
- Each of the two has one root element always, `div.fb-stack`. Without props they were fragments, so a grid of yours round them sees one child, where it saw several.
- **`SynchronizedAccounts`**: an account is one plate, with its limits, the log of its client, and a last line with the client, the installation and the time of the reading. The section has no margin of its own (it had 24 px above and below).
- **`LinkedAccountUsage`** stands inside a card of yours, so it has no plate: rows on the line of your text.
- **`PrivateHistoryView`** is a list of rows without a frame, and a first page that does not come has a "Try again". `description` can be left out.

### Keys and migrations

- **`ApiKeyFields error`** is what is wrong with the key: it goes under the field, marks it and is announced. A notice of your own for the same thing can go. `pending` no longer turns the fields off. The key is a `PasswordInput`.
- **The name of the account is checked now.** Its pattern had a hyphen that a browser of today cannot read (the `v` flag wants it escaped), so any name was accepted. A form of yours with `pattern="[A-Za-z0-9_-]+"` has the same fault: write `[A-Za-z0-9_\-]+`.
- `HostedMigration`: the address, the session and the secret are fields to read, each with its copy key, and the secret is hidden until it is shown. A failure is said beside what was asked for, and the focus goes where there is something new to read. What is approved is one revision of the review: another one empties the check box.
- `MigrationReviewDetails` says "openai/work to openai/ada-work", through `transfer`.

### Words

- One scope, `accounts`, has a key for each piece, and its type is `AccountsLabels`: `const es = { … } satisfies AccountsLabels` checks that a translation is complete. **A group of words can be given in part**: `labels={{ kinds: { request: "Petición" } }}` leaves the other two in English.
- `ProviderCardLabels.resets` is a function of the day and the time, and the day is `null` when it is today. `stale`, `partial`, `sessionLabel`, `localInstallation` and `statusLabel` had a colon or a separator in them, and do not any more.
- Words that are gone: `connectedProvider` and `percent` of `ProviderCardLabels`; `expiries`, `stale`, and `expiryUnavailable` of `ResetInventoryLabels`; `pending` of `ResetExpiryLabels`; `stale` and `estimate` of `SynchronizedAccountsLabels`; `quotaPercent` and `zero` of `PrivateHistoryLabels`.

### `ProviderIcon` and the classes

- Without a `size` the mark is as large as your CSS says, and 24 px when it says nothing. The 24 px were written on the element, so a rule of yours for `.fb-provider-icon` never won.
- `.fb-form`, `.fb-muted`, `.fb-error` and `.fb-provider-icon` are still for your own markup. `.fb-muted` and `.fb-error` are 13 px and have no margin. `.fb-form` no longer lays out the `<label>`s in it: a box with its words is a `NativeCheckbox`, and a field with its name is a `Field`.

## Words

`LabelsProvider` reaches every piece that says something by itself. Its `labels` object has one key for each scope; a component's own `labels`, or the prop that named the word, still wins. Keep the object in a constant: many more pieces read it now, and one written in the JSX draws every one of them again on each render of the host.

- **New words in the scopes of 0.13**, in English until a translation says them: `chart.empty`, `codeBlock.copyFailed`, `codePanel.region`, `copyButton.copyFailed`, `search.searchedSources`, `snippet.copied`, `snippet.copyFailed`, `taskList.announce`, `themeSwitcher.label`.
- **Gone**: `generation.document`, `generation.documentFailed`, `generation.documentReady`, `repoInfo`, `search.reviewing`, `search.searches`.
- **New scopes**, each with the words of the `labels` of its piece: `accounts`, `animatedImage`, `backButton`, `breadcrumb`, `bulkActions`, `carousel`, `choiceFeedback`, `choiceGroup`, `clipButton`, `clipNote`, `collectionToolbar`, `combobox`, `command`, `composer`, `composerSelect`, `confirm`, `conversation`, `conversationCheckpoints`, `conversationScrollButton`, `countdown`, `dialog`, `dropOverlay`, `dropzone`, `editableMessage`, `editableText`, `errorState`, `fileInput`, `inputOtp`, `markedText`, `mediaGrid`, `messageActions`, `numberField`, `onScreenKeyboard`, `pagination`, `passwordInput`, `player`, `readAloud`, `recorder`, `revealCard`, `searchInput`, `sidebar`, `sidebarAccount`, `sidePanel`, `speedToggle`, `stat`, `stepControls`, `suggestionChips`, `textDiff`, `toaster`, `toolCall`, `uploads`, `voiceInput`, `workspaceShell`, `zoomPan`. `accounts` has a key for each view: `apiKeyFields`, `apiKeyForm`, `balanceCard`, `consumptionView`, `hostedMigration`, `linkedAccountUsage`, `migrationReview`, `observationStatus`, `privateHistory`, `providerCard`, `resetInventory`, `routingExplanation`, `routingPolicyForm`, `synchronizedAccounts`, `synchronizedConsumption`.

## What the packages publish

An index publishes what a product writes in its own code: components, hooks, the few helpers a product calls, and the types of all of them. What only our own modules and tests used is private now, and what stands on a library that few apps need has an address of its own.

*What left* and *What arrived* are complete: `tests/unit/docs-coverage.test.ts` compares them with what 0.13 published, so a name that comes or goes needs its row here. The names in brackets are the notes that say more.

### What left the index of `@fabrials/ui`

| Export | Instead |
| --- | --- |
| `Carousel`, `CarouselContent`, `CarouselItem`, `CarouselPrevious`, `CarouselNext`, `useCarousel`, `CarouselApi`, `CarouselLabels` | the same from `@fabrials/ui/carousel`, with its library installed: see *What stands on a library you install* |
| `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle`, `useResizableGroupRef`, `ResizableLayout`, `ResizablePanelGroupProps`, `ResizableHandleProps` | the same from `@fabrials/ui/resizable`, with its library installed |
| `useResizablePanelRef`, `ResizablePanelHandle`, `ResizableGroupHandle` | `useResizableGroupRef()` sets the layout of every pane. For one pane, `usePanelRef` of `react-resizable-panels`, which the app installs itself now |
| `downloadFile`, `fileStem`, `serializeSvg`, `svgToPng`, `copyImage`, `copyText`, `ExportError`, `ExportErrorCode`, `SerializeSvgOptions`, `SvgToPngOptions` | the same from `@fabrials/ui/export`, where they were already |
| `lunarPhase`, `lunarPhaseName`, `moonIllumination`, `moonFrame`, `moonLitPath`, `moonShadowPath`, `moonVariant`, `moonVariantCaption`, `moonVariantStrength`, `pickMoonVariant`, `isMoonVariantId`, `MOON_VARIANTS`, `MOON_CX`, `MOON_CY`, `MOON_R`, `LunarPhaseName`, `MoonFrame`, `MoonRarity`, `MoonVariant`, `MoonVariantId` | the same from `@fabrials/ui/moon`, where they were already. Radiant imports them from there |
| `AppHeader`, `AppHeaderBrand`, `AppHeaderLogo`, `AppHeaderNav`, `AppHeaderLink`, `AppHeaderPlaceholder`, `AppHeaderLabel`, `AppHeaderCaret`, `AppHeaderAction`, `AppHeaderProps` | the `header` of `WorkspaceShell`, or a `<header>` of yours inside `SidebarInset`; `SiteHeader` for a public site (*shell*) |
| `NavSwitcher`, `NavSwitcherTrigger`, `NavSwitcherContent`, `NavSwitcherItem`, `NavSwitcherSeparator`, `NavSwitcherProps`, `NavSwitcherTriggerProps`, `NavSwitcherContentProps`, `NavSwitcherItemProps` | a `Popover` with a `nav` of `SidebarMenuButton` links, which need no `SidebarProvider` (*shell*) |
| `CommandOptionList`, `CommandOption` | `<Command shouldFilter={false}>` with `CommandList` and `CommandItem` (*overlays*) |
| `StatusPopover` | a `Popover` behind a ghost `Button` that is named with the status (*overlays*) |
| `DialogActions` | the buttons straight in `DialogFooter` (*overlays*) |
| `BulkActionsRoot`, `BulkActionsStatus`, `BulkActionsContent` | `BulkActions`: the count and what can be done with it, in one bar. Where the count stands in a title row and the actions in a form under it, that is a `<span role="status">` with your sentence and a `<div role="group" aria-label="…">` in your own layout. Keep the span in the page at a count of 0 (visually hidden), so that the first selection is announced, and `hidden` on the group while nothing is selected |
| `ItemControl` | `ItemActions`, which stands above the stretched target too and lays out what it holds. In a grid of your own, `position: relative; z-index: 1` on the control is all `ItemControl` was |
| `ProgressSegment`, `ProgressSegmentState`, `ProgressLabels`, `ProgressMark` | `steps` of `Progress` for a task of known steps, with the current one in `hint`; `Meter` for a level with limits (*data*) |
| `Readout` | its text where it was, with `font-variant-numeric: tabular-nums` when it is a figure (*data*) |
| `ScrambleText`, `useScramble`, `scrambleFrame`, `ScrambleTextProps` | the text itself (*data*) |
| `RecorderPanelView`, `RecorderPanelViewProps` | `RecorderPanel` with a `recorder` that you make up (*live*) |
| `MoonPhase`, `Starfield`, `MoonPhaseProps`, `StarfieldProps` | your own art, or a `DitherCanvas` with `paint` (*media*) |
| `RepoInfo`, `RepoInfoLabels` | a link of yours, with `formatCount(stars, { compact: true })` (*media*) |
| `Files`, `Folder`, `File` | nothing: only our own site drew them (*media*) |
| `DitherStars` | `after` on `DitherCanvas` (*media*) |
| `SpinnerVariant` | nothing: `Spinner` is one mark (*foundation*) |
| `wheelIntent`, `pinchIntent`, `PINCH_IN`, `PINCH_OUT`, `wheelScale`, `stepScale`, `pinchScale`, `scrollForFocus`, `unbrokenSet`, `ZoomIntent` | nothing: they were the inside of `ImageViewer` and `ZoomPan`, and nothing called them (*media*) |
| `SPEEDS`, `stepSpeed`, `bufferedEnd`, `keyAction`, `mayAnimate`, `playbackProblem`, `preloadTargets`, `galleryLayout`, `GalleryLayout`, `unbrokenSet`, `PlayerAction` | `VideoPlayer`, `AudioPlayer`, `AnimatedImage`, `MediaGrid` and `ImageViewer` decide it inside |
| `clamp`, `zoomLimit`, `ZOOM_STEP`, `focusOf`, `scrollToKeep`, `panDelta`, `isDrag`, `DRAG_SLOP`, `swipeStep`, `SWIPE_DISTANCE`, `dragAxis`, `AXIS_SLOP`, `dragDown`, `closesOnRelease`, `CLOSE_DISTANCE`, `FLICK_SPEED`, `FLICK_DISTANCE`, `isDoubleTap`, `DOUBLE_TAP_TIME`, `DOUBLE_TAP_DISTANCE`, `wheelIntent`, `wheelScale`, `pinchIntent`, `pinchScale`, `PINCH_IN`, `PINCH_OUT`, `stepScale`, `scrollForFocus`, `ZoomIntent` | `ImageViewer` and `ZoomPan` |
| `acceptsFile`, `sortFiles`, `carriesFiles`, `draggedFilesRefused` | `accept`, `maxSize` and `maxFiles` of `Dropzone`, `DropOverlay` and `useAttachments`, which report each refused file with its reason |
| `isSameDay` | `toISODate(a) === toISODate(b)` for two days |
| `matchesDate`, `firstDayOfWeek` | `disabled` and `weekStartsOn` of `Calendar`, `DatePicker` and `DateRangePicker`. The week of a reader starts where their locale says unless `weekStartsOn` is given |
| `recencyGroupFor`, `RECENCY_LABELS` | `groupByRecency(items, getDate)`, with your own words for some or all of its buckets in `labels` |
| `localeTag`, `useProvidedLocale` | `useLocale(own)`, which every formatter takes |
| `localTimeIso` | `<LocalTime>` writes its `dateTime`; `new Date(value).toISOString()` for a `time` of your own |
| `FieldCount`, `FieldCountProps`, `countId`, `countLimit`, `countLevel`, `CountLevel`, `countMilestone`, `CountMilestone`, `countReading`, `countWords`, `countGraphemes`, `canSegment`, `COUNT_LABELS`, `COUNT_NEAR`, `mergeDescribedBy` | `count` on `Input` and `Textarea` is the counter under a field. For another control, write `countText(value, unit, locale)` in its `description` |
| `sliderDecimals` | `Slider` works its decimals out from `step` |
| `canonicalSize` | every `size` takes `md` and `default` for the middle one. The types `ControlSize` and `SizeWord` stay, because the props name them |
| `highlightCode`, `highlightedLanguages`, `SyntaxToken`, `SyntaxKind` | `CodeLines` draws highlighted code in a frame of your own, and `CodePanel` in ours |
| `packageCommand`, `PACKAGE_MANAGERS`, `PackageManager` | `PackageInstall` writes the command of each package manager |
| `segmentText`, `diffWords`, `TextSegment` | `MarkedText` cuts a text by its `ranges`; `TextDiff` compares `before` with `after`, or draws the `parts` it is given |
| `insertAtCaret`, `backspaceAtCaret`, `backspaceAtCaretWithoutSegmenter`, `CaretEdit`, `neighbourKey`, `KeyBox`, `KeyDirection` | `OnScreenKeyboard` with a `target` writes at the caret and moves between its keys |
| `themeConfig`, `themeRuntime`, `THEME_STORAGE_KEY`, `ThemeConfig`, `ThemeRoot`, `ThemeWindow` | `themeInitScript(options)` is the text of the script, for a `<script nonce>` of your own; the key is its `storageKey` option (`theme` by default) |
| `colorToRgba`, `Rgba` | `resolveColor(value, element)` gives the colour as `#rrggbb` |
| `REDUCED_MOTION_QUERY` | `prefersReducedMotion()` in a handler, `useReducedMotion()` in a component |
| `rampColors`, `COLOR_RAMP_LABELS` | `ColorRamp`, with your words in `labels` |
| `activityLevel` | `ActivityStrip`, from the `value` of each cell and `max` |
| `canRecord`, `classifyMicError`, `pickRecordingMimeType`, `RECORDER_MIME_TYPES`, `DEFAULT_MIN_RECORDING_MS` | `useRecorder`: `supported`, `failure`, and the options `mimeTypes` and `minDurationMs` |
| `useSlow` | `pending` with `slowAfterMs` on `RecorderPanel`; for work of your own, a timer of yours |
| `speechChunks`, `matchVoice` | `useSpeech` cuts the text by its `chunkSize` and picks the voice from `lang` |
| `silenceAll`, `holdsSound` | `claimSound(owner, stop)` stops whoever was sounding, and `releaseSound(owner)` gives the sound back |
| `ModifierKeyText` | `<Kbd mod />`, or `useModifierKey()` for the words |
| `matchHotkey`, `parseHotkey`, `isTypingTarget`, `isControlTarget`, `HOTKEY_CONTROLS`, `HotkeyEvent`, `ParsedHotkey` | `useHotkeys(bindings, options)`, which applies them all. `ariaKeyshortcuts` stays, for the attribute |
| `copyState`, `CopyEvent` | `useCopy().status` |
| `ImageViewerControlContext`, `ImageViewerOpenContext`, `ImageViewerGroupContext`, `ImageViewerControl`, `ImageViewerMember` | `useImageViewer()` gives `open`, `close` and `isOpen`; `ImageViewerGroup` joins pictures into a set |
| `useSidebarSide` | the `side` you give `Sidebar` |
| `useOverflowTabStop`, `overflows` | `ScrollArea`, which is a tab stop only while it holds more than it shows. The note of 0.12 offered the hook; no product took it |
| `subscribeTick` | `useClock(intervalMs)` for the time, `useCountdown` for what is left, `RelativeTime` for an age: one interval for each period, as before. The note of 0.12 offered `subscribeTick` in place of a timer of your own; no product took it |
| `keyboardInset` | `useViewportInsets` writes the height of the keyboard in `--fui-keyboard-inset` |
| `COUNTDOWN_MARKS`, `COUNTDOWN_THRESHOLDS`, `crossedMark`, `deadlineTime`, `remainingMs`, `toneOf`, `wholeSeconds` | `useCountdown(deadline, { offset, marks, thresholds })` returns `remainingMs`, `seconds`, `tone` and `crossed` |
| `columnName`, `cellAddress`, `parseAddress`, `asCell`, `cellText`, `cellKind` | `Spreadsheet` names and draws its cells. The five types of a workbook stay |
| `formatClock`, `spokenClock`, `formatRecordingClock` | `formatDuration(seconds * 1000)`; `formatDuration(seconds * 1000, { style: "spoken" })`; `formatDuration(ms, { hours: "never" })` |

### What left the index of `@fabrials/ai-ui`

| Export | Instead |
| --- | --- |
| `calloutOf`, `calloutKind`, `CALLOUT_KINDS`, `textDirection`, `normalizeMath`, `CalloutParse` | the same from `@fabrials/ai-ui/markdown`, where they were already. The type `CalloutKind` is in both, because `MarkdownCallout` takes it |
| `SourceTally`, `SourceTallyProps` | `steps` and `sourceCount` of `SearchStepsDisclosure`, and `Sources` under the answer (*work*) |
| `VoiceInputButtonView`, `VoiceInputButtonViewProps`, `VoiceInputStatus` | `VoiceInputButton` with a `recorder` that you make up (*live*) |
| `routingExplanationLabels`, `routingPolicyFormLabels`, `resetInventoryLabels`, `observationStatusLabels`, `balanceCardLabels`, `providerCardLabels`, `synchronizedAccountsLabels`, `linkedAccountUsageLabels`, `consumptionViewLabels`, `synchronizedConsumptionLabels`, `privateHistoryLabels`, `apiKeyFormLabels`, `apiKeyFieldsLabels`, `hostedMigrationLabels`, `migrationReviewLabels` | only the words that change, in `labels` or in the scope `accounts` of `LabelsProvider` (*accounts*) |
| `SCROLL_BUTTON_LABELS`, `CHECKPOINT_LABELS` | the same, in the scopes `conversationScrollButton` and `conversationCheckpoints` (*chat*) |
| `isVoiceInputSupported`, `describeMicError`, `pickRecorderMimeType`, `DEFAULT_MAX_RECORDING_MS` | `useRecorder`: `supported`, `failure`, and the options `mimeTypes` and `maxDurationMs` (*live*) |
| `formatWorkTime`, `formatElapsed`, `formatBytes` | `formatDuration(ms, { style: "short" })`, `formatDuration(ms)` and `formatBytes(bytes, { locale })` of `@fabrials/ui` (*foundation*) |
| `ActivityIcon`, `reasoningLabel`, `searchLabel`, `searchDoneLabel`, `searchStepLabel`, `countSearches` | `ActivityDisclosure`, `ReasoningDisclosure`, `SearchStepsDisclosure` and `SearchStepList` draw the icon and write the sentence, from `icon`, `phase`, `steps` and `labels`. `searchPhase` stays: Radiant calls it |
| `agentActivities` | the `activity` of `AgentThinking`, with your words in `labels` or `label` |
| `useWorkTime` | `startedAt` on `AgentThinking` and on the rows of `activity`, which show the time themselves |
| `toolCallLabel`, `toolPayload`, `ToolPayload` | `ToolCall`, with your sentences in `labels` |
| `sourcePath`, `sourcesLabel` | `Sources`, with `label` or `labels.count`; `SourceCard` writes the second line of a source |
| `codeFilename` | `filename` on `CodeBlock`. Without it the file takes its name from the language, as before |
| `useCopyToClipboard` | `useCopy({ resetAfter: 2000 })` of `@fabrials/ui`: `copied` is `status === "copied"`. `copy(text, write)` takes a `write` of your own as before |
| `reduceAttachments`, `EMPTY_ATTACHMENTS`, `toAttachmentItems`, `isUploading`, `clampProgress`, `hasPreview`, `createLimiter`, `uploadErrorText`, `failureMessage`, `DEFAULT_ATTACHMENT_LABELS`, `AttachmentAction`, `AttachmentState`, `Limiter` | `useAttachments`: its `entries`, `items` and `uploading`, and its options `accept`, `maxSize`, `concurrency` and `labels`. `AttachmentsError` stays |
| `attachmentCategory`, `AttachmentCategory`, `attachmentDetail`, `formatPercent` | `Attachments` and `AttachmentChip` write the type, the size and the percentage. For text of your own, `fileTypeLabel` and `formatBytes` of `@fabrials/ui` |
| `END_THRESHOLD`, `scrollButtonName`, `ConversationMetrics` | `threshold` on `Conversation`, 48 px by default; `ConversationScrollButton` with `labels`. A key of your own reads `atEnd`, `unread` and `hasNew` from `useConversation()` |
| `Capabilities`, `ProviderDescriptor`, `MigrationSelection` | nothing: no piece takes one of these three types of the relay. The others stay, and `contracts.ts` still has the three |

`useCitation` and `useArrivals` stay although no product writes them. They are hooks and nothing replaces them: the first joins a chip of your own to its source, the second says which rows of a list are new, for `.fui-rise`.

### What left the other addresses

| Export | Instead |
| --- | --- |
| `parseXml`, `XmlNode`, `unzip`, `isDateFormat`, `formatNumber`, `serialToDate`, `detectDelimiter`, `csvNumber`, `parseCsv` | of `@fabrials/ui/spreadsheet`: `readSpreadsheet`, `readXlsx` and `csvToSheet`, which stay there with `SpreadsheetError` and the types |
| `paintField`, `ditherToRamp`, `sortByLuma` | of `@fabrials/ui/dither`: `paintRampField` and `ditherLumaToRamp`, with the ramp in the order it is read (*media*) |

### Props that went

No product wrote any of these.

| Was | Now |
| --- | --- |
| `Toggle variant="plain"`, `toggleVariants({ variant: "plain" })` | `ComposerToggle` was its one user and is a `ComposerButton` now. For a pressed key with a look of your own, `Toggle` from `@base-ui/react/toggle` |
| `NumberTicker` `rollIn`, `startOnView`, `stagger`, `duration`, `blur` | A number that is there when the page opens is there at once, and one that changes rolls in 240 ms. A figure that counts up to itself moves with no cause, which `DESIGN.md` rules out; 0.12 kept it behind `rollIn` and nobody asked for it. `--fui-ticker-duration` and `--fui-ticker-delay` do nothing now |
| `NumberTicker` `prefix`, `suffix`, `pad` | `format` writes all of it: ``format={(value) => `$${value}`}``, or with `formatMoney` and `formatBytes` of the package. `prefix` is an attribute of HTML too, so TypeScript does not point at one that is left behind |
| `NumberTicker` `digitClassName` | `className` on the ticker: the digits take the size, the weight and the ink of what surrounds them |
| `Meter` `ticks` | nothing: a ruler has forty parts, whose tallest ticks are the quarters |
| `RelativeTime` `absoluteFormat` | `LocalTime`, whose `format` takes the same `Intl` options and the names `"shortDate"` (no year when it is this one) and `"message"` (the hour today, the day before): `<LocalTime value={date} format="shortDate" timeZone="Europe/Madrid" />` |

### What stands on a library you install

The app that uses one of these installs its library, which is an optional peer: nothing asks for it until something imports the address.

| Import from | Install with it |
| --- | --- |
| `@fabrials/ui/carousel` | `embla-carousel-react@^8.6.0` |
| `@fabrials/ui/resizable` | `react-resizable-panels@^4.18.1` |

The styles are in `@fabrials/ui/styles.css` as before. If you installed a shim of these, install it again, which brings the library too: `npx shadcn@latest add @fabrials/carousel @fabrials/resizable`. The index cannot keep the old names as aliases: a bundler looks for a library before it drops what nobody uses, so every app would need both.

What a missing library looks like, seen with an app made from the two packed packages:

- **Next.js 16.5** stops the build: `Module not found: Can't resolve 'embla-carousel-react'`, with the file that imports the carousel.
- **Vite 8.4 and 6.4** say `Could not resolve "embla-carousel-react" imported by "@fabrials/ui". Is it installed?` in the browser while you develop. **The production build passes** without the library of the carousel, because Vite puts an empty module in place of an optional peer, and the page fails when it opens: with that sentence in Vite 8, with `… is not a function` in Vite 6. For the panes the build does fail, with `"Group" is not exported by "__vite-optional-peer-dep:react-resizable-panels:@fabrials/ui"`.
- **TypeScript** says `Cannot find module 'embla-carousel-react'` only with `skipLibCheck: false`, which no product has.

### Upgrading

```sh
bun add @fabrials/ui@0.14.0 @fabrials/ai-ui@0.14.0
bun update @base-ui/react lucide-react
```

A product with a copy in `vendor/` takes it with `bun run vendor <folder of the product> --write` from this repository, points its `package.json` at the two new folders, installs, and runs the same second line.

The second line leaves one copy of Base UI and one of the icons. 0.13 asked for exact versions of both, and 0.14 asks for a range that starts at what it is tested with, `^1.10.0` and `^1.95.0`. An app that has an older one in its lock keeps it, and gets the new one inside `@fabrials/ui`; the icons are 38 MB each on disk. npm moves both by itself.

Neither can move an exact version. Palanaeum (`lucide-react` 1.73.0), Glyphward (1.69.0) and Spanreed (1.40.0) write `^1.95.0` first.

### What arrived

| Export | What it is |
| --- | --- |
| `Drawer`, `DrawerTrigger`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription`, `DrawerBody`, `DrawerFooter`, `DrawerClose`, `DrawerSwipeHandle`, `DrawerOverlay`, `DrawerPortal`, `DrawerProps`, `DrawerContentProps` | the sheet of a phone, which goes with the finger (*overlays*) |
| `LivePill`, `LiveText`, `SignalMeter`, `createSignal`, `LivePillProps`, `LiveTextProps`, `SignalMeterProps`, `Signal` | what a voice is doing, over the page it was called from (*live*) |
| `formatMoney`, `formatDate`, `formatDuration`, `CountOptions`, `BytesOptions`, `DurationOptions`, `DateOptions`, `RelativeTimeOptions` | the formatters, value first and options after (*foundation*) |
| `useClock` | the time, from one interval for each period. It was only in `@fabrials/ai-ui`, and is still there |
| `ProviderReadings` | the inside of `ProviderCard`, for a card of yours; from `@fabrials/ai-ui` (*accounts*) |
| `Carousel`, `CarouselContent`, `CarouselItem`, `CarouselPrevious`, `CarouselNext`, `useCarousel`, `CarouselApi`, `CarouselLabels` | at `@fabrials/ui/carousel` |
| `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle`, `useResizableGroupRef`, `ResizableLayout`, `ResizablePanelGroupProps`, `ResizableHandleProps` | at `@fabrials/ui/resizable` |
| `ControlSize`, `SidebarSide`, `ConfirmAcknowledgement`, `ToastOptions`, `ToastAction`, `MigrationReview` | types of what a prop or a function takes; the last one from `@fabrials/ai-ui` |
| `CheckboxProps`, `RadioProps`, `SwitchProps`, `NativeRadioProps`, `NativeSelectProps`, `SpinnerProps`, `WorkingLightProps`, `ComposerButtonProps`, `ComposerToggleProps` | the props of a piece; the last two from `@fabrials/ai-ui` |
| `BackButtonLabels`, `BreadcrumbLabels`, `BulkActionsLabels`, `ChoiceFeedbackLabels`, `CollectionToolbarLabels`, `CommandLabels`, `ConfirmLabels`, `DialogLabels`, `DropOverlayLabels`, `MediaGridLabels`, `PaginationLabels`, `RevealCardLabels`, `SidebarLabels`, `SidePanelLabels`, `StatLabels`, `ToasterLabels`, `WorkspaceShellLabels` | the words of a piece |
| `AccountsLabels`, `ChatComposerLabels`, `ConversationLabels`, `MessageActionsLabels` | the same, from `@fabrials/ai-ui` |

`@fabrials/ui/internal` is new too, and it is not for a product: it is what `@fabrials/ai-ui` takes from `@fabrials/ui`, and it can change in any version. That is why `@fabrials/ai-ui` asks for exactly its own version of `@fabrials/ui`: upgrade the two together, as before.

### What stays although no product writes it

A prop or a piece that nobody passes went when its module got shorter or easier to explain without it. It stays when it is one line that a person would look for, a word (every word is a prop), or a promise to shadcn, whose shims need every name.

| Stays | Why |
| --- | --- |
| `Progress` `tone`, `getAriaValueText` | The execution log of the registry passes the first. The second is Base UI's own, and goes with a function as the child of `ProgressValue` |
| `Stat` `deltaTone`, `labels` | A rise can be bad news, and only the host knows. Words |
| `Card` `interactive` | `DESIGN.md` names it, and `web` and OnlyClerics draw such cells by hand |
| `Item` `selected`, `ItemCheck` | Palanaeum writes both by hand: `data-selected`, and a target of 44 px around the box |
| `Item` `variant`, `ItemMedia` `variant`, `ItemHeader`, `ItemFooter`, `ItemSeparator`, `AvatarGroup`, `AvatarGroupCount`, `AvatarBadge` | shadcn has them, and without them it would lose the shims `item` and `avatar` |
| `Badge` `truncate`, `tone="accent"` | One line. The second is the old name of `info`, which `web`, OnlyClerics and X Wrapped write |
| `KbdGroup` `sequence`, `separator` | `CommandTrigger` and the tooltip of `IconButton` pass them for a shortcut such as "g then i" |
| `FileSize` `fallback`, `BulkActions` `keepMounted` | A word; and the only way to announce the first row that is selected |
| `navigationMenuTriggerStyle`, `badgeVariants`, `tabsListVariants`, `toggleVariants` | shadcn's shims need their names |
| `clipFailureOfStatus`, `clipRetryable`, `clockOffset`, `avatarTint`, `countText`, `interpolate`, `isolate`, `resolveColor`, `CHART_TOKENS` | The piece they stand beside is used with them, and nothing else says it: which `ClipError` an answer of 404 is, how far the clock of a device is from the server's |

The index of `@fabrials/ui` has 800 names, values and types, and had 981. The one of `@fabrials/ai-ui` has 212, and had 277.

### Deprecated, and gone in 0.15

| Deprecated | Write |
| --- | --- |
| `formatAbsoluteTime`, `formatLocalTime` | `formatDate(value, { format, locale, timeZone, now })` |
| `formatCountdown(ms, locale, options)` | `formatDuration(ms, { locale, round: "up" })` |
| `formatBytes(locale, bytes)`, `formatRelativeTime(date, now, locale, options)` | `formatBytes(bytes, { locale })`, `formatRelativeTime(date, { now, locale })` |
| `formatTokens`, of `@fabrials/ai-ui` | `formatCount(value, { compact: true, locale })` |
| `ApiKeyForm`, `RoutingExplanation`, `RoutingPolicyForm` | `ApiKeyFields` in a form of yours; a paragraph; a `NativeCheckbox`, and an `Input` in a `Field` |
| `Combobox.Input`, `Combobox.Item` and every other part with a dot | `ComboboxInput`, `ComboboxItem` and so on; `ComboboxContent` is the portal, the positioner and the popup |
| `Alert` `variant`, `DropdownMenuItem` `destructive` | `tone`; `variant="destructive"` |
| `InlineConfirm` `returnFocusRef`, `children` | `finalFocus`, `details` |
| `PageHeader` `eyebrow` | `breadcrumb` for the way back, `description` for a fact |
| `NumberTicker locale={true}` | a language, or nothing for the one of `LabelsProvider` |
| `AgentThinking` `shimmer`; `LegendItem` `labels`; `hide`, `show`, `showOnly`, `only` and `showAll` in the words of `SeriesChart` | nothing: they do nothing now |

## The packages

- The declarations name their neighbours with the extension, so a project on `node16` or `nodenext` gets the types it could not find before.
- `verify.mjs` and `integrity.mjs` are no longer in the npm package, where they had nothing to check. A copy in a `vendor/` folder still brings them.
- `bun run vendor` takes the folder with the product's `package.json` in place of a name (`bun run vendor ../../radiant --write`), builds the packages first, copies the ones that file depends on and leaves no backup folder behind. Delete the old `.fabrials-backup-*` folders.
- A script that reads a token with `getComputedStyle` still gets one plain colour. A script that parses `tokens.css` as text finds each colour once in the source, as `light-dark()`, and compiled in `dist`.

## Registry blocks

An installed block belongs to the product. It stays as it is until you add it again.

### Every block

- **Every export and every prop is still there.** What is new is optional, and is said below. One function returns a promise now: `validateArguments`.
- **They are made of the pieces of `@fabrials/ui`**: `Card`, `Table`, `Field`, `Disclosure`, `StatusDot`, `Alert`, `CodePanel`, `ActionBar`. The pieces bring the look, the keyboard, forced colours and right to left, so a product that has a block gets the next repair of a piece by upgrading the package.
- **They need `@fabrials/ui` 0.14** (`StatusDot hollow`, a `Field` that names the control inside it). The CLI installs it. Only `data-explorer` and `date-range` still ask for `lucide-react`.
- **Mono is for what a person copies**: the names of tools, arguments, addresses, code. Labels, prices and counts are in the sans, and nothing is under 12 px.
- Code in them takes the ground of the plate it is on, by itself (`--fui-code`, and the next tone inside a card).

### One by one

- **`Comparison` is one table at every width.** It scrolls where it does not fit, and the names of its rows stay in sight. It drew a second version as cards for a phone. The classes `comparison-view`, `comparison-mobile` and `comparison-table` are gone, and a row that decides has `data-selected` where it had `data-highlighted`. The option to choose is a filled column that says "Best fit", and a value that is missing says "Not stated". The columns are named by the heads of the table and no longer by `h3`.
- **`Wizard` is a card of its own**: take it out of yours. It says "Step 2 of 3" in words where it drew numbered circles. `completeLabel` names the last button ("Create workspace"; it is "Complete" without it). The focus goes to the next step when a person moves, and stays where it is when a tool changes the step.
- **`validateArguments`** (`lib/mcp/schema.ts`) fetches its validator with the first arguments there are to check: it was 40 KB compressed on every page with a tool or the form of one. Write `await` where you call it. A call with wrong arguments is in the log now, as failed and with the reason, where it left no trace.
- **`ArgumentsForm`** takes an `id`, and `submitLabel={null}` draws no button: put a `<Button type="submit" form={id}>` in the footer of a dialog. An argument without a title is labelled with its name, in mono.
- **`DataTable`** no longer says how many rows are picked: put a `BulkActions` under it, which says so and has the actions. `numeric` in a column puts its digits under each other. The first column is the name of each row, and of its checkbox. A record is one line, and the table scrolls where the records do not fit: what the `render` of a column of sentences returns takes `whitespace-normal`. In **`SearchFilter`** the words in the empty field are "Search records", without dots, and the select is called "Category" (it was "Filter records").
- **`DateRangePicker`** opens its calendar on the first day chosen, or on today. It has one button for both fields and hides the icon the browser draws in each, except in Firefox, which has no way to hide it. It uses the `Calendar` of the package, so it no longer brings the shim: a product that got its `components/ui/calendar` this way adds it by name (`npx shadcn@latest add @fabrials/calendar`).
- **`ConfirmationDialog`** is an `alertdialog` that opens on Cancel, so Enter alone confirms nothing. It was a `dialog`, which a test that looks for the role will notice. `ConfirmDialog` of `@fabrials/ui` does the same and has more props: new code should use it.
- **`ConnectionPanel`** is one row once it is connected: the address, the protocol and Disconnect.
- **`SupportBadge`** is neutral in a browser without WebMCP, because there everything still works by hand.
- **`ExecutionLog`** is a list of calls that open, the newest one open. **`ResultView`** shows each piece as what it is (words, code, a picture, a link) and keeps the whole answer under "Raw JSON".
- **`ResourceExplorer` and `PromptCatalog`** have no heading: write yours. A resource is read each time it is opened.
- **`MCPDashboard`** has its log in the Tools tab, beside the form that fills it.
- **`MCPProvider`** loads the SDK of MCP when somebody connects, and not with the page. Nothing changes in its API. While the server asks a person for something, the log says "Waiting for an answer."
- **`WebMCPForm`** says what failed in an `Alert`, so it depends on `@fabrials/ui`, which it did not.
- **`ActionButton`** wears the house `Spinner`.

### The site

- `/playground/settings`, "Workspace settings", takes the place of "Display settings". The old `/playground#instrument-lab` finds it.
- `/api/demo/session`, with `/mcp` and `/owner` under it, is gone. It let an MCP client drive the page of somebody who had shared a token with it. The panel that made those sessions had left before, and nothing called it.

### Addresses

- `/playground` is one page per scenario: `/playground/agent-workbench`, `/settings`, `/comparison`, `/explorer`, `/reservation`, `/console`, `/travel`, `/support`, `/onboarding`. The old `/playground#travel` still finds its page.
- Ten pages of the documentation go with their components. The old address leads for good to the page that does the work now:

  | Was | Leads to |
  | --- | --- |
  | `/docs/app-header` | `/docs/workspace-shell` |
  | `/docs/nav-switcher`, `/docs/status-popover` | `/docs/popover` |
  | `/docs/readout` | `/docs/number-ticker` |
  | `/docs/scramble-text` | `/docs/shimmer-text` |
  | `/docs/source-tally` | `/docs/activity-disclosure` |
  | `/docs/moon-phase`, `/docs/starfield` | `/docs/dither-canvas` |
  | `/docs/files`, `/docs/repo-info` | `/components`, because nothing takes their place |

- `/api/github` and `/api/search` are gone. The site used the first for its own star count and the second for its own search, which happens in the browser over `/search.json`.

### The site's own code

- `fumadocs-ui`, `fumadocs-core` and `next-themes` are gone. The theme is `ThemeProvider` and `themeInitScript` of `@fabrials/ui`, under the same storage key, so nobody loses their choice. The search is a `CommandDialog`.
- `apps/site/components/ui` and `apps/site/components.json` are gone: they were a second copy of `registry/shims`, which only a test read. `DemoVideo` too: the film stood on no page. What makes the film stays in `apps/site/video`, because the guided demo reads its captions, its timing and its soundtrack.
- The guide "Installation" starts with npm, and says that chat, agents and accounts are `@fabrials/ai-ui`. "Server connector", the guide, is called "Run the connector"; `/docs/speech` is "Speech", and `/docs/sidebar-account` is "Sidebar account".

## For your own stylesheet

- **Lines are see-through.** `--border`, `--input` and `--fui-control-border` carry alpha, so one value works on the page, a plate and a menu. A script that reads one gets `#0000001f` where it got `#dbdbdb`, and an outline button shows what is under it.
- **New tokens**: `--fui-field`, `--fui-fill`, `--fui-fill-hover`, `--fui-fill-press`, `--fui-control-border-strong`, `--fui-light-ink`, `--fui-shade`, `--fui-text-control`, `--fui-duration-spring`, `--fui-duration-loop`. In Tailwind: `bg-field`, `bg-fill`, `bg-fill-hover`, `bg-fill-press`, `border-control-border-strong` and `border-separator`. The size of a small control is `text-(length:--fui-text-control)`.
- `--fui-shadow-xs` and `--fui-shadow-sm` are still declared, and transparent.

**Classes that match nothing now** (209; a star stands for what starts with it): `fui-accordion-aside`, `fui-accordion-chevron`, `fui-accordion-head`, `fui-accordion-icon`, `fui-accordion-title`, `fui-activity-dot`, `fui-agent-core`, `fui-agent-thinking-label`, `fui-agent-thinking-time`, `fui-app-*`, `fui-attachment-busy`, `fui-attachment-percent`, `fui-attachment-ring-fill`, `fui-attachment-ring-track`, `fui-badge-dot`, `fui-breadcrumb-slash`, `fui-bulk-actions-content`, `fui-bulk-actions-status`, `fui-button-size-icon`, `fui-button-size-icon-touch`, `fui-button-size-touch`, `fui-calendar-chevron`, `fui-chart-legend-only`, `fui-chart-legend-reset`, `fui-choice-feedback-body`, `fui-citation-card-meta`, `fui-citation-card-text`, `fui-clip-button-label`, `fui-code-block-action`, `fui-code-block-actions`, `fui-code-block-body`, `fui-code-block-filename`, `fui-code-block-language`, `fui-code-block-title`, `fui-code-panel-float`, `fui-code-panel-status`, `fui-code-tabs-language`, `fui-code-tabs-panel`, `fui-command-detail`, `fui-command-option-*`, `fui-command-options`, `fui-command-reason`, `fui-confirm-dialog-title`, `fui-conversation-empty-icon`, `fui-date-picker-icon`, `fui-date-picker-value`, `fui-dialog-footer-slot`, `fui-editable-message-error`, `fui-files-*`, `fui-generation-action`, `fui-generation-band`, `fui-generation-content`, `fui-generation-failed`, `fui-generation-field`, `fui-generation-image`, `fui-generation-page`, `fui-generation-progress`, `fui-generation-reading`, `fui-generation-refine`, `fui-generation-ripple`, `fui-generation-scan`, `fui-generation-video`, `fui-generation-words`, `fui-inline-confirm-acknowledgement`, `fui-inline-confirm-error`, `fui-item-control`, `fui-listbox-mono`, `fui-media-grid-caption-text`, `fui-moon-*`, `fui-multi-select-box`, `fui-multi-select-clear`, `fui-multi-select-footer`, `fui-multi-select-icon`, `fui-multi-select-item`, `fui-multi-select-list`, `fui-multi-select-name`, `fui-multi-select-popup`, `fui-nav-switcher-*`, `fui-nav-tabs`, `fui-pixel-spinner`, `fui-player-problem-inline`, `fui-player-rate`, `fui-progress-mark-*`, `fui-progress-marks`, `fui-progress-part`, `fui-progress-parts`, `fui-progress-rail`, `fui-progress-scan`, `fui-recorder-action`, `fui-recorder-actions`, `fui-recorder-clock`, `fui-recorder-dot`, `fui-recorder-fallback`, `fui-recorder-hint`, `fui-recorder-line`, `fui-recorder-live`, `fui-recorder-meter-*`, `fui-recorder-status`, `fui-repo-*`, `fui-scramble-*`, `fui-search-result-host`, `fui-search-result-meta`, `fui-search-result-path`, `fui-search-result-title`, `fui-search-step-badge`, `fui-search-step-chevron`, `fui-search-step-count`, `fui-search-step-icon`, `fui-search-step-kind`, `fui-search-step-main`, `fui-search-step-query`, `fui-search-step-rail`, `fui-search-step-sources`, `fui-search-step-stack`, `fui-search-step-text`, `fui-sidebar-account-chevron`, `fui-sidebar-account-identity-email`, `fui-sidebar-account-identity-name`, `fui-snippet-copy`, `fui-source-tally-*`, `fui-source-text`, `fui-sources-preview-item`, `fui-sparkline-hatched`, `fui-speed-toggle`, `fui-spreadsheet-corner`, `fui-spreadsheet-letters`, `fui-spreadsheet-tab`, `fui-starfield-*`, `fui-state-page-actions`, `fui-state-page-body`, `fui-state-page-description`, `fui-state-page-title`, `fui-status-popover-*`, `fui-step-controls-speed-*`, `fui-step-controls-speeds`, `fui-suggestion-chip-label`, `fui-task-list-bar`, `fui-task-mark-disc`, `fui-task-mark-icon`, `fui-task-mark-running`, `fui-task-mark-tick`, `fui-ticker-char`, `fui-ticker-glyph`, `fui-timeline-dot`, `fui-toast-icon`, `fui-token-variable`, `fui-tool-call-failure`, `fui-tool-call-mark`, `fui-viewer-next`, `fui-viewer-previous`, `fui-voice-dot`, `fui-voice-icon`, `fui-voice-timer`, `fui-working-light-bloom`.

**Custom properties that match nothing now** (79; a star stands for what starts with it): `--fui-accordion-pad`, `--fui-active`, `--fui-agent-*`, `--fui-alert-*`, `--fui-bevel`, `--fui-button-image`, `--fui-button-shadow`, `--fui-callout-edge`, `--fui-callout-tint`, `--fui-callout-tone`, `--fui-cell-gap`, `--fui-choice-edge`, `--fui-choice-gap`, `--fui-choice-ink`, `--fui-choice-surface`, `--fui-code-gutter`, `--fui-command-keys-width`, `--fui-command-list-max`, `--fui-conversation-scrollbar`, `--fui-countdown-figure`, `--fui-countdown-tone`, `--fui-dialog-footer-size`, `--fui-ease-exit`, `--fui-figure-ch`, `--fui-files-depth`, `--fui-generation-ripple`, `--fui-highlight`, `--fui-letter-*`, `--fui-light-angle`, `--fui-page-t`, `--fui-player-buffered`, `--fui-pressed`, `--fui-progress-mark-at`, `--fui-progress-part-rise`, `--fui-rating-ink`, `--fui-recorder-level`, `--fui-refine-*`, `--fui-reveal-gap`, `--fui-scan-*`, `--fui-shadow-overlay`, `--fui-shadow-well`, `--fui-sheen-*`, `--fui-shimmer-*`, `--fui-sidebar-active-shadow`, `--fui-space-24`, `--fui-spinner-*`, `--fui-star`, `--fui-switch-thumb`, `--fui-text-3xl`, `--fui-text-display-lg`, `--fui-ticker-delay`, `--fui-ticker-duration`, `--fui-voice-level`.

## The native crate

`crates/fabrials-theme` is 0.2.0 and says what the web says: `src/tokens.rs` is written from `tokens.css`, so its colours, corners and times cannot fall behind again. An app that pins an older revision does not change. When it raises the revision:

- Corners are the web's: plates 4 px (they were 0), controls and menus 6 (4), dialogs 8 (4), tags 2 (3). `BAR` is 2; the web draws the track of a progress bar round, half its height, and an app does the same.
- In the light theme the plate and the well changed places: `surface` is grey (`#f4f4f4`) and `sunken` is white. A field is a white well in a grey plate.
- `border` has alpha now. Paint it over what it stands on; a colour mixed from it without its alpha comes out black or white.
- `raised` is still the fill of a row under the pointer and `active` that of a chosen one. What floats (a menu, a dialog, a dictation pill) has its own role, `overlay`, which is white in the light theme.
- `hover` and `press` are ink over whatever is below, at the web's strength, and `hold` is the step after them.
- New roles: `segment`, `control_border`, `control_border_strong`, `scrim`, and the filament, `light` (its body, its hot core and its cool tail: a light that runs goes third, first, second) with `light_ink` for words in it. New modules: `heights` (32, 40, 44) and `motion` (seconds).
- Gone: `stripe` (`ink.alpha(0.018)` is the same thing) and `radii::MARK_SIZE` (6). `type_scale` had no users: its labels were still the mono 11 px of 0.12.

## What it costs

Both versions were measured on one machine, with the same scripts.

Milliseconds of the main thread in each second, on a page that nobody touches:

| On the page | 0.13 | 0.14 |
| --- | --- | --- |
| The working light | 55.6 | 1.6 |
| A `Spinner` | 22.4 | 0.3 |
| A `ShimmerText` | 57.4 | 2.1 |
| A page inside `Loading` | 99.2 | 2.5 |
| A row of an agent at work | 15 to 60 | 2 to 6 |
| Two of those rows, scrolled out of view | 82.6 | 2.6 |

When something arrives or moves:

| | 0.13 | 0.14 |
| --- | --- | --- |
| A word of an answer, styles, beside a `Sidebar` | 1.6 to 2.4 ms | 0.1 ms |
| A word of an answer with 5,600 pieces of text, script | 2.7 ms | 0.1 ms |
| What a screen reader hears over one answer | 19 sentences, 110 words | 9 sentences, 25 words |
| Twenty turns loaded over the one a person reads | it moved 1,563 px | 0 px |
| One second of a recording | 53 to 60 renders of React | 1 |
| Three seconds of a player | 142 ms, its thumb still in half of the frames | 32 ms, never still |
| A step in a `ListBox` of 10,000 rows | 22.2 ms | 12.4 ms |
| 200 rows with a `TruncatedText` | 62.9 ms | 21.2 ms |
| The first drawing of a `SeriesChart`, 90 days of 3 lines | 16 to 24 ms | 3.6 ms |
| A `Spreadsheet` of 130,000 rows | it broke the page | 15 to 19 ms for each step |
| A workbook of 100,000 cells | 2 s, with the page still | 0.4 s, and the page answers |
| Three refreshes of `SynchronizedConsumption` with nothing new | 18 changes in the page | none |

What an import brings, in KB with gzip and without React. Each is alone in its page, so what two of them share is counted in both:

| Import | 0.13 | 0.14 |
| --- | --- | --- |
| `Button` | 4.0 | 3.7 |
| `Dialog` | 26.5 | 26.3 |
| `DropdownMenu` | 49.1 | 48.9 |
| A form: `Field`, `Input`, `Select`, `Checkbox`, `Switch` | 54.4 | 55.2 |
| `Toaster` and `toast` | 12.7 | 17.8 |
| `Command` | 44.1 | 27.7 |
| `SeriesChart` | 136.4 | 7.9 |
| `DatePicker` | 57.2 | 44.6 |
| `Spinner`, `Progress` and `Meter` | 13.1 | 5.3 |
| `Sidebar` | 56.8 | 49.7 |
| `AudioPlayer` | 68.4 | 10.7 |
| `VideoPlayer` | 69.3 | 11.6 |
| `RecorderPanel` | 72.3 | 45.3 |
| A chat: `Conversation`, `ChatMessage`, `ChatComposer` | 51.2 | 40.6 |
| `ProviderCard` | 29.3 | 18.5 |
| Root exports of `@fabrials/ui` | 455.8 | 292.3 |
| Root exports of `@fabrials/ai-ui` | 160.8 | 155.6 |
| `@fabrials/ui/styles.css` | 44.3 | 43.1 |
| `@fabrials/ai-ui/styles.css` | 14.5 | 10.6 |

`Toaster` costs more by itself, as does a form with a `Select`. It stands on Base UI's Toast now, which a page with a dialog or a menu has most of already; `toast` alone, for the module that only sends one, is 3 KB.

The viewer is loaded when a picture is opened. `ZoomableImage` alone takes 3.1 KB up front, down from 3.4 KB. Root totals exclude the new optional entry points.

## The products

The comparisons below are from temporary copies tested with a development build of 0.14, not a compatibility guarantee for the final packages. Each copy was type-checked before and after the change. No product was upgraded. Line numbers refer to 25 December 2026.

| Product | Pins | New type errors | What they are |
| --- | --- | --- | --- |
| `radiant` | 0.12 | 2 | `ShimmerText duration`, below. The two attributed to 0.14 in this comparison |
| `web` | 0.12 | 19 | Gems and glyphs, gone in [0.13](migration-0.13.md) |
| `ai-relay/frontend` | 0.12 | 13 | The same |
| `palanaeum` | 0.12 | 8 | The same |
| `glyphward` | 0.12 | 4 | The same |
| `social/x-wrapped` | 0.12 | 3 | The same |
| `aion/onlyclerics` | 0.12 | 1 | The same |
| `subsidized` | 0.12 | 0 | |

`social/x-tracker` (0.9), `admin` (0.8) and `spanreed/desktop` (0.4) are further behind: their notes come first, from the version they have.

### In all of them

- **The label voice.** 0.14 writes the names of figures, of columns and of groups in sentence case and in the text face. A product that turns them into capitals keeps doing it until it drops its rule: `web` `app/globals.css:385`, `ai-relay` `frontend/src/app/globals.css:421`, `palanaeum` `src/web/app.css:196` and `333`, `radiant` `src/app/globals.css:157` and `324`.
- **The fields drawn again.** `web` `app/globals.css:328-366`, `ai-relay` `frontend/src/app/globals.css:258-319`, `palanaeum` `src/web/app.css:243-290` and `radiant` `src/app/globals.css:239-291` draw the fields and the groups of keys flat, which is the look of the library now, and their rules hide the red edge under the pointer. Delete them.
- **The flat outline button.** `web`, `ai-relay`, `palanaeum` and `radiant` each rewrite `.fui-button-outline` to lose its shadow and its gradient. The library has neither now, and `--fui-button-shadow` and `--fui-button-image` do nothing: the block goes (`web` `app/globals.css:306-328`, `ai-relay` `globals.css:327-346`, `palanaeum` `app.css:302-320`, `radiant` `globals.css:297-318`). Look at the button once without it.

### One by one

| Where | What |
| --- | --- |
| `radiant` `src/components/chat/generated-media.tsx:51`, `image-results.tsx:36` | Take `duration={1.4}` out of `ShimmerText` |
| `radiant` `src/app/globals.css:704-727` | The edges of Sonner's toasts: nothing answers to them. Delete |
| `radiant` `src/app/features.css:660-676` | The callouts of a lesson take the colours of a chart's series, and those are others now: a warning was amber and would be purple, a tip was green and would be blue. Write `--fui-warning-ink`, `--fui-success-ink` and `--brand-ink`, which say what they mean |
| `radiant` `src/app/globals.css:223-236` | An edge round `.fui-activity-trigger` and `.fui-sources-trigger`. The rows of an answer touch now, so the edges would too, and with one the second starts 9 px before the words, because its first icon stands under the first letter. Delete both rules |
| `radiant` `src/components/chat/chat-thread.tsx:575`, `chat-transcript.tsx:213`, `225` | The reasoning of one reply is three rows, one after the other, so its clock starts again twice and "Thinking…" is heard three times. One `ReasoningDisclosure` that stays from the first moment and takes the text as its children keeps the time and what the reader opened |
| `radiant` `src/app/globals.css:174-186`, `519-520` | An edge round `.fui-code-block` and `.fui-code-panel`, a line under the head and their edge in forced colours: a plate has none now, and draws its own in forced colours. Delete |
| `radiant` `src/components/chat/citation-link.tsx:26` | `loadLinkPreview` returns `null` when the answer is not `ok`, and `null` now means "this page has no preview" and is remembered. Throw there |
| `radiant` `src/app/globals.css:420-425`, `451-483`, `521`, `523` | The reader's bubble, the composer with its hover and its focus, the size of its words and the key that is on: they say what the library says now, or bring back the halo it no longer has. Delete |
| `radiant` `src/components/chat/chat-thread.tsx:89` | `COMPOSER_TEXTAREA_PROPS`: its `dir: "auto"` puts the placeholder of an empty field at the left of an Arabic page. The composer does it by itself now. Delete |
| `radiant` `src/components/ai-elements/conversation.tsx` and `use-stick-to-bottom` | Still its own log, which 0.12 made unnecessary: the library's `Conversation` has the same four pieces. In its own, a question sent while the reader is higher up stays out of sight, and what loads above moves what is being read. Give the library's a `stickKey` that changes with each question, and delete the file and the dependency |
| `palanaeum` `src/web/app.css:1988-1993`, `1999-2009` | The plate of `.pal-assistant .fui-composer`, its hover and its focus. Delete |
| `palanaeum` `src/web/assistant/assistant-panel.tsx:125` | An answer gets its `actions` when it is done, in a log of the product's own, and what is under it moves by 30 px. That log can also stop following an answer by itself, when its own scroll comes between two pieces of it. In a `Conversation` neither happens |
| `radiant` `src/features/algorithm/view.tsx`, `src/features/simulation/view.tsx` | Each draws the keys of its steps by hand: back, play, forward and the counter. `StepControls` with `useStepPlayer` does it, waits while the page is hidden and keeps its keys in place |
| `radiant` `src/components/settings/settings-form.tsx:118` | `gap-10` between the sections: each brings its own space now. Take it off |
| `web` `app/globals.css:260-261`, `375-376`, `palanaeum` `src/web/app.css:221-229`, `ai-relay` `frontend/src/app/globals.css:220` | The same round `.fui-snippet` and `.fui-code-panel`. Take those selectors out |
| `web` `app/globals.css:295-299` | The header of the site, 92 % opaque with its line always drawn: the text under it shows through. It is solid now, with a line while something is under it. Delete |
| `aion/onlyclerics` `lib/timers.ts:77` | Its own `formatCountdown`: `formatDuration(ms, { style: "short", tenths: false })` gives the same text |
| `web` `components/urithiru/bot-actions.tsx:23`, `34` | "Disconnect" is solid red and asks with the browser's `confirm`. The button that opens a question is `variant="outline"`, and the question is a `ConfirmDialog` with the red inside |
| `web` `components/urithiru/{computer-drawer:51,accept-invite:34,thread-composer:69,settings-forms:44,settings-forms:76,connect-bot-form:69}` | The words are changed by hand while it loads. Put the second ones in `loadingLabel`, and the button keeps its width |
| `web` `components/urithiru/approval-actions.tsx` | Draws by hand the question of an agent. That is a `ToolCall state="approval"` with its two `actions` |
| `web` `components/spanreed/plan-cost-over-time.tsx` | A plan with no reading in a week has a gap there; it had a line from the week before to the week after |
| `web` `components/spanreed/plan-value-chart.tsx:14` | Draws with `recharts` itself and already lists it in its `package.json`: nothing to do |
| `ai-relay` `frontend/src/app/globals.css:348-372` | The look of the launcher of the palette: it is the library's own now. Delete |
| `ai-relay` `frontend/src/app/globals.css:613` | The space of `.fui-menu-separator`: groups of a menu are parted by space alone. Delete |
| `ai-relay` `frontend/src/app/globals.css:738-754` | `.fui-chart-legend-only` and `-reset` match nothing. Delete them from the rules, and the `padding-inline` of the last one, or the first key stands 2 px before the edge of the plot |
| `ai-relay` `frontend/src/app/(dashboard)/accounts/page.tsx:209` | Give what came back to `ApiKeyFields error`, and take out the notice over it |
| `ai-relay` `frontend/src/components/{subscription-import:84,claude-authorization:212,google-authorization:212,grok-link-dialog:146}.tsx`, `accounts/page.tsx:366` | `pattern="[A-Za-z0-9_-]+"` is not valid for a browser of today, which then accepts any name. Write `[A-Za-z0-9_\-]+` (and `*` in the last one) |
| `ai-relay` `frontend/src/components/account-usage.tsx:44-84` | The lines of a provider are `ProviderReadings`, which draws no bar for a limit that is not known (this one draws it full). What is ai-relay's own stays under it |
| `ai-relay` `frontend/src/app/(dashboard)/history/page.tsx:19` | `description=""` can go |
| `ai-relay` `frontend/src/components/login-error.tsx:20` | Brings its own glyph and lays it out by hand. An `Alert` has the glyph of its `tone`: write the sentence alone |
| `palanaeum` `src/web/app.css:46`, `95`, `144` | `--fui-sidebar-active-shadow`: the current row has no shadow. Delete |
| `subsidized` `app/globals.css:151-159` | Kept the hidden table of a chart from making the page longer. It no longer does. Delete |
| `subsidized`, `social/x-wrapped`, `package.json` | `recharts` is listed and nothing imports it. Take it out |

### When they get there

- `social/x-tracker`: `divide-y` round the sections of its settings (`src/app/(app)/settings/page.tsx:105`, `src/components/settings/ai-section.tsx:30`, `alerts-section.tsx:89`) goes, or there are two lines before the last one. The levels it gives a question over a dialog, `.fui-backdrop:has(~ .fui-confirm-dialog)` and `.fui-confirm-dialog` (`globals.css:108-117`), go with their test, `tests/d2-u-fix-confirm-layer.test.ts`: nothing is needed for that now. `order="ramp"` goes from the two `DitherCanvas` of `src/components/banner-art.tsx` (18 and 23). `src/components/charts.tsx:16-34` reaches into the drawing of a chart to give it a ring, a name and room for long amounts. All three are the chart's own now: `FOCUS_RING`, `LONG_AXIS_LABELS`, `chartLabel` and `labelCharts` can go, with their tests in `tests/r2-s8-costs.test.tsx`. `tests/r2-s6-css.test.ts:280` and `319` read `--command-target` and Sonner's attributes in the library's sheet, and `scripts/qa/toast.mjs` and `surfaces.mjs` look for `[data-sonner-toast]`. `src/components/user/tab-scroll.tsx` can go: `NavTabs` keeps the current page in view and fades towards the side where there is more.
- `spanreed/desktop`: `HostedQuota` (`src/remote-workspace.tsx:147-162`) is `<ProviderReadings provider={…} />`, word for word, so it can go with its `meterFormat`; `headingLevel={2}` on the `SynchronizedConsumption` of `src/remote-workspace.tsx:128`, which stands in a tab; `error` on the `ApiKeyFields` of `src/accounts.tsx:79` and `src/remote-workspace.tsx:255`; the sizes of `.fb-provider-icon` in `src/desktop.css:90` and `122` begin to work; the 20 px over `.fui-tab-panel` in `src/desktop.css:49` are the panel's own, 6 of them as a margin: delete the rule; `src/overview.tsx:77-105` draws by hand what `ProviderCard` draws.
- `ditox` uses `stripe` of the crate `fabrials-theme` (`theme.rs:70`): see [*The native crate*](#the-native-crate).

## Every export that left

The names, each under the section that says what to write instead.

- **Gone, and what to write**: `apiKeyFieldsLabels`, `apiKeyFormLabels`, `AppHeader`, `AppHeaderAction`, `AppHeaderBrand`, `AppHeaderCaret`, `AppHeaderLabel`, `AppHeaderLink`, `AppHeaderLogo`, `AppHeaderNav`, `AppHeaderPlaceholder`, `AppHeaderProps`, `backspaceAtCaretWithoutSegmenter`, `balanceCardLabels`, `CHECKPOINT_LABELS`, `CommandOption`, `CommandOptionList`, `consumptionViewLabels`, `DEFAULT_MAX_RECORDING_MS`, `describeMicError`, `DialogActions`, `DitherStars`, `ditherToRamp`, `File`, `Files`, `Folder`, `formatElapsed`, `formatRecordingClock`, `formatWorkTime`, `hostedMigrationLabels`, `isVoiceInputSupported`, `linkedAccountUsageLabels`, `migrationReviewLabels`, `MoonPhase`, `MoonPhaseProps`, `NavSwitcher`, `NavSwitcherContent`, `NavSwitcherContentProps`, `NavSwitcherItem`, `NavSwitcherItemProps`, `NavSwitcherProps`, `NavSwitcherSeparator`, `NavSwitcherTrigger`, `NavSwitcherTriggerProps`, `observationStatusLabels`, `paintField`, `pickRecorderMimeType`, `privateHistoryLabels`, `ProgressLabels`, `ProgressMark`, `ProgressSegment`, `ProgressSegmentState`, `providerCardLabels`, `Readout`, `RecorderPanelView`, `RecorderPanelViewProps`, `RepoInfo`, `RepoInfoLabels`, `resetInventoryLabels`, `routingExplanationLabels`, `routingPolicyFormLabels`, `scrambleFrame`, `ScrambleText`, `ScrambleTextProps`, `SCROLL_BUTTON_LABELS`, `sortByLuma`, `SourceTally`, `SourceTallyProps`, `SpinnerVariant`, `spokenClock`, `Starfield`, `StarfieldProps`, `StatusPopover`, `synchronizedAccountsLabels`, `synchronizedConsumptionLabels`, `SyntaxKind`, `useScramble`, `VoiceInputButtonView`, `VoiceInputButtonViewProps`, `VoiceInputStatus`.
- **Tables, rows and lists**: `overflows`.
- **The rows**: `searchDoneLabel`, `searchLabel`.
- **What left the index of `@fabrials/ui`**: `acceptsFile`, `activityLevel`, `asCell`, `AXIS_SLOP`, `backspaceAtCaret`, `bufferedEnd`, `BulkActionsContent`, `BulkActionsRoot`, `BulkActionsStatus`, `canonicalSize`, `canRecord`, `canSegment`, `CaretEdit`, `cellAddress`, `cellKind`, `cellText`, `clamp`, `classifyMicError`, `CLOSE_DISTANCE`, `closesOnRelease`, `COLOR_RAMP_LABELS`, `colorToRgba`, `columnName`, `CopyEvent`, `copyState`, `COUNT_LABELS`, `COUNT_NEAR`, `COUNTDOWN_MARKS`, `COUNTDOWN_THRESHOLDS`, `countGraphemes`, `countId`, `countLevel`, `CountLevel`, `countLimit`, `countMilestone`, `CountMilestone`, `countReading`, `countWords`, `crossedMark`, `deadlineTime`, `DEFAULT_MIN_RECORDING_MS`, `diffWords`, `DOUBLE_TAP_DISTANCE`, `DOUBLE_TAP_TIME`, `DRAG_SLOP`, `dragAxis`, `dragDown`, `draggedFilesRefused`, `FieldCount`, `FieldCountProps`, `firstDayOfWeek`, `FLICK_DISTANCE`, `FLICK_SPEED`, `focusOf`, `formatClock`, `galleryLayout`, `GalleryLayout`, `highlightCode`, `highlightedLanguages`, `holdsSound`, `HOTKEY_CONTROLS`, `HotkeyEvent`, `ImageViewerControl`, `ImageViewerControlContext`, `ImageViewerGroupContext`, `ImageViewerMember`, `ImageViewerOpenContext`, `insertAtCaret`, `isControlTarget`, `isDoubleTap`, `isDrag`, `isSameDay`, `isTypingTarget`, `ItemControl`, `keyAction`, `keyboardInset`, `KeyBox`, `KeyDirection`, `localeTag`, `matchesDate`, `matchHotkey`, `matchVoice`, `mayAnimate`, `mergeDescribedBy`, `ModifierKeyText`, `neighbourKey`, `PACKAGE_MANAGERS`, `packageCommand`, `PackageManager`, `panDelta`, `parseAddress`, `ParsedHotkey`, `parseHotkey`, `pickRecordingMimeType`, `PINCH_IN`, `PINCH_OUT`, `pinchIntent`, `pinchScale`, `playbackProblem`, `PlayerAction`, `preloadTargets`, `rampColors`, `RECENCY_LABELS`, `recencyGroupFor`, `RECORDER_MIME_TYPES`, `REDUCED_MOTION_QUERY`, `remainingMs`, `Rgba`, `scrollForFocus`, `scrollToKeep`, `segmentText`, `silenceAll`, `sliderDecimals`, `speechChunks`, `SPEEDS`, `stepScale`, `stepSpeed`, `SWIPE_DISTANCE`, `swipeStep`, `SyntaxToken`, `TextSegment`, `THEME_STORAGE_KEY`, `themeConfig`, `ThemeConfig`, `ThemeRoot`, `themeRuntime`, `ThemeWindow`, `toneOf`, `unbrokenSet`, `useProvidedLocale`, `useSidebarSide`, `useSlow`, `wheelIntent`, `wheelScale`, `wholeSeconds`, `ZOOM_STEP`, `ZoomIntent`, `zoomLimit`.
- **What left the index of `@fabrials/ai-ui`**: `ActivityIcon`, `agentActivities`, `AttachmentAction`, `attachmentCategory`, `AttachmentCategory`, `attachmentDetail`, `AttachmentState`, `Capabilities`, `clampProgress`, `codeFilename`, `ConversationMetrics`, `countSearches`, `createLimiter`, `DEFAULT_ATTACHMENT_LABELS`, `EMPTY_ATTACHMENTS`, `END_THRESHOLD`, `failureMessage`, `formatPercent`, `hasPreview`, `isUploading`, `Limiter`, `MigrationSelection`, `ProviderDescriptor`, `reasoningLabel`, `reduceAttachments`, `scrollButtonName`, `searchStepLabel`, `sourcePath`, `sourcesLabel`, `toAttachmentItems`, `toolCallLabel`, `toolPayload`, `ToolPayload`, `uploadErrorText`, `useCopyToClipboard`, `useWorkTime`.
- **What left the other addresses**: `csvNumber`, `detectDelimiter`, `formatNumber`, `isDateFormat`, `parseCsv`, `parseXml`, `serialToDate`, `unzip`, `XmlNode`.

## The patterns

Save them as `fabrials-0.14.txt` and run `rg -n -f fabrials-0.14.txt src`: a class or a custom property of 0.13 that nothing matches now.

```text
fui-accordion-aside
fui-accordion-chevron
fui-accordion-head
fui-accordion-icon
fui-accordion-title
fui-activity-dot
fui-agent-core
fui-agent-thinking-label
fui-agent-thinking-time
fui-app
fui-attachment-busy
fui-attachment-percent
fui-attachment-ring-fill
fui-attachment-ring-track
fui-badge-dot
fui-breadcrumb-slash
fui-bulk-actions-content
fui-bulk-actions-status
fui-button-size-icon
fui-button-size-icon-touch
fui-button-size-touch
fui-calendar-chevron
fui-chart-legend-only
fui-chart-legend-reset
fui-choice-feedback-body
fui-citation-card-meta
fui-citation-card-text
fui-clip-button-label
fui-code-block-action
fui-code-block-actions
fui-code-block-body
fui-code-block-filename
fui-code-block-language
fui-code-block-title
fui-code-panel-float
fui-code-panel-status
fui-code-tabs-language
fui-code-tabs-panel
fui-command-detail
fui-command-option
fui-command-options
fui-command-reason
fui-confirm-dialog-title
fui-conversation-empty-icon
fui-date-picker-icon
fui-date-picker-value
fui-dialog-footer-slot
fui-editable-message-error
fui-files
fui-generation-action
fui-generation-band
fui-generation-content
fui-generation-failed
fui-generation-field
fui-generation-image
fui-generation-page
fui-generation-progress
fui-generation-reading
fui-generation-refine
fui-generation-ripple
fui-generation-scan
fui-generation-video
fui-generation-words
fui-inline-confirm-acknowledgement
fui-inline-confirm-error
fui-item-control
fui-listbox-mono
fui-media-grid-caption-text
fui-moon
fui-multi-select-box
fui-multi-select-clear
fui-multi-select-footer
fui-multi-select-icon
fui-multi-select-item
fui-multi-select-list
fui-multi-select-name
fui-multi-select-popup
fui-nav-switcher
fui-nav-tabs
fui-pixel-spinner
fui-player-problem-inline
fui-player-rate
fui-progress-mark
fui-progress-marks
fui-progress-part
fui-progress-parts
fui-progress-rail
fui-progress-scan
fui-recorder-action
fui-recorder-actions
fui-recorder-clock
fui-recorder-dot
fui-recorder-fallback
fui-recorder-hint
fui-recorder-line
fui-recorder-live
fui-recorder-meter
fui-recorder-status
fui-repo
fui-scramble
fui-search-result-host
fui-search-result-meta
fui-search-result-path
fui-search-result-title
fui-search-step-badge
fui-search-step-chevron
fui-search-step-count
fui-search-step-icon
fui-search-step-kind
fui-search-step-main
fui-search-step-query
fui-search-step-rail
fui-search-step-sources
fui-search-step-stack
fui-search-step-text
fui-sidebar-account-chevron
fui-sidebar-account-identity-email
fui-sidebar-account-identity-name
fui-snippet-copy
fui-source-tally
fui-source-text
fui-sources-preview-item
fui-sparkline-hatched
fui-speed-toggle
fui-spreadsheet-corner
fui-spreadsheet-letters
fui-spreadsheet-tab
fui-starfield
fui-state-page-actions
fui-state-page-body
fui-state-page-description
fui-state-page-title
fui-status-popover
fui-step-controls-speed
fui-step-controls-speeds
fui-suggestion-chip-label
fui-task-list-bar
fui-task-mark-disc
fui-task-mark-icon
fui-task-mark-running
fui-task-mark-tick
fui-ticker-char
fui-ticker-glyph
fui-timeline-dot
fui-toast-icon
fui-token-variable
fui-tool-call-failure
fui-tool-call-mark
fui-viewer-next
fui-viewer-previous
fui-voice-dot
fui-voice-icon
fui-voice-timer
fui-working-light-bloom
--fui-accordion-pad
--fui-active
--fui-agent
--fui-alert
--fui-bevel
--fui-button-image
--fui-button-shadow
--fui-callout-edge
--fui-callout-tint
--fui-callout-tone
--fui-cell-gap
--fui-choice-edge
--fui-choice-gap
--fui-choice-ink
--fui-choice-surface
--fui-code-gutter
--fui-command-keys-width
--fui-command-list-max
--fui-conversation-scrollbar
--fui-countdown-figure
--fui-countdown-tone
--fui-dialog-footer-size
--fui-ease-exit
--fui-figure-ch
--fui-files-depth
--fui-generation-ripple
--fui-highlight
--fui-letter
--fui-light-angle
--fui-page-t
--fui-player-buffered
--fui-pressed
--fui-progress-mark-at
--fui-progress-part-rise
--fui-rating-ink
--fui-recorder-level
--fui-refine
--fui-reveal-gap
--fui-scan
--fui-shadow-overlay
--fui-shadow-well
--fui-sheen
--fui-shimmer
--fui-sidebar-active-shadow
--fui-space-24
--fui-spinner
--fui-star
--fui-switch-thumb
--fui-text-3xl
--fui-text-display-lg
--fui-ticker-delay
--fui-ticker-duration
--fui-voice-level
```
