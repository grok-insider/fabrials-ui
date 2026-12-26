# Fabrials design system

Fabrials UI 0.14 is the shared interface of the Fabrials products and the registry at ui.fabrials.com. Share visual roles, interaction and accessibility; choose the composition for the job. Code is the source of truth for values (`packages/ui/src/tokens.css`). Explicit product decisions in a product’s `DESIGN.md` win.

## Principles

1. **One interaction colour.** Stormlight blue marks what you can act on and where the keyboard is: focus, links, checked controls. The data palette and the working light have their own roles.
2. **Light has a cause.** The one light in the system is the filament: warm, on the thing that is working, and out when the work ends. At rest nothing moves and nothing is drawn.
3. **Group by space, then by tone.** Space comes first. A plate groups a region by being one step away from the page; one hairline separates peers. Never nest panels to fill space.
4. **One sign per state.** The current row has a fill. The pressed key has a deeper one. Not a fill, a bar, a heavier weight and a shadow at once.
5. **Say what happened.** A stale value is not a fresh one; a configured connection is not a reachable one. Errors say what went wrong and what to do; empty states invite the next action.
6. **Accessible by default.** Every control has a name, a visible focus and a keyboard path. Colour always travels with text or a symbol.
7. **Small pieces, owned by the host.** Shared components present; products own routing, requests, authentication and storage. One piece does one job: when two pieces look alike, one of them goes.
8. **Lead with the subject.** A person should recognise what this page is for before reading the brand. Start with the piece of work they came to see or change.
9. **Synthetic data in public.** Stories, docs and previews never show real mail, credentials or account records.

## Colour

Carbon and paper are neutral. The samples are the web tokens rounded to the nearest byte: use the tokens, not the samples, and look at the real pair of ink and surface, selected and hovered too.

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `--background` | `#fbfbfb` | `#050505` |
| Plate, sidebar | `--card`, `--sidebar` | `#f4f4f4` | `#111111`, `#0a0a0a` |
| Field: what a person fills in | `--fui-field` | `#ffffff` | `#0a0a0a` |
| What floats | `--popover` | `#ffffff` | `#181818` |
| Fill of a control, under a pointer, held | `--fui-fill`, `-hover`, `-press` | ink at 6, 10 and 15 % | ink at 9, 14 and 20 % |
| The chosen part of a track | `--fui-segment` | `#ffffff` | `#333333` |
| A solid neutral surface | `--accent`, `--muted`, `--secondary` | `#e8e8e8` | `#202020` |
| Band inside a plate (a table head), and code on a plate | `--fui-surface-inset` | ink at 3.5 % on the plate | the same |
| Hairline between peers | `--fui-separator` | black at 9 % | white at 8 % |
| Edge of what floats | `--border` | black at 12 % | white at 10 % |
| Edge of a field or an outline button | `--fui-control-border` | black at 20 % | white at 16 % |
| Edge that has to carry the control | `--fui-control-border-strong` | `#808080` | `#6c6c6c` |
| Ink | `--foreground`, `--primary` | `#090909` | `#f0f0f0` |
| Secondary ink | `--muted-foreground` | `#585858` | `#989898` |
| Stormlight, as ink and as a fill | `--brand-ink`, `--brand` | `#2359b3`, `#2963c4` | `#98c7ff`, `#8fb8f5` |
| Filament, as light and as ink | `--fui-light-1` to `-3`, `--fui-light-ink` | ember `#9b4805` | amber `#f0b871` to white heat |

- **A colour is written once**, `light-dark(light, dark)`, in `tokens.css`. A theme scope inside a page (`class="dark"` on a viewer) changes the scheme and every token follows.
- **Primary actions are ink**: ink on paper in light mode, paper on ink in dark. Stormlight fills a button only when one action must stand out (`variant="accent"`). Red fills a button only where the next click destroys something; the button that opens the question is an outline.
- **Colour follows meaning.** There is no percentage quota. Leave unused roles out. Do not turn healthy records blue or add a chart for visual balance.
- `--fui-success-ink`, `--fui-warning-ink` and `--fui-danger-ink` are for status words with an icon or a marker; `--success`, `--warning` and `--destructive` are fills. `--chart-1` to `-6` tell series apart and none of them reads as a state; keep the labels.
- **A chart is drawn in its colours**, with its legend over it and a caption that names it. Where there are no colours each series has a stroke of its own. What has no value is a gap, never a 0.
- A tint is a tone at `--fui-tint-strength` (10 %), a tag at `--fui-tint-strong` (16 %), its edge at `--fui-tint-edge` (28 %), the same in both themes.
- **Filament is not Stormlight and not a warning.** Blue says "you can act here", the warning tone says "look at this", the filament says "this is working now". It belongs to `WorkingLight`, `AgentMark`, `ShimmerText tone="light"`, the caret of an answer and a live signal, never to a brand or a decoration.
- **The edge of a field is quiet** (about 1.5 to 1 against the plate) because the field is also a different tone, has a label and answers the pointer with the strong edge. A check box, a radio and a switch have nothing but their edge, so theirs is always the strong one (above 3 to 1), and so is every field when the reader asks for more contrast (`prefers-contrast: more`).
- **Other people's marks are theirs.** A provider's mark (`ProviderIcon`) and a language's logo (`LanguageIcon`) are third-party marks, drawn small beside their name. A language's logo keeps its owner's colour; one too dark for the dark theme takes the text's ink there.
- Body and control text meet WCAG AA on every surface in both themes.

### Product identity

Use the product name. `ProductLockup` renders text alone by default. Supply `mark` only for an existing product logo or meaningful artwork; avoid a repeated symbol in lists or a badge standing in for a logo.

## Typography

The IBM Plex superfamily, served locally by `fonts.css` in Latin, Latin Extended, Cyrillic and Vietnamese subsets (Sans also Greek; Condensed has no Cyrillic, so a Russian headline is drawn in Sans), each face limited by `unicode-range` so a page only downloads what it uses.

| Role | Face | Use |
| --- | --- | --- |
| Display | Plex Sans Condensed 600 (`--fui-font-display`) | Hero headlines (40 to 96 px, line height 0.94 to 0.98), page titles (32 px in apps, `--fui-text-page`), marketing section titles (28 to 30 px), figures (40 px, `--fui-text-figure`), the wordmark |
| Interface | Plex Sans 14 px | Body and controls; 13 px in small controls (`--fui-text-control`), 12 px for metadata, 16 px for subsections |
| Label | Plex Sans 12 px (`--fui-font-label`, `--fui-text-label`) | Table heads, tags, counts, axes, legends, keys, the caption of a figure |
| Code | Plex Mono 13 px | Code, commands, addresses, identifiers, API keys, file paths, one-time codes |
| Editorial | Plex Serif | Quotations only |

**Mono means "copy this exactly".** Dates, amounts, percentages, durations and columns of numbers are Plex Sans, whose figures are tabular already. A word in mono for texture is the mark of a generated page.

Headings wrap with `text-wrap: balance`. Copy is sentence case; no tracked uppercase eyebrows, no single word in a headline set in another colour, no arrows appended to link or button text. Arrows that show a direction (a pager's Previous and Next, a disclosure) are fine. Do not lower the contrast of essential text to make hierarchy, and do not make a word heavier to say it is selected.

## Space, density and shape

- Spacing follows a 4 px grid (`--fui-space-*`).
- **Three heights.** Controls are 40 px (`--fui-control-height`), small 32, large 44, and every field takes the same `size`, so a row of a select, an input and a button lines up. `xs` (28) is for a key inside another control. `data-density="compact"` tightens them to 32, 28 and 44 as a composition choice, not a stored preference. Narrow screens and coarse pointers keep 44 px targets.
- **Corners.** Keys and tags 2 px (`--fui-radius-xs`); chips and plates 4 px (`--fui-radius-sm`, `--fui-radius-plate`); controls and menus 6 px (`--fui-radius-md`); dialogs and sheets 8 px (`--fui-radius-2xl`). Round by nature: avatars, switches, the tracks of progress and sliders, and the live pill with the key at its end.
- **Plates.** A `Card` is a tonal group, with no perimeter border and no shadow. An interactive card changes fill on hover. Use a hairline grid for parallel specimens, one divider for a split, plain space for unrelated sections.
- **Tags.** `Badge` is a short fact. A state with a marker is a `StatusDot`: a small square beside the word, straight on the surface.
- **Things on a row share a line.** Text aligns on its baseline, icons centre on the cap height of their first line, and the end column of a list is one column. Where there is no room for both, what ends a row goes under its words before it takes theirs. Text in plates that stand one under the other starts on one line, 20 px in: a card, a stat, a table, a row of a list.

## Surface and finish

The finish is flat. A surface is one tone, an edge is one line, and depth is the step between two tones. Nothing on a page carries a gradient, a bevel, a gloss, an inner shadow or a shadow at rest: those are what a generated interface looks like, and they fight the content.

| Piece | How it stands out |
| --- | --- |
| Plate | One tone from the page |
| Field | A well: lighter than the plate in light, darker in dark, and a quiet edge |
| Button | Ink (primary), a neutral fill (secondary), an edge (outline), nothing until the pointer comes (ghost) |
| Chosen segment, current row | A fill |
| Menu, popover, toast, command palette | The last tone, `--border`, and `--fui-shadow-md` |
| Tooltip | The reverse of the page, with no edge, and `--fui-shadow-md` |
| Dialog, sheet, drawer | The last tone with `--fui-shadow-lg` and a veil. One veil at a time: a dialog over another brings its own and the one behind goes, so the page keeps one tone |
| Notice | The neutral fill, whatever it lies on. Its glyph has the colour of the tone, and its title is ink |
| Focus | A 2 px Stormlight outline. A field takes a Stormlight edge and its halo; the composer of a chat and the editor of a message only the edge, because they have the focus nearly all the time. Over a picture the outline has a line of the page's colour inside it, so one of the two is seen on any picture |

- Two shadows exist, both for what floats. No glow, no coloured shadow, no glass, no gradient as decoration or text. Two lights are the exception: the working light, while something works, and the rim of the live pill with a faint wash inside its plate, while a voice is heard. Nothing shines outside a plate.
- A press darkens or lightens the fill one step, at once, and settles in 150 ms.
- What is off keeps its place, steps back to the neutral fill and loses its ink, the same in every control. The words that say why keep theirs. What is only read has the same fill and keeps its ink, and shows no key that would change it.
- What is wrong has a red edge that neither the pointer nor the focus hides, and words that say it. In forced colours its edge is dashed.
- Forced colours drop every fill and shadow; states keep a system-colour form.
- A table that is wider than its place scrolls inside it, and only then is it a region with a tab stop; the page never scrolls sideways.

## Figures and technical drawings

These are optional. A caption adds a source, a time range or a finding the title does not say. A scale needs a meaningful maximum. What is not known is said, not drawn: an amount without a limit has no bar, and a count that is missing is not a zero.

| Piece | Where | Rules |
| --- | --- | --- |
| `CardCaption` | The last row of a plate that shows a figure or a chart | What the figure shows on the start side, a reading on the end side |
| `Meter variant="ruler"`, `Stat meter` | Under a figure that is a share or a level | Forty ticks, or as many as `ticks` says, taller every 5 and 10; inked up to the value, one Stormlight mark at the value. Leave it out where it would always be full: a total is not a share |
| `CornerMarks`, `GridGuides` | A figure drawn as a technical drawing, on a public page | At most once per page; never on product screens. The marks cross on the outermost pixel of the plate |

## Optional illustration

The 8×8 Bayer engine (`@fabrials/ui/dither`) paints a canvas from a short colour ramp. Use it for an explicit illustration request, not as the default background of a header, sign-in or empty state. One static treatment, without stacking guides, corner marks and a reveal.

- A ramp is read in the order it is written: the first colour where there is nothing, the last where there is most light. In a scene the first is `"background"`, which `DitherCanvas` reads from `--fui-dither-bg` (set it to `var(--card)` when the canvas sits on a card), else `--background`; for a picture the ramp goes from dark to light in both themes.
- `STORM_RAMP`, `stormField` and `stormBandField` are available presets. A product can provide a field or image of its own.
- A canvas paints once and repaints only on resize, theme change or new data. It never loops. Dots are 2 to 4 CSS pixels.

## Motion

Motion answers a person, data or work in progress. It shows what changed and gets out of the way; a screen at rest is still, and costs nothing.

**The set.** Three lengths: 100 ms for a colour and for anything that leaves (`--fui-duration-fast`), 150 ms for what fades in (`--fui-duration`), 240 ms for what changes place or size (`--fui-duration-slow`), except a panel that opens in the page and the plate of a choice, which take 150. Two curves: `--fui-ease` for a change of colour, place or size, `--fui-ease-out` for what arrives or leaves. A plate that takes the place and size of the next one uses `--fui-ease-spring` in `--fui-duration-spring`. A size that follows live data (the width of a transcript) goes on a critically damped spring of 200 ms that takes each new target with the speed it had (`LivePill`): no curve of a fixed length can. None of this overshoots. What repeats while something works shares one beat, `--fui-duration-loop` (1.6 s); the working light takes two.

**The rules.**

1. One thing moves per cause. A line at work shows a mark, or words that breathe, or the light, never two. A voice is the one exception: the bars that listened a moment ago wave while the light turns.
2. What repeats moves only `opacity`, `translate`, `rotate` or `scale` (or `transform`, where one has to happen inside another: the working light turns inside its own stretch), so the compositor does it and the page stays idle. Never a background position, a mask, a filter or a registered property.
3. It stops when the cause stops. Off screen it costs next to nothing, because what repeats is the compositor's (rule 2).
4. What a key does is there at once: a menu opened with Enter, the row the arrow keys are on, the sidebar folded with a shortcut, the second tooltip of a toolbar, the choice of a group, a switch, a tick.
5. Nothing blurs, lifts, glows or overshoots.
6. What arrives together is done inside 300 ms, the last item included, and leaving is faster than arriving.
7. What has not changed does not animate again: a word already on screen, a box that loads checked, a number present at first render, a cached image.
8. What a finger holds follows it exactly, with no transition until it is let go.
9. Reduced motion keeps one thing, the fade of what comes over the page (150 ms in, 100 out). Everything else is there at once, and work in progress holds a still sign.

**The vocabulary.** Each movement has one cause.

| Cause | What moves | Where |
| --- | --- | --- |
| Something works | The filament turns along the edge of the one thing that works, or walks the mark at the head of its row, or the words that name the work breathe | `WorkingLight`, `AgentMark`, `ShimmerText` |
| The work failed | The light gutters once and goes out; the words say why | `WorkingLight state="failed"` |
| Waiting, with nothing to say yet | A light goes round a ring of eight cells | `Spinner`, `Button loading` |
| The total is not known | A band crosses the track, or turns round the ring | `Progress` without a value |
| An amount changes | The fill moves to the new amount; the ink of a ruler and its mark move together | `Progress`, `Meter` |
| A voice is heard | Five bars follow the level, up in 45 ms and down in 160 | `SignalMeter`, `VoiceInputButton`, `RecorderPanel`, `LivePill` |
| A recording or a video plays | The line of time goes with the sound | `AudioPlayer`, `VideoPlayer` |
| Words arrive while someone speaks | The new words fade in one after another while the room opens; a word already there keeps its place in the line. One that can still be corrected is muted, and takes its ink in 150 ms once it is settled | `LiveText`, `LivePill` |
| An answer is written | A caret in the filament stands after the last word and blinks only while the stream waits; where the host fades each new word in, in 130 ms, the words say it and there is no caret | `ChatMessage streaming`, `caret={false}` |
| Something is live | Its marker breathes | `StatusDot pulse` |
| A number changes | Its digits roll | `NumberTicker` |
| A choice in a group | The plate slides to what a pointer chooses, in 150 ms | `ToggleGroup`, `Tabs`, `ThemeSwitcher` |
| A slide is turned | The row goes to the next one in 0.3 s, for a pointer | `Carousel` |
| A check | The tick is drawn, for a pointer | `Checkbox`, the rows of a select of several |
| A press | The fill takes one step, at once | Buttons, rows, toggles |
| Something arrives after the view is shown | It rises 4 px and fades in; a list staggers by 30 ms up to the eighth | `.fui-rise` with `--fui-stagger` |
| Something comes over the page | It fades and comes 4 px from the side it belongs to (a dialog in the middle grows from 98 %) in 150 ms, and leaves in 100. A tooltip, a veil and the command palette take 100 both ways. A drawer that a finger lets go settles in 240, or goes on down at the speed it was thrown | Menus, popovers, tooltips, dialogs, sheets, drawers, toasts |
| A panel opens in the page | Its height grows and its content fades in, in 150 ms | `Accordion`, `Collapsible`, `Disclosure` |
| An image loads after mount | A 100 ms fade in place | `Image`, `FileThumb`, `DitherCanvas`, `data-fui-reveal="in"` |
| A finger drags | The thing follows the finger, then settles or leaves | `ImageViewer`, `Drawer`, `Carousel` |
| An answer grows | The log follows it one placement per frame, and lets go the moment the reader scrolls or selects. With `turnAnchor="start"` the question goes near the top once, and nothing moves while the answer fills the screen | `Conversation` |

There is no entrance sequence or decorative motion on scroll. A header separator and the fading edges of a strip indicate hidden content. With reduced motion the separator stays visible and the edges do not fade. Effects from animation libraries are ideas, not code: their licences rarely allow redistribution, and their defaults (perpetual motion, glow, stagger on load) break these rules.

## Loading states

A loading view is the finished view painted as its own skeleton. Wrap the real components in `Loading` and render them with placeholder data (`placeholderText`, `placeholderList`) while the data loads; turn it off when the data arrives.

- Text becomes a bar per line, as long as the text; icons, images and charts become blocks; coloured controls become neutral solid shapes; tables and plates stay as structure; colour is removed entirely, so a loading view never shows a state it does not have yet.
- Only paint changes and the wrappers are `display: contents`, so nothing moves when loading ends, at any width and with any content. Keep placeholder lengths and row counts close to the real data.
- The content is inert while loading and a status message names what loads (`label`). Keep the control that starts a refresh outside `Loading`. A reading that nobody asked for changes nothing until it has an answer: only what a person waits for is busy, and a failure that stays is announced once.
- One flat pulse is the only movement, and it stops under reduced motion.
- Tune a part with `data-skeleton`: `keep` (paint as usual), `hide`, `block`, `fill`.
- Use a Spinner or a button's `loading` for an action in progress, Progress when the amount is known (and, without a value, for the moment before a total arrives), and the standalone Skeleton block only where no component exists yet.

## Layout and composition

- **Full-canvas layout (never clamp the page shell).** Every page fills **100 % of the available viewport width** with disciplined edge gutters (`clamp(1.25rem, 2.5vw, 3rem)` for public sites, landings and playgrounds; `--fui-page-padding` in compact app workspaces). **Never** wrap page shells, headers, footers, landings, playgrounds, documentation frames or dashboards in narrow centred containers (`max-width: 1200px / 1440px / 1520px` with `margin-inline: auto`) that leave empty side wings of dead void on `2560×1440` and ultrawide monitors. Content anchors to the gutter; centring is for small things inside a component (an empty state, a toast on a phone).
- **Two frames centre something.** An `AuthLayout` without an aside centres its intentionally small sign-in card (with an aside, the card anchors left), and a chat column may be centred by its host through `ConversationContent align="center"` (off by default). Documentation is a three-column grid: the sidebar at the left edge, the page index at the right edge, and between them the previews, tables, code and grids across the whole column, with prose that stops at `68ch` to `72ch`.
- **Constrain prose measure, never the page container.** Apply a reading cap (`max-inline-size: 65ch` to `72ch`) only to individual long-form prose paragraphs, lists and descriptions — or to intentionally small modal/auth cards — never by shrinking the page shell or floating a narrow island in the middle of the screen.
- **Use space for the task.** On wide screens expand tables, canvases and previews where useful. Do not inflate a short form, repeat a summary or invent a second column to use the space.
- **Choose the opening from the work.** For a new page compare two genuinely different structures before picking one. Change the information order or interaction, not merely the accent. If swapping the title could turn this into an unrelated product, revisit the first screen.
- **Workspaces.** A queue can open on the first unresolved item beside its list; a comparison on aligned columns; an editor on the document with local actions. A `PageHeader` is useful when there are page-wide actions or context. Use a direct heading otherwise. Totals, rulers, charts and captions need separate reasons. Keep filters with the collection and show bulk actions only during selection.
- **Public pages.** An index can start at search or a directory, a tool at its input or output, an installation guide at the command, an article at the title and first paragraph. A hero is an option for a real introduction, never a required split with an illustration. Marketing composition belongs to the host.
- **Navigation.** Group by task when a list grows. Keep the current destination clear. Use timelines for meaningful chronology, avatars for people and media grids for a collection of media.

## Content and voice

Write from the user's side: name things by what people recognise, in plain verbs and sentence case. An action keeps its name through the flow ("Revoke key", then "Key revoked"). Errors state what happened and how to fix it, without apologising. Empty states say what to do next. Product interfaces are in English unless the product decides otherwise.

## Components

The catalogue lives in Storybook (`bun run storybook`, port 6041) and at ui.fabrials.com. Each main component has a page in both: the component in context, then every way of using it as a live demo over its code (the examples live once, in `apps/site/components/examples`), and in Storybook a playground of its props with their documentation read from the types.

- **Controls:** Button (`default`, `accent`, `outline`, `secondary`, `ghost`, `destructive`, `link`; sizes `xs` to `lg` and `icon-*`; `loading`, `loadingLabel`), Input, Textarea (`autoResize`, `count`), SearchInput, PasswordInput, NumberField, Slider (`label`, `unit`, `SliderGroup`), InputOTP, Calendar, DatePicker and DateRangePicker (`size`, and a `Field` names them), Dropzone, Field (names, describes and turns off the control inside it; `required`, `optional`, `disabled`, and the `Field*` parts), Label, Checkbox, Radio and Switch (`label`, `description`), Select, RadioGroup, NativeRadioGroup, ToggleGroup, Toggle, ThemeSwitcher, MultiSelect, Combobox (`ComboboxRoot` to `ComboboxChipsInput`; the dotted parts leave in 0.15), IconButton, FileInput, Toolbar, FieldSet, OnScreenKeyboard.
- **Overlays:** Dialog, AlertDialog, Sheet, Drawer (the sheet of a phone, which goes with the finger), DropdownMenu (with submenus), ContextMenu, ImageViewer (a dark stage in both themes), Tooltip, Popover (with `PopoverClose`), HoverCard, Command (with CommandTrigger), ConfirmDialog (and `useConfirm` for a confirm you can await), Toaster (with `toast`), ZoomPan (a frame that opens with all of a drawing in view, and zooms it). They render from `fui-` styles without Tailwind. Rows are one thing in every list that floats: 32 px, a neutral fill under the pointer or the keys, a tick on what is on, and one line where everything that ends a row ends. A question asked inside a flow stays in the page (`InlineConfirm`); only a decision that leaves the screen is a dialog.
- **Collections:** Table, Tabs (a column beside the panel, a strip that scrolls), NavTabs, Item (records as rows), ListBox (rows people choose from; `virtual` for thousands), VirtualList, Spreadsheet (a read-only workbook; `@fabrials/ui/spreadsheet` reads CSV and .xlsx), Badge (a fact), Progress (`steps` for the plan of a task), Skeleton, Card, Accordion (questions and answers), Disclosure (a title over its content, one for each tool of a stack), Collapsible (a panel for a button of your own), Breadcrumb, Pagination, DescriptionList, Kbd and KbdGroup.
- **Data:** Stat (with `meter`), StatGroup (two in a row on a phone, and no cell left empty), Sparkline (a line over a flat area), Meter (`variant="ruler"`; a cut where the host says that a limit begins), StatusDot (a state: `hollow`, `size="sm"`, `pulse`), NumberTicker, SeriesChart (bars or lines, drawn here; with `ChartLegend`, `LegendItem`, `Swatch`, `ColorRamp`), ActivityStrip, Timeline, RelativeTime, LocalTime (a time in the reader's zone, safe on the server).
- **Answers and steps:** ChoiceGroup with ChoiceOption (a fill, its letter, and an edge on the one that was picked), ChoiceFeedback (a glyph and words below the answers, without a plate), RevealCard with RatingBar, StepControls, MarkedText with AnnotationList (a mark leads to its note and the note back) and TextDiff, ClipButton with `useClipPlayer` and SpeedToggle, RecorderPanel with `useRecorder`, LivePill with LiveText and SignalMeter (`createSignal` for a level that is not the recorder's), `useSpeech`.
- **Docs pieces:** CodePanel, CodeTabs, PackageInstall and Snippet share one flat plate, with the title and the code on one line 20 px in and one key that copies. Syntax uses the muted `--fui-syntax-*` inks, never Stormlight, and a plain name has none. The logos of the languages that are highlighted come with the panel; any other is fetched when it is drawn.
- **Media:** Image, AspectRatio, MediaGrid (a mosaic of four, or a gallery of up to eight with no empty cell), ImageViewer (with `ImageViewerProvider` and `ZoomableImage`, which load it when it is about to be opened), VideoPlayer, AudioPlayer (a row with no plate of its own), AnimatedImage (a GIF or a silent loop that moves only on screen and can always be paused); Avatar sizes `xs` to `xl` with initials on a tint of one of the five data hues, AvatarGroup with a count and faces cut out of the surface under them, AvatarBadge.
- **Brand and chrome:** ProductLockup, CornerMarks, GridGuides, CardCaption, DitherScene, DitherBand, DitherCanvas (a field, a scene you paint or a picture), Avatar, CopyButton, SiteHeader, AuthLayout.
- **Patterns:** WorkspaceShell, Sidebar (menu rows work without a shell; `SidebarAccount` and the inset's header for a phone), SidePanel (the detail of a row: docked, or a sheet on a phone, and one element at both), ResizablePanelGroup, PageHeader, SectionHeader, CollectionToolbar, BulkActions, StatePanel, StatePage with ErrorState and BackButton (a page that is only a state), ActionBar (the bar of a step), InlineConfirm (a question in place, for "End the session early?"), Countdown (days, then a clock), SettingsSection, FilterChip, FileThumb, SuggestionCard, TruncatedText, EditableText (a title renamed in place), DropOverlay, ShimmerText (`tone="light"` for an agent at work), WorkingLight.
- **Loading:** `Loading` with `placeholderText`, `placeholderList` and `useLoading` (see Loading states).
- **Foundations:** `LocalTime`, `useHydrated`, `useHotkeys`, `useElementSize`, `useMediaQuery`, `ErrorBoundary`, `Announcer` with `useAnnounce`, `LabelsProvider` with `useLabels`, `useLocale` and `plural`, `ThemeProvider` with `useTheme` and `themeInitScript`, `ForeignText`, `useResolvedTokens`, and the `@fabrials/ui/export` helpers. The pure ones run on the server.
- **`@fabrials/ai-ui`, the chat:** Conversation (the log, with its footer and jump key), ChatMessage, ChatComposer with ComposerSelect and ComposerMenu, EditableMessage, CodeBlock (CodePanel in an answer) with `.fui-markdown` for the rest of it, MarkdownCallout, citations, attachments with `useAttachments`, VoiceInputButton, ReadAloudAction, SuggestionChips. A conversation is what is read, and its frame is quieter than its words: the answer in ink on the page, the reader's words on a neutral fill, their keys in the room between two turns, one plate and one edge for the composer. A question is nearer to its answer than to the turn before it, and what has been read never moves: not when earlier turns load, not when an answer ends and its keys come.
- **`@fabrials/ai-ui`, an agent at work:** ToolCall (which can ask before it runs), ReasoningDisclosure, SearchStepsDisclosure and ActivityDisclosure, AgentThinking and AgentMark (a light that crosses a still grid while the agent thinks or writes, goes round it while it uses a tool, and settles on a tick or a cross), TaskList, GenerationFrame (pictures and videos), ContextMeter. What an agent does is a row: 32 px, a 16 px sign on the first line, the words, the time at the end, and what the row holds under its words. What waits, works, asks or failed is in ink and what is over is muted; no rail, badge or plate. What the reader opened or closed stays so, and a row never reads out what grows under it.
- **`@fabrials/ai-ui`, accounts and usage:** ProviderCard (how much is left of each limit and when it comes back; ProviderReadings is what it holds, for a card of yours), ConsumptionView (three figures and one breakdown), SynchronizedAccounts, PrivateHistoryView, ApiKeyFields, HostedMigration.

Every pattern covers its normal, loading, empty, error and long-content cases; the loading case is the pattern inside `Loading`. Use named exports; interactive modules carry `"use client"`, tokens and styles need no React. Controls keep Base UI or native semantics; form validation belongs to the host. `Field` connects its label, hint and error to the control inside it, and says whether it is required or off.

## Accessibility

Focus is a visible 2 px outline with an offset, in Stormlight. Base UI keeps keyboard traversal, Escape and focus return; do not break them when composing. Check both themes at 390, 768 and 1440 px and at 200 % text size. The visual suite runs axe on its stories in both themes, on a phone and on a desktop; it does not replace using the screen with a keyboard.

- **Forced colors** (Windows high contrast) repaint every background in Canvas and drop every shadow, so a state is never only a fill or a `box-shadow`: each family has a block that gives its meters, switches, badges, legend keys or pressed segments a form in system colors (`Highlight`, `CanvasText`). A pressed or active item is a bar under its label: not an outline (that is the focus ring's shape) and not a `Highlight` fill behind the text (Chromium paints a Canvas backplate behind text over an author background). An `svg` with a colour of its own is not repainted, so its family lets it inherit there.
- **A page is a landmark.** `AuthLayout` is the sign-in page's `<main>`; a host that already renders one passes `as="div"`.
- **Right to left** takes two settings from the same value: `dir="rtl"` on the root turns the layout (the components use logical CSS, and `@fabrials/ai-ui` mirrors its chat pieces with them: list markers, quote bars, the rail, attachment keys, the rows of an agent's work), and `DirectionProvider direction="rtl"` turns Base UI's behaviour (slider thumbs and their arrow keys, menus, tabs, toolbars). With only the attribute, a slider draws its thumb a thumb's width off the end of its fill and its arrows run the wrong way. A fragment in another language inside a sentence is `ForeignText` (a `<bdi lang dir>`), never loose text whose direction the line has to guess. Time does not turn: the bar of a player and a clock read from left to right in every language, as in the browsers' own players.
- **Every word is a prop.** Each visible or spoken string of a shared component has a `labels` prop with an English default, and counts pick their form through `Intl.PluralRules`. A product that is not in English sets `LabelsProvider` once, with its `locale`, instead of retyping sentences; the component's own prop still wins. A text whose language nobody knows (a name, a title) takes `dir="auto"`; a time that a server also renders is `LocalTime`, which hides a stand-in of the same width until the browser's zone is known.
- **English is the default language, and the runtime's locale is never read.** Numbers, dates, times and case-changed words are written in English unless the host asks for another language once (`LabelsProvider locale`, with the same value on the server and in the browser) or passes `locale` to the component: a server and a browser disagree on the runtime's locale, and the text would differ. Two exceptions. The zone: a clock time is the reader's unless a `timeZone` is given. And a `NumberField` that nobody gives a language, which reads and writes as the reader's browser does, because a comma they type is a decimal to some and a group to others.
- **What a screen says without moving focus** goes through one `Announcer` near the root (`const announce = useAnnounce()`), so a saved draft or a lost connection is heard without a live region per piece; a streamed answer is announced when it is finished, never token by token.
- **Targets belong to the component.** A screen whose every action is a learner's or a phone's takes `Button size="lg"` or `IconButton size="lg"`, 44 px on every pointer and in every density, instead of a class of the product's own; below 768 px and on a coarse pointer every control is already 44 px.

## Using the system in a product

Import once, in this order, and set the theme on the root element:

```css
@import "@fabrials/ui/layers.css"; /* Tailwind 4 products, first: @layer theme, base, components, utilities */
@import "@fabrials/ui/tokens.css";
@import "@fabrials/ui/fonts.css";
@import "@fabrials/ui/styles.css";
@import "@fabrials/ai-ui/styles.css"; /* products with AI pieces */
@import "@fabrials/ui/tailwind.css"; /* Tailwind 4 products */
```

```html
<html class="dark">
```

`layers.css` declares the layer order the styles assume, so a bundler that emits these imports in another order cannot put `base` above `components` and leave the reset winning over a control. `--fui-font-fallback` is the slot inside `--fui-font-sans`, `-display`, `-mono` and `-label` for a script Plex lacks: set it on the root where the stacks are computed (`:root { --fui-font-fallback: "IBM Plex Sans Arabic"; }`), not per component.

Shared styles use the `fui-` prefix in the `components` cascade layer and work without Tailwind. Host overrides come after them and express a documented product requirement, not a restyle of an equivalent control. A product that retints tokens (Radiant's night sky) does it in its global CSS for both themes and records it in its own `DESIGN.md`. Do not read `localStorage` or browser globals while rendering shared components.

A floating surface is restyled through its tokens, not by overriding a class: `--fui-overlay-surface`, `-border`, `-shadow` and `-filter` reach menus, popovers, selects, the command palette and the chart tip, and `--fui-dialog-*` and `--fui-toast-*` fall back to them. A product that frosts its overlays sets those once per theme, as Radiant does for its frosted night-sky surfaces, and keeps the rule to tokens.

A module is a client module when its source says `"use client"`, so the pure helpers and the components without a hook render or run from a Server Component, with no wrapper of the product's own. Network clients, routing, authentication, theme storage and product policy stay in the host.

Fabrials products take the packages from npm (`@fabrials/ui`, `@fabrials/ai-ui`) or, where a product builds without a registry, from a verified copy (`bun run vendor <folder of the product> --write`), never edited by hand. Other apps install from the registry. A product pins one version of both packages and moves to the next one on purpose, by its migration note.

Serve `fonts.css` and the font files as files. A bundler that inlines small assets (Bun 1.4 inlines anything under 128 KB as base64) puts all 39 faces into the stylesheet and defeats `unicode-range`; copy `dist/fonts` and link `fonts.css` instead (Palanaeum does).

**Browsers.** The styles rely on `:has()`, `:dir()`, `@property`, `color-mix()`, `oklch()`, container queries and cascade layers, with no fallback for a browser that lacks them. The oldest that have them all are Chrome and Edge 120, Safari 16.4 and Firefox 128 (Firefox 121 to 127 draw everything but step the few animations that count through a registered property). This is read from the features the styles use, not from a test on those versions; the suites run current Chromium, Firefox and WebKit.

For a system theme with no script, set `data-theme="system"` on the root (and no `.dark` class): tokens, dither canvases and toasts follow `prefers-color-scheme`. A Tailwind host covers it in its dark variant:

```css
@custom-variant dark {
  &:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *) { @slot; }
  @media (prefers-color-scheme: dark) {
    &:where([data-theme="system"], [data-theme="system"] *) { @slot; }
  }
}
```

## The registry and other libraries

ui.fabrials.com publishes a shadcn registry with two kinds of entry:

- **Fabrials components:** the controls above, and the WebMCP and MCP blocks. `init` sets an app up with the palette; `styles` imports the CSS without changing the palette.
- **Shims:** shadcn primitives backed by Fabrials controls, generated for every primitive `@fabrials/ui` covers completely, so code written for shadcn gets Fabrials controls.

The registry does not republish other libraries. When a product needs a component another library offers, the system adopts it: the piece is rewritten into the packages to this document (tokens, material, motion, keyboard and both themes), with a story, a keyboard test and a visual reference, so every product gets one version that looks and behaves like the rest. A technique or recipe adapted from a permissively licensed project (MIT, Apache-2.0, ISC, BSD) keeps its notice beside the code and in `THIRD_PARTY.md`; a project under extra terms (Commons Clause and the like) is only studied, never copied.

## Extending the system

- Generic presentation belongs in `@fabrials/ui`; provider, quota, migration and chat presentation in `@fabrials/ai-ui`, which depends on it. Network clients and product policy stay in products.
- A new public component or variant needs a story, a keyboard test and a visual reference. Where shadcn has a name for the part, use it: that is what lets the shim cover it.
- Changing a public contract means a version bump and a note in `docs/migration-<version>.md`.
- A product's justified exception goes in that product's `DESIGN.md`, not here.
