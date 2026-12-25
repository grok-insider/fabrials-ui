# Notes for 0.14: what was left between the areas

## Migration

### Controls

- **Escape never empties a `Combobox`.** With its list closed the key used to take the value away and to stop there, so a dialog around the field stayed open with nothing chosen. Now it goes on to the dialog, and the value stays. The key that empties the field is `showClear`.
- **A button at work keeps its width when it has only words.** The spinner stands over them, as it stands over the icon of a button that has one, and the name stays for a screen reader. Words you change by hand while it works are now under the spinner: give them as `loadingLabel`, which is shown.

  ```tsx
  // before
  <Button loading={busy}>{busy ? "Saving…" : "Save"}</Button>
  // now
  <Button loading={busy} loadingLabel="Saving">Save</Button>
  ```

  To find them: `rg -U 'loading=\{(\w+)\}[^>]*>\s*\{\1 \?' -g '*.tsx' --pcre2`.
- **What opens over the page is not in the field it was opened from.** A popover, a dialog or the list of a `Combobox` inside a `Field` starts with no field around it, so its controls take no name, no error and no `disabled` from it. A `ComboboxTrigger` rendered as a `Button`, with the `ComboboxInput` inside the `ComboboxContent`, is the control that the field names.
- **`<FieldSet disabled>` turns off everything inside**, `Checkbox`, `Switch`, `RadioGroup`, `Slider`, `Select` and `ChoiceGroup` included: a product that also gave each of them `disabled` can stop. What stands in the `FieldLegend` stays on, as in HTML, so the switch that turns the rest on goes there. `FieldSet` and `FieldLegend` are client components now; a Server Component still writes them.

### Moving around

- **`NavTabs` keeps the current page in view** in a strip that does not fit, as `Tabs` does. A product that scrolled it by hand can delete that code.
- **A sidebar folded to icons marks the row that holds the current one.** The rows under it are not there, so nothing said where the person was.
- **A strip of tabs and a table that scroll sideways fade towards the side where there is more**, so a cut between two columns is not taken for the end. At the end, and where everything fits, nothing fades. It is CSS alone (a scroll timeline: Chrome and Edge 115, Safari 26); another browser shows the cut, as before.

## Catalogue

Done in this branch: `Button` (`loading`), `Combobox` (Escape), `FieldSet` (`disabled`), `NativeRadioGroup`.

## Requests

- `FieldSet disabled` and the checks, switches and radios (asked in `controls.md`): answered.
- x-tracker's `TabScroll` (`users/[id]/page.tsx`): `NavTabs` brings the current page into view and fades the edge that hides more. The product deletes it, with the rules on `data-fade`.
