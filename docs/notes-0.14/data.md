# Notes for 0.14: data and display

What changes for a product in the pieces that show data. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### Gone

- `ScrambleText`, `useScramble` and `scrambleFrame` are gone: render the text itself. `AgentThinking` and `ActivityDisclosure` still answer a new label, without code of yours: the words that are new fade in over 150 ms and the ones that were already there do not move. The class `fui-scramble-text` and the attribute `data-fui-scramble` go with them.
- `Readout` is gone: write its text where it was, with `font-variant-numeric: tabular-nums` when it is a figure. A number whose change matters is a `NumberTicker`, a time is `RelativeTime` or `LocalTime`. The count of `SourceTally` is plain text now, and the class `fui-readout` matches nothing.
- `Progress` loses `segments`, `onSegmentSelect` and `labels`, with the types `ProgressSegment`, `ProgressSegmentState` and `ProgressLabels`. A plan of known steps is `steps` with `value`, `max` and a `hint` that names the step: `<Progress label="Session" value={2} max={5} steps={5} showValue={false} hint="Reading" />`; `getAriaValueText` can still say "Step 3 of 5, Reading". A strip of keys is `StepControls` or a `ToggleGroup`. What nothing replaces: parts of different widths, and right, wrong and skipped told apart on the bar.
- `Progress variant="scan"` is gone: leave `value` out. A search is `<Progress aria-label="Searching" size="sm" />`, the same role and name, with the band that crosses the track while a total is not known.
- `Progress` loses `marks` and the type `ProgressMark`: say the threshold in `hint`, which is read with the bar. A level with limits is `Meter`, with `warnAt` and `dangerAt`; a value a person sets is `Slider`, which keeps its `marks`.

### Changed

- A state is a `StatusDot`. It gains `hollow` (paused, archived), `size="sm"` (11 px in the ink of its tone, for a dense row or a card's corner) and a public `--fui-status-color` for a colour that is data, set on the element itself. A soft `Badge` with a `dot` and no `render` keeps working, keeps `data-slot="badge"` and `.fui-badge`, and is drawn without a plate with that same mark; write `<StatusDot tone label>` in new code. `dot` stays on outline and solid tags, links and buttons.
- The mark of both is one element, `.fui-status-dot`, with `data-hollow` and `data-pulse` on it. The class `fui-badge-dot` is gone, and `data-pulse` is no longer on `.fui-status`.
- The baseline of a `Badge` and of a `StatusDot` is that of their words, with a mark or an icon before them or without: a nudge you gave one to line it up can go. The mark of a `StatusDot` whose words wrap stays on their first line.
- `badgeVariants` draws exactly what `Badge` draws: a tone is a tint, not a neutral plate with an edge, `accent` is a tone, and a solid one keeps its fill under the pointer.
- The dot of a solid `Badge` takes the ink of its text. It was the colour of the plate, and could not be seen.
- `Progress`: the first amount after an unknown one grows from the start of the track, in 240 ms; before, the bar began at 42 % and ran backwards. The segments of `steps` answer together (they queued for 40 ms each). A task whose `tone` is `success` or `danger` and that has no `value` holds its line still, because it is over; the root carries `data-working` while the light is on. Every rest (track, empty segment, ring) is `--fui-fill`. The line of an unknown amount is drawn by `.fui-progress-indicator[data-indeterminate]::before`: a rule of yours on the indicator itself moves there. A screen reader no longer hears "indeterminate progress" in English when the page is in another language.
- `Table`: the first column starts, and the last one ends, 20 px from the edge of the plate, on the line of the text in a `Card` or a `Stat` above it (it was 16). The name of a row, `<TableHead scope="row">` or `<th scope="row">` in the body or the foot, reads as the cell beside it; it had the small muted voice of a column head, and did not wrap. `numeric` keeps a number on one line: a `whitespace-nowrap` of yours on those cells can go. One hairline separates two rows, the head and the foot included.
- `Table` is a named region with a tab stop only while it overflows; one that fits adds no landmark to the page. So that its name is not lost, `regionLabel` also names the table when it has no `aria-label`. A test that finds a table by its region finds it by `getByRole("table", { name })`.
- A page with an `ActivityStrip` or a `SeriesChart` ends where its content does: the table behind them took the height of all its rows.
- `NumberTicker` puts the number in the page as text: `<span class="fui-ticker">48,210</span>` at rest, with no columns and no second, hidden copy (before, 63 elements for five digits). It is selected, copied and found by the browser's search, and a test reads it with `textContent`. While the value changes, only the digits that are different turn, in an `aria-hidden` row over the text that goes when the last one arrives. The classes `fui-ticker-char` and `fui-ticker-glyph` are gone, and there is no `.fui-sr-only` inside it.
- `NumberTicker` reads left to right on every page. In a right-to-left one it drew 48,210 as 012,84. The space of ` kg` in `suffix` is kept, and the foot of the digits is no longer cut where the line is taller than 1.1. A count-up (`rollIn`) that waits to be seen shows the number, and not zeros, with reduced motion, in forced colours, on paper and without scripts.
- `StatGroup` shows two figures in a row on a phone: a cell is 9.5rem at least, and it was 12. In a group a figure is as large as its cell allows, from 40 px down to 20, the figures of a row are of one size, and none breaks in two; one given as an element (a `NumberTicker`) counts as eight digits. `unit` has the face and the ink of the figure at half its size. The small lines and the rulers of a row stand on one line, whatever the length of the notes over them. A grid of your own that only made two columns can go.
- `Stat` says the direction of its `trend` to a screen reader, "Up" or "Down" before the change; the arrow alone said nothing. The words are `labels`, or the scope `stat` of a `LabelsProvider` (new type `StatLabels`). A test that reads the text of a change finds "Up +3.1%". A flat trend adds no word: its own text says it ("No change", "0%").
- `Meter` cuts its track at a threshold only when you give that threshold, so each cut is a limit of yours; the tones still begin at 75 and 90. The empty track is `--fui-fill` and the fill ends round, as in `Progress`.
- `Meter variant="ruler"` (and `Stat meter`) is two paths instead of a rectangle for each tick: every tick is one pixel wide at any width, the ink and the mark move together, and right to left it fills from the right. `.fui-meter-tick` and `.fui-meter-tick-on` are now the scale and its inked copy, `.fui-meter-mark` the box whose end is the mark, and their colour is `stroke` and `border-color`, not `fill`. Its label is 13 px, as a bar's.
- `Sparkline` draws the readings there are: one that is not a number is left out (it was drawn as a zero), values that do not change run along the middle (they lay on the floor, which reads as nothing), and with fewer than two there is no picture.
- `Item`: the open row (`current`) is filled, and a ticked one (`selected`, or a checked box in its `ItemCheck`) is tinted. Both were one blue fill, with a bar on the first. In forced colours the open row has a bar at its start. A rule of yours on `.fui-item[data-current]::before` matches nothing now.
- `Item`: a hairline stands between two rows, so the last row of an `ItemGroup` has none below it; `bordered` closes both ends of the list, as before. The text of a row starts 20 px in, on the line of a card or a table (it was 16; `sm` is still 12). Straight inside a `CardContent` the rows run from edge to edge of the card, with their text on the card's line: the negative margin you gave the list can go.
- `ItemActions`: a button no longer makes its row taller; plain text in it is 12 px and muted. In a list narrower than 24rem one control (a switch, a button) keeps the end of its row, and only several go under the text, on the line of the text; the rule that kept a switch on its row in a narrow list can go. `ItemHeader` and `ItemFooter` are 12 px and muted too, with the title in full ink. A link straight in `ItemTitle` has the ink of the title.
- `ItemUnread` is the square of a `StatusDot`, in ink (it was a circle of 7 px). In an `ItemTitle` it hangs in the margin of the row, so the titles of read and unread rows start on one line: a `gap` or a `display: flex` for it can go. Elsewhere it stays where you put it.
- `ListBox`: an option is drawn by the rules of `Item`. The one choice is `data-current`, several are `data-selected`; a single choice no longer carries both. The line above the list and the class `fui-listbox-mono` are gone, and an option with plain text has the padding of a row also when the list is not virtual.
- `ListBox`, `VirtualList` and `Spreadsheet` render when the rows or columns on screen change, not at every step of a scroll. Page Up and Page Down move by what the list shows; one that was not virtual moved by thirteen rows whatever its height. A row of an `Item` list is 45 px with its hairline: say so in `estimateSize` and the rows are not measured twice.
- `Card interactive` changes tone under the pointer, in 100 ms, and stays where it is; it rose a pixel. `CardAction` stands on the first line of the title however long the title is, on its baseline, and adds no height to the header (a button did). Its plain text is 14 px, and a link in it that has no class looks like a `fui-link`; it had the blue of the browser.
- `SuggestionCard`: the tone of an interactive card under the pointer, one step more while it is pressed, and an icon that keeps its colour. Its text starts 16 px in (it was 14).
- `Timeline`: an event is a 6 px mark on the rail, in its tone. An `icon` is drawn as it is, 16 px, without the tinted box of 28 px it had, and a face (`Avatar` of size `xs`, or an `img` of 20 px) stands in the same place. The rail runs through every mark and has no loose end. The text of an event is 14/20 and starts 36 px from the edge of the list (it was 48). A button in `actions` no longer pushes the title below its mark. Straight inside a `CardContent` the feed stands on the line of the card. The class `fui-timeline-dot` is gone.
- `TimelineItem fresh` fades in and keeps a tint for a moment, and both end in nothing. With reduced motion there was a tint that stayed for good; now the event is one like the others from the start, so say what is new in words when that matters ("3 new").

## Design

- Components › Collections: `Progress` has no `segments` and no `marks`; `steps` is the plan of a task.
- Components › Data: drop `Readout` from the list.
- Components › Collections: `Badge` is a fact; Components › Data: `StatusDot` (`hollow`, `size="sm"`, `pulse`) is a state.
- Layout, "Tables scroll inside their labelled region": add "which is a region, and a tab stop, only while they overflow". Text in plates that stand one under the other starts on one line, 20 px in: card, stat, table.
- Figures and technical drawings, the row of the ruler: "Forty ticks, or as many as `ticks` says, taller every 5 and 10; inked up to the value, one Stormlight mark at the value. Leave it out where it would always be full: a total is not a share".
- Motion, "An amount changes": "The fill moves to the new amount; the ink of a ruler and its mark move together".
- Components › Data: "Sparkline (a line over a flat area)", "Meter (`variant="ruler"`; a cut where the host says that a limit begins)"; `StatGroup`: two in a row on a phone, figures of one size.

## Catalogue

- Docs routes that disappear: `/docs/scramble-text`, `/docs/readout`.

## Skill

- `references/layout.md`, the recipe of a session (`<Progress segments={steps} label="Session" />` and the sentence under it): `<Progress label="Session" value={done} max={steps.length} steps={steps.length} showValue={false} hint={steps[done].label} />`, and "`Progress steps` fills one segment for each step that is done; `hint` names the current one."
- `references/components.md`: delete the rows of `ScrambleText`, `useScramble` and of `Readout`.
- `references/components.md`, "A status": "`StatusDot` (a mark and a word); `Badge` for a fact". The row of `Badge` starts "A short fact as a 2 px tag" and says of `dot`: "`dot` (`"hollow"` for something archived) on an outline or solid tag, a link or a button; a state on its own is a `StatusDot`"; `--fui-badge-solid` colours the dot and the tint of a tag that takes the pointer. The row of `StatusDot`: "A state as a mark and a word; `hollow` when nothing happens, `size="sm"` at the end of a dense row or in a card's corner, `pulse` only while something is live, `--fui-status-color` for a colour that is data". The example `<Badge tone="success" dot>Synced</Badge>` is `<StatusDot size="sm" tone="success" label="Synced" />`.
- `references/components.md`, the row of `Progress`, its last two sentences ("`segments` is the bar of a plan…" and "One bar uses one ladder…") go; what is left ends at "pass `locale` with the page's language", with "`steps` for a task of known steps (its plan: `hint` names the current one)". The row of `SourceTally` says "`Progress` without a value under a search field while results load".
- `references/components.md`, the row of `Table`: "`aria-label` names the table; `<TableHead scope="row">` names a row and reads as a cell; `numeric` lines figures up on the end edge and keeps each on one line; the plate is a region with a tab stop only while it overflows".
- `references/components.md`, the row of `NumberTicker`: "A total that is there at first paint, as text, and whose changed digits roll in 240 ms (`rollIn` counts it up once from zero, for a page's one moment); jumps under reduced motion".
- `references/components.md`, the row of `Stat`, `StatGroup`: "A figure (40 px condensed, smaller in a narrow group) with `unit`, `delta`, `trend` (an arrow, and a word for a screen reader), …, `meter={{ value, max, label }}` (a ruler under a figure that is a share or a level, never under a total)"; it says "label in mono" today. The row of `Meter`: "turns to warning at 75 % and to danger at 90 %; `warnAt` and `dangerAt` move them and cut the track there".
- `references/components.md`, the row of `Item`: "Records as rows: one stretched target, controls above it, a fill for the open record and a tint for a ticked one, the focus ring inside the row; in a narrow list a lone control keeps the end of its row and several go under the text; straight in a `CardContent` the rows run from edge to edge". The row of `ListBox` adds: "one choice is filled, several are tinted".
- `references/components.md`, the row of `Card`: "`CardAction` ends the first line of the title (a key, a tag, a link); `CardCaption` is a caption of 12 px at its foot", without "mono". The row of `Timeline`: "An event feed, newest first: a mark in the tone of the event, or its `icon`, on a rail; `fresh` tints a new item once".
- `references/style-rules.md`, what is round by nature: take the timeline dots out; the mark of an event is the square of a state.

## Third party

- `packages/ui/src/number-ticker.tsx` is written anew: its props and the idea still come from the number ticker of Spectrum UI (Apache-2.0), and the notice stays at its head. The row in `THIRD_PARTY.md` stays true.

## Requests

- Radiant, "`Progress` has equal steps only: no weighted segments with their own state, no mark on the track": closed, the screens that asked for it left Radiant on 2026-11-23 (8db6bff). If they come back, so does the request.
- 0.12 audit, "A `done` and a `correct` segment of `Progress` are both a solid fill": closed, the segments are gone.

## Tokens
