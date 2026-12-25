# Notes for 0.14: charts, dates, sheets and carousels

What changes for a product in `SeriesChart` and its legend, `Calendar` and its two pickers, `Spreadsheet` with its reader, and `Carousel`.

## Migration

### Gone

- **`recharts` is no longer a dependency of `@fabrials/ui`.** `SeriesChart` draws itself: it is 7 KB of JavaScript in gzip where it was 109, and ninety days of three series are drawn in about 5 ms where they took about 20. It is written as before. A product that draws charts of its own with `recharts` lists it in its own `package.json`. No `.recharts-*` class is left in our chart: the plot, with its name, its focus and its ring, is `.fui-chart-frame`, and the drawing inside it `.fui-chart-plot`.
- **The pattern `dither`**: `texture` of `SeriesChart` and `pattern="dither"` of `Swatch` and `LegendItem`. Delete the prop. In forced colours the stroke of each series has a rhythm of its own. On a chart that will be printed in grey, `dashed` tells one line from another; bars have nothing in place of the pattern.
- **The keys "Only" and "Show all" of a legend**, with `.fui-chart-legend-only` and `.fui-chart-legend-reset`: the key of a series does both, as the next section says. Their words (`hide`, `show`, `showOnly`, `only`, `showAll` of the scope `chart`, and `labels` of `LegendItem`) still type-check, are deprecated and are not read.

### `SeriesChart`

- **The legend is over the plot, and has one key for each series.** A press shows that series by itself, and a second one brings the others back. With Ctrl, ⌘, Alt or Shift a press takes off just that one, or puts it back. A key is named by its series, and `aria-pressed` says whether it is on the chart: a test that looked for "Hide Requests" looks for `getByRole("button", { name: "Requests", pressed: true })`. The keys of a chart are a group with the name of its `caption`. The key of a line is a rule, and the key of a dashed line a dashed one.
- **A value that is not there is a gap.** `null`, a field that is missing and what is not a number interrupt the line, leave the place of the bar empty, and are a dash in the table. The line went on over them, and the table said 0. A 0 is a value: the tip says it, and it used to leave it out.
- **A line is straight between two values** (`lineType="linear"`, new and the default). The curve of before is `lineType="monotone"`. With `step` every value is a level as wide as its place on the axis, the last one too, which had no width.
- **Numbers are grouped** where the chart has neither `yFormat` nor a language: "12,840", and it was "12840".
- **The axis is as wide as its longest number.** It was 72 px for every chart, which cut a long amount and left a hole before a short one. The name of the last point is always written, and whole.
- **The tip** has a total only when the bars are stacked, says the names in grey and the numbers in ink, and is 8rem wide at least (it was 12).
- **Long names and a larger text have their room.** A name that does not fit in the legend or in the tip goes on in another line, and where the reader has made the text larger the plot gives way to its numbers and names.
- **With the keyboard**, Left and Right go from point to point as before; Home and End go to the first and the last, and Escape puts the tip away.
- **With no rows** the chart says so, in `labels.empty` ("No data to show."); it drew an empty frame. `headingLevel` is the level of that line, which is a heading. A `StatePanel` of yours in its place can go.
- **Every prop of a `div`** goes to the root (`id`, `style`, `data-*`), and to the element of `Swatch` and `LegendItem`.
- A bar is 28 px wide at most (it was 48), and the smallest part of a stack is still a line of 1 px. A `ColorRamp` has no line round its colours, and a screen reader hears its range once.

`formatCount` writes three figures of a number under a thousandth, "0.000014", where it wrote "0".

### `Calendar`

- **A range is one plate under its days**, from the first to the last, over the ends of the weeks. While its second end is looked for it is lighter, and follows the pointer or the arrows. In the markup it is `data-in-range` on the cells: `data-range-start`, `data-range-middle` and `data-range-end` are gone from the days.
- **Today is a dot** in the ink of its number. It was a blue tick, which looked like a choice.
- **With several months the days around each one are not drawn.** They were there twice. `showOutsideDays` brings them back; with one month nothing changes.
- **Choosing a day of the month before or after** takes the focus along to its month. It was lost.
- **A key of the header that reaches the last month** goes off and keeps the focus, so the arrows and Tab go on from it. It was lost there too.
- **The month is the Gregorian one in every language.** In Persian the name and the numbers were those of the Persian calendar, in the weeks of a Gregorian month. In Japanese, Chinese and Korean a day is its number, "12", without the word for day.
- **Alt, Ctrl and ⌘ with an arrow** are the browser's: back, forward, the start of a line.
- **On touch a day is 44 px**, and in a card with less room than seven of them the days give way. They stuck out of it.
- **A `Date` that is not one**, such as `new Date("")`, is no date, here and in the two pickers. It threw.

### `DatePicker` and `DateRangePicker`

- **They are fields like the others.** `size` is `sm`, `default` or `lg` (32, 40 and 44 px), and inside a `Field` they need nothing: the label, the description, the error, `required` and `disabled` come from it, as they do from a `FieldSet disabled`. An `id`, an `aria-describedby` or an `aria-invalid` that you passed for that can go.

  ```tsx
  <Field label="Trip" error={error} required>
    <DateRangePicker name="trip" clearable />
  </Field>
  ```

- **The trigger is a `combobox`**, and it was a button, so a screen reader says the label and the date; with a label it only said the label. A test finds it with `getByRole("combobox", { name })`. Click, Enter, Space and the down arrow open it.
- **The calendar's icon is at the end**, where a select has its chevron, and the key that clears the date takes its place. `.fui-date-picker-icon` and `.fui-date-picker-value` are gone. The trigger is a `.fui-select-trigger` with `data-placeholder` while nothing is chosen; `data-empty`, `data-disabled` and `data-invalid` left the wrapper.
- **`required`** says that a date is needed. The value is in a hidden input, which a browser does not check: the form does, when it is sent.
- **A picker that is off posts nothing**, as any control that is off.
- Every other prop goes to the trigger. `className` still goes to the field around it.
- On a narrow screen a range shows one month. `numberOfMonths` decides on every screen, as before.

### `Spreadsheet`

- **A long sheet no longer breaks the page.** At 130,000 rows it threw "Maximum call stack size exceeded".
- **A row that was on screen is not drawn again** while the sheet is scrolled. A step of 4 px takes about a fifth of the script it took.
- **Merged cells are whole.** A block that crosses a frozen edge is seen on both sides of it, one that began above the screen is still there, one that goes on past the last value is not cut, and a press anywhere in it chooses it.
- **A hidden column is not drawn**, and the arrows pass over it.
- **Frozen panes give way in a narrow window**: they keep two thirds of it at most, so there is always something to scroll.
- **The sheet grows with the reader's text.** `rowHeight`, `columnWidth` and the widths of the file are px where the root is 16 px, and are as much larger as it is.
- **The tab of the sheet on show is in view**, however many there are.
- **Right to left** the sheet starts at the right, with its letters and its row numbers.
- **A copy says so**: "C3 copied", for a moment, on the screen too. An empty cell copies nothing, and what was in the clipboard stays.
- **A sheet with nothing in it is a sentence**, not a grid with a tab stop. So is one with all its columns hidden.
- A scroll that reaches the end of the sheet goes on in the page. Alt, Ctrl and ⌘ with an arrow are the browser's.
- `onSheetChange` is called when the sheet changes, and no longer for a press on the one on show.
- The formula of a cell is its description for a screen reader.
- The tabs are those of `Tabs` (`.fui-tab`). `.fui-spreadsheet-tab`, `-corner`, `-letters`, `data-frozen` and `data-merged` are gone, with the properties `--fui-spreadsheet-row` and `--fui-spreadsheet-pinned`.

### `readSpreadsheet` and `readXlsx`

- **The page answers while a file is read.** The reader gives the thread back every 30 ms. A workbook of 100,000 cells takes 0.4 s; it took 2, with the page still all the while.
- `maxCells` also cuts a CSV, and the merged cells of a sheet that was cut are read.
- A workbook with a number too large to be a date in a cell formatted as one opens, and shows the number. It was refused.
- A length of time (`[h]:mm`, `mm:ss`) is one: a day and a half reads "36:00:00", and it read "12:00:00 PM".
- `Worksheet` has `truncated`, which the reader already set. A cast to reach it can go.

### `Carousel`

- **It has room for its own keys.** They stood 3rem outside the region, over whatever was there. They are inside it now, 8 px from the slides: 32 px, `ghost`, and 44 px on touch. The padding or the margin you put round a carousel for them can go. A key that you place yourself with `absolute` still lies over the slides, and `variant="outline"` brings the edge back.
- **Any other child of the region has a row of its own**, over the slides or under them as it is written: the dots, or "3 of 7".
- **What a key does is there at once.** For a pointer the slides travel, in about 0.3 s; they took a whole second to come to rest. `opts.duration` still decides, and with reduced motion nothing travels.
- **Its words are labels.** `role` ("carousel") and `slideRole` ("slide") are new, and all of them can be set once, in the scope `carousel` of `LabelsProvider`.
- **What `useCarousel()` returns** is the same object until something in it changes. `plugins` and `setApi` are not in it: they are props of the carousel.

### What each product can do

- **web**: `plan-value-chart.tsx` draws with `recharts` itself, and `web/package.json` lists it: nothing to do. In `plan-cost-over-time.tsx` a plan with no reading in a week has no line in that week; it had one from the week before to the week after.
- **AI Relay**: in `frontend/src/app/globals.css` (738 to 754), `.fui-chart-legend-only` and `.fui-chart-legend-reset` match nothing. Leave out the `padding-inline` of the last rule: the first swatch stands on the edge of the plot with the padding of ours, and 2 px before it with that one.
- **X Tracker**: `src/components/charts.tsx` reaches into the drawing by its `.recharts-*` classes to give it a ring, a name and room for long amounts. All three are the chart's own now: `FOCUS_RING`, `LONG_AXIS_LABELS`, `chartLabel`, `labelCharts` and the observer that calls it can go. So can their tests in `tests/r2-s8-costs.test.tsx`: the one on the axis of 72 px and the group on the focused chart. A day with no count of followers is a gap.
- **X Wrapped** and **subsidized** list `recharts` in `package.json` and import it nowhere: it can go. The rule for `.fui-chart > table.fui-sr-only` in `subsidized/app/globals.css` (151 to 159) held a table that made the page longer. It no longer does.

## Design

- **Optional illustration and data patterns**, the bullet "Data patterns" ("`SeriesChart` uses solid series by default. Choose `texture="dither"`…") goes. In its place, after the paragraph on `--chart-1` to `-6` in Colour: "A chart is drawn in its colours, with a legend over it and a caption that names it. Where there are no colours each series has a stroke of its own. What has no value is a gap, never a 0."
- **Motion**, the vocabulary, a row after "A choice in a group": "A slide is turned | The row goes to the next one in 0.3 s, for a pointer | `Carousel`". In the row "A finger drags", add `Carousel`.
- **Components**, Controls: "Calendar, DatePicker and DateRangePicker (`size`, and a `Field` names them)".
- **Components**, Data: "SeriesChart (bars or lines, drawn here; with `ChartLegend`, `LegendItem`, `Swatch`, `ColorRamp`)".

## Catalogue

Written again, a row for each prop: `series-chart`, `chart-legend`, `calendar`, `date-picker`, `spreadsheet` and `carousel`, which now has `opts`, `plugins`, `setApi` and `useCarousel()`. No route is new and none disappears. The plates of the examples of `Spreadsheet` and of the drop overlay lost their edge.

## Skill

`references/components.md`:

- `:58`: "`DatePicker`, `DateRangePicker` in a `Field` (`name` posts `yyyy-mm-dd`)".
- `:114`, `Calendar`: "A six-week grid with react-day-picker's prop names; arrows, Home, End and Page keys. The chosen day is a Stormlight key, a range is one plate between its two ends, and today has a dot".
- `:115`, `DatePicker`, `DateRangePicker` (`value`, `onValueChange`, `disabledDates`, `format`, `name`, `size`, `clearable`): "A field that opens a calendar, with the heights of the other controls. Inside a `Field` it needs nothing. `toISODate` and `parseISODate` convert local days".
- `:177`, `Spreadsheet`: "A read-only workbook: letters and row numbers that stay in view, frozen panes, merged cells, the bar with the address, sheet tabs. Only the cells on screen are drawn, and a file is read in the browser without holding the page".
- `:232`, `Carousel`: "A sideways list of peers such as citations. Its keys stand inside the region, beside the slides, so it needs no margin of yours. It is a tab stop…", and the rest stays. After "from a field inside a slide": "what a key does is there at once, and a slide travels for a pointer".
- `:239`, `SeriesChart`: "Bars or lines, with a legend over them and a table for a screen reader. `caption` names the plot. A value that is `null` is a gap: do not write 0 for what was not measured. `lineType` is straight, `monotone` or `step`. Tab to it and read each point with the arrows. `labels` (`chart`) and `locale` write words and numbers. There are six colours, the last one grey: put what is left over in one series, "Other". `ChartLegend`, `LegendItem` and `Swatch` are for a chart of your own".
- `:240`, `ChartLegend`, `LegendItem`, `Swatch`: "The legend of a chart you draw yourself, to read or to press: `LegendItem` takes `label`, `color`, `pattern` (`solid`, `line` or `dashed`) and, when it is pressed, `onOnly` (a press: this one by itself, or all again) and `onToggle` (a press with a modifier key, or every press when there is no `onOnly`)"; the sentence on `ColorRamp` stays.

## Third party

- `recharts` is out of `packages/ui/package.json` already. Nothing in `packages/`, `stories/` or `apps/site` imports it. `embla-carousel-react` stays.
- `docs/provenance.md`: the row of `chart.tsx` is "Fabrials", and "`motion` and `recharts` were added for the ticker and the series chart" goes. The row of `carousel.tsx` stays.

## Requests

- "The last tick of a chart's x axis loses about 2 px at 390 px in a 358 px frame": closed. The last name is always whole.
- "Move `recharts`, `embla-carousel-react`, `cmdk` and `react-resizable-panels` to optional peers or subpaths": `recharts` is gone.
- "`DatePicker` and `DateRangePicker` have no `size`" (`controls.md`): closed.
- New: a date picker that is read only. A `Select` and a `Combobox` can be, since *controls*, and a picker cannot.
- "More chart kinds": open. A new kind is a function that places its values (`chart-logic.ts`) and one path.
- For who asks whether a native scroller could replace Embla: not without losing props. `opts`, `plugins`, `setApi` and what `useCarousel().api` returns are Embla's own types, so `loop`, `dragFree`, `duration`, the plugins and dragging with a mouse would go. It would save about 7 of the 13 KB in gzip.

## Tokens

None needed and none freed. The palette is the one that the validator asked for, on the plate and on the page of both themes: `--chart-2` of the light theme, `--chart-3` of the dark one and both of `--chart-6` were set to it. Every check passes on the four surfaces but one, which does not apply: the sixth has no hue, because it is for what is left over.

## After the merge

- **Pictures.** New: `charts-*` (six) and `date-range-picker-*` in six sizes, in place of `date-range-picker-light` and `-dark`, which go. Every picture with a chart, a legend, a calendar, a date picker, a sheet or a carousel changes, and so do those of a drop overlay in the site's examples.
- **Generated files.** Two are stale until `bun run registry:build`: `apps/site/lib/demo-code.generated.ts`, and `apps/site/public/r/init.json`, which has two of the colours of before.
- **index** (the exports that leave at the end of the release). Read by no product and by nothing here outside their own module and its tests: `rampColors`, `COLOR_RAMP_LABELS`; `isSameDay`, `matchesDate`, `firstDayOfWeek` (`toISODate`, `parseISODate`, `DateMatcher` and `DateRange` stay); `columnName`, `cellAddress`, `parseAddress`, `asCell`, `cellText`, `cellKind` (the types stay); and from `@fabrials/ui/spreadsheet`, `parseXml`, `XmlNode`, `unzip`, `isDateFormat`, `formatNumber`, `serialToDate`, `detectDelimiter`, `csvNumber` and `parseCsv`. The catalogue lists `rampColors`, `COLOR_RAMP_LABELS`, `cellText`, `cellAddress` and `columnName`, and its lines go with them.
- **With *media***, which puts `reduced-motion.ts` and `use-media-query.ts` into `device.ts`: `carousel.tsx` takes `useReducedMotion` from there, and `calendar.tsx` takes `useIsMobile`. Git joins the second without a conflict, and then it does not build.
- **`Carousel` in a subpath.** `labels.tsx` takes the type of its words from `carousel-logic.ts`, which does not import Embla, so the types of the root need nothing from it when the carousel leaves.
