# Components: which one for which job

Find the job, use the piece. Everything here is exported by `@fabrials/ui` or, where it says so, by `@fabrials/ai-ui`; each has a page with live examples at `https://ui.fabrials.com/docs/<slug>`. For a prop read the source or that page: do not guess.

```ts
import { Button, PageHeader, Table } from "@fabrials/ui";
import { ChatComposer, ChatMessage } from "@fabrials/ai-ui";        // with @fabrials/ai-ui/styles.css
import { buttonVariants } from "@fabrials/ui/button-variants";      // class names, for a link that looks like a button
```

- Named exports, `fui-` classes, no Tailwind needed. Every string is a prop with an English default.
- A trigger becomes another piece with `render`: `<DialogTrigger render={<Button variant="outline" />}>Rename</DialogTrigger>`. A link that looks like a button: `<Link className={buttonVariants({ variant: "outline" })} href="…">`.
- Icons are `lucide-react`, 16 px in a control, `aria-hidden` beside words.
- Shims (`@/components/ui/button`) give code written for shadcn these controls. New code imports from the package.

## The page

| Job | Use | Notes |
| --- | --- | --- |
| The title and its actions | `PageHeader` (`title`, `description`, `actions`, `breadcrumb`) | No label over the title. A bare `h1` is enough when there is nothing else to say |
| A section with its own hierarchy | `SectionHeader` (`aside` for a count beside the title) | |
| A settings row | `SettingsSection` (`title`, `description`, `status`) | It brings its line and its space. Not a `Card` per setting |
| Search, filters and actions of a list | `CollectionToolbar` (`search`, `filters`, `actions`) | Directly above the list, one `size` for the row |
| What to do with the rows that are ticked | `BulkActions` (`count`) | Nothing until one is ticked |
| Empty, error, stale, offline | `StatePanel` (`state`, `title`, `description`, `actions`; `size="sm"`, `variant="inline"` in an overlay, `fill`) | 20 px of padding on the plate |
| A page that is only a state | `StatePage`, `ErrorState` (`onRetry`, `homeHref`, `reference`), `BackButton` | Outside the shell |
| A first load | `Loading` (`when`, `label`) around the finished view, with `placeholderText` and `placeholderList` | `Skeleton` only where no component exists yet |
| A part that may break | `ErrorBoundary` (`resetKey`, `fallback`, `onError`) | The page stays |
| A step, an exam, a form with a bar that stays | `ActionBar` (`start`, `end`) | Not a `position: fixed` footer |
| A question in the flow | `InlineConfirm` (`destructive`, `acknowledgement`), `useInlineConfirm()` | Not modal; `onConfirm` may be a promise |
| Sign-in | `AuthLayout` (`brand`, `title`, `description`, `footer`, `aside`, `actions`, `align`) | It is the `<main>` |
| A plate around one figure or chart | `Card` with its parts; `CardAction` ends the first line, `CardCaption` is a 12 px line at the foot | Not for a list of peers, never nested |

## Moving around

| Job | Use | Notes |
| --- | --- | --- |
| A public site's bar | `SiteHeader` (`brand`, `navigation`, `actions`, `mobileMenu`), `NavigationMenu` for grouped links | |
| An application | `SidebarProvider` with `Sidebar`, `SidebarInset` and their parts, or `WorkspaceShell` | See `layout.md`. Folded away, the rows leave the Tab order and `SidebarRail` or a `SidebarTrigger` brings them back; on a phone it is a sheet |
| Its account and its theme | `SidebarAccount` (`theme`, `onThemeChange`) | |
| Rows of navigation in a pane, a sheet, a popover | `SidebarMenu` with `SidebarMenuButton size="touch"` | No provider needed |
| Which mailbox or project you are in | A `Popover` with a `nav` of those rows; for a short list a `DropdownMenu` of links | Not a `Select` |
| Sections of a record, each at its address | `NavTabs`, `NavTab` (`current`, `count`) | |
| Views of one subject on one page | `Tabs`, `TabsList` (`scrollable`), `TabsTrigger`, `TabsContent` | `orientation="vertical"` for a settings rail. Not for steps |
| Where the page sits | `Breadcrumb` and its parts | It draws its own separators |
| Numbered pages | `Pagination` | Only when the number means something |
| The palette | `Command` in a `CommandDialog`, opened by a `CommandTrigger` (`keys={["mod", "K"]}`) and by `useHotkeys` | Real destinations; a row is a link with `render` |
| Panes a person resizes | `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle` (`label`), from `@fabrials/ui/resizable` | The app installs `react-resizable-panels` |
| The detail beside a list | `SidePanel` (`sheetBelow`, `minWidth`, `maxWidth`) | Docked where there is room, a sheet where there is not; a draft outlives the change |

## Controls

All of them take `size` (`sm` 32, `default` 40, `lg` 44 px) and read the `Field` around them.

| Job | Use | Notes |
| --- | --- | --- |
| An action | `Button` (`default` ink, `outline`, `secondary`, `ghost`, `accent` once per view, `destructive`, `link`; `loading`, `loadingLabel`) | |
| An action with only an icon | `IconButton` (`label`, `shortcut`) | It is named and brings its tooltip |
| Several actions people arrow through | `Toolbar`, `ToolbarGroup`, `ToolbarButton` (`reveal`, `tier`), `ToolbarSeparator` | One tab stop. The low tier folds into a menu as it narrows |
| Actions on one subject, joined | `ButtonGroup` | Not a way to save space |
| A field with its name, hint and error | `Field` (`label`, `description`, `error`, `required`, `optional`, `disabled`) around the control | `<Field label="Email" error={error}><Input type="email" /></Field>`. A function child or `useField()` for a control of your own; `FieldLabel`, `FieldDescription`, `FieldError` one at a time |
| A group of fields | `FieldSet`, `FieldLegend`, `FieldGroup` | Not a box per group |
| Words | `Input`, `Textarea` (`autoResize`, `minRows`, `maxRows`, `count`) | A placeholder is not a name |
| Words with something attached | `InputGroup`, `InputGroupAddon`, `InputGroupInput`, `InputGroupButton` | |
| Search | `SearchInput` (`shortcut`, `loading`, `onClear`) | |
| A password, a code | `PasswordInput`, `InputOTP` (`length`, `onValueComplete`) | |
| A number to type or step, or picked by feel | `NumberField` (`min`, `max`, `step`, `format`, `unit`); `Slider` (`label`, `unit`, `marks`; an array for a range), `SliderGroup` | |
| A choice from a list | `Select` (`SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`); `NativeSelect` on a phone or without JavaScript | |
| Several values, for a filter | `MultiSelect` | |
| A value found by typing | `Combobox` with its flat parts (`ComboboxRoot`, `ComboboxInput`, `ComboboxContent`, `ComboboxList`, `ComboboxItem`, `ComboboxEmpty`; `ComboboxChips` for several) | |
| One visible choice | `RadioGroup` with `RadioGroupItem` (`label`, `description`); `NativeRadioGroup` | |
| A view or a range, next to what it changes | `ToggleGroup`, `ToggleGroupItem`; `Toggle` for one key that stays on | Not `Tabs` |
| Saved with a form; applied now | `Checkbox`; `Switch` (`label`, `description`; `labelPosition="start"` in a row of settings) | The words are part of the target: no `<label>` around it |
| The theme | `ThemeSwitcher`, `ThemeProvider`, `useTheme`, `themeInitScript` | |
| A day, a range | `DatePicker`, `DateRangePicker` (`name` posts `yyyy-mm-dd`), `Calendar` on show | |
| A file | `FileInput` (a button), `Dropzone` (`accept`, `maxSize`, `onFilesRejected`), `DropOverlay` over an area that takes a drop | |
| A filter that is on | `FilterChip` (`onRemove` or `href`) | |
| A title renamed where it is read | `EditableText` (`value`, `onCommit`) | Enter commits, Escape cancels |

## Over the page

| Job | Use | Notes |
| --- | --- | --- |
| A task with a title and actions | `Dialog` and its parts | `DialogBody` keeps the header and the footer in place. The submit of its form is `<Button type="submit" form={id}>` in the footer. `size="full-narrow"` fills a phone |
| A settings dialog with many sections | `Tabs orientation="vertical"` in a `DialogBody scroll={false} padding="none"` | Many tabs on a phone: `TabsList scrollable` |
| Confirming something that is lost | `ConfirmDialog` (runs the action and says its failure), `useConfirm()` to await an answer, `AlertDialog` to compose your own | The confirm button names the consequence |
| Filters, a quick record, a phone's navigation | `Sheet` (`modal={false}` for a panel beside the page; `side` on `SheetContent`) | |
| A few settings or a short form on a phone | `Drawer`, and a `Dialog` where there is room | One body serves both; it goes with the finger |
| The actions of a record | `DropdownMenu` on a button that names it; `ContextMenu` for the same ones at the pointer | A row that destroys is `variant="destructive"`; a `DropdownMenuLabel` stands in a `DropdownMenuGroup`, or the menu throws; never only a right click |
| A few choices or one thing to read, beside its button | `Popover` (`PopoverClose` last) | Also a status that takes a sentence, behind an icon |
| What a control does not say | `Tooltip` | A touch screen shows none, so nothing essential |
| What is behind a link | `HoverCard` | The page behind holds the same |
| Something that just happened | `toast`, with one `Toaster` mounted | An error and a notice with an action stay until they are closed. `toast.promise` for work |
| A notice that stays in the page | `Alert` (`tone`, `onRetry`; `layout="inline"` for one line) | |

## Records and facts

| Job | Use | Notes |
| --- | --- | --- |
| Records to compare | `Table` (`stickyHeader`) and its parts (`numeric` on a `TableHead` or `TableCell`, `scope="row"`) | Named with `aria-label`; it scrolls inside itself |
| Records to scan and open | `ItemGroup`, `Item` (`stretch`, `current`, `selected`, `unread`), `ItemLink`, `ItemMedia`, `ItemContent`, `ItemActions` | One stretched target with the controls above it |
| Rows people choose from | `ListBox` (`selectionMode`, `onAction`, `getTextValue`; `virtual` for thousands) | Not a checkbox per row for one choice |
| Thousands of rows | `VirtualList`, or `ListBox virtual` | |
| The properties of a record | `DescriptionList` | |
| What happened, newest first | `Timeline`, `TimelineItem` (`tone`, `icon`, `fresh`) | |
| Detail in place | `Disclosure` (a row with its chevron; `size="sm"` on `DisclosureSummary` for a short line); `Accordion` for questions and answers; `Collapsible` for a panel a button of yours opens | |
| A region that scrolls by itself | `ScrollArea` (`fade`) | Named, and only when that part must stay in place |
| A state | `StatusDot` (`tone`, `label`, `hollow`, `pulse` while live) | |
| A fact | `Badge` (`tone`, `variant`, `size`; `--fui-badge-solid` for a colour that is data) | Not a wrapper for every count |
| A figure | `Stat` (`unit`, `delta`, `trend`, `hint`, `meter`) in a `StatGroup` | When it changes a decision |
| A level with a real limit | `Meter` (`warnAt`, `dangerAt`; `variant="ruler"`) | It stays; `Progress` ends |
| A task that ends | `Progress` (`label`, `hint`, `steps`, `variant="ring"`) | Without a value only until the total is known |
| Something works | `Spinner` with words, `Button loading`, `ShimmerText` for the words themselves | One per line |
| Activity by day or hour | `ActivityStrip` | |
| A moment | `LocalTime` in the reader's zone, `RelativeTime` for "3 minutes ago", `Countdown` to a deadline | Never `toLocaleTimeString()` while rendering |
| A number that changes in view | `NumberTicker` (`format` includes the currency or unit) | Only changed digits turn, and never under reduced motion |
| Text that may not fit | `TruncatedText` | |
| A person | `Avatar`, `AvatarGroup` (`max`) | The name beside it |
| A key | `Kbd` (`mod`), `KbdGroup`, `useModifierKey` | |

## Voice

| Job | Use | Notes |
| --- | --- | --- |
| Dictate into a composer | `VoiceInputButton` (`onTranscript`, `unsupportedFallback`), `insertDictation` | One key, last in `tools`: it opens into the room its row has left |
| A spoken answer to keep, listen to and send | `useRecorder` with `RecorderPanel` (`fallback`) | One row of one height. The take stays on the device until the host sends it |
| A voice at work over the page it was called from | `LivePill` (`state`, `label`, `text`, `settled`, `level`) | The host places it, opens and closes it with a key, and owns Escape |
| Words as they are heard | `LiveText` (`text`, `settled`, `done`) | Pass all the text so far; a word on screen never moves, and those after `settled` (`committed.length`) are muted because they can still be corrected |
| A level, many times a second | `createSignal` with `SignalMeter` | Never copy a level into state |
| A clip, a sentence read aloud | `ClipButton` (`player` from `useClipPlayer({ load })`), `useSpeech` | One sounds at a time on the page |

## Words, numbers and time

| Job | Use | Notes |
| --- | --- | --- |
| A product in another language | `LabelsProvider` (`labels`, `locale`) once, with the object in a constant | A component's own `labels` still wins |
| Your own piece with words | `useLabels(scope, defaults, own)`, `useLocale(own)` | |
| A count, money, a size | `formatCount(n, locale)`, `formatMoney(n, { currency })`, `formatBytes(n)` | The value first, the options after it, English when no language is given |
| A length of time | `formatDuration(ms, { style })`: 1:04:59, `short` 1h 04m, `spoken` | |
| A date in text | `formatDate(value, { format, locale, timeZone })`, `formatRelativeTime(date, { now })` | On the page itself, `LocalTime` and `RelativeTime` |
| One or many | `plural(count, { one, other }, locale)` | Never `n === 1 ? …` |
| Another format | `Intl.NumberFormat`, `Intl.DateTimeFormat` or `Intl.RelativeTimeFormat` | Reuse an instance for a list of values |
| Text in another language | `ForeignText` (`lang`), `Bdi` when nobody knows which; `isolate` for a string; `interpolate` for a sentence with pieces in it | |
| A right-to-left app | `dir="rtl"` on the root and `DirectionProvider direction="rtl"` | Both |

## Behaviour without a look

| Job | Use | Notes |
| --- | --- | --- |
| Keys of a page | `useHotkeys({ "mod+k": handler })` | It already leaves alone a field, an open dialog and a composition |
| Copying and saying so | `useCopy` with `CopyStatus` | |
| Saying something without moving the focus | `Announcer` once, `useAnnounce()` | |
| Asking and waiting for the answer | `useConfirm()` over the page, `useInlineConfirm()` in it | |
| A question to the browser | `useMediaQuery`, `useIsMobile`, `useReducedMotion`, `useHydrated`, `useElementSize` | None reads the browser while the server renders |
| The time, kept once for the page | `useClock(everyMs)` | It stops while the page is hidden |
| Tokens for a canvas or another library | `useResolvedTokens(names)`, `resolveColor` | |
| A file, a picture, a drawing to the reader | `downloadFile`, `svgToPng`, `copyImage`, `copyText` from `@fabrials/ui/export` | |

## Figures, dates and files

| Job | Use | Notes |
| --- | --- | --- |
| A trend | `SeriesChart` (`data`, `xKey`, `series`, `caption`; `kind` `bar`, `line`, `lineType`, `stacked`, `yFormat`) | `null` for what was not measured, never 0. Six colours, the last one grey: put what is left over in one series, "Other" |
| The legend of a chart you draw yourself | `ChartLegend`, `LegendItem` (`label`, `color`, `onOnly`, `onToggle`), `Swatch`; `ColorRamp` for a heat map | |
| A month on show | `Calendar` | In a form it is a `DatePicker` |
| A workbook or a CSV to read | `Spreadsheet` with `readSpreadsheet` from `@fabrials/ui/spreadsheet` | Read in the browser, only the cells on screen are drawn |
| Peers side by side, such as citations | `Carousel` and its parts, from `@fabrials/ui/carousel` | The app installs `embla-carousel-react`. Its keys are inside the region: it needs no margin of yours. Not for a page's main content |

## A conversation

```tsx
<Conversation stickKey={sentId}>
  <ConversationContent measure>
    <ChatMessage from="user">…</ChatMessage>
    <ChatMessage from="assistant" streaming={arriving} actions={<MessageActions>…</MessageActions>}>
      <div className="fui-markdown">…</div>
    </ChatMessage>
  </ConversationContent>
  <ConversationScrollButton />
  <ConversationFooter>
    <ChatComposer status={status} onSubmit={send} onStop={stop} placeholder="Ask about this account" />
  </ConversationFooter>
</Conversation>
```

| Job | Use | Notes |
| --- | --- | --- |
| The log and its composer | `Conversation` (`stickKey`, `turnAnchor`, `anchor`), `ConversationContent` (`measure`, `align`), `ConversationScrollButton`, `ConversationFooter` | It fills its parent, which has a height. Change `stickKey` when the reader sends. Never an effect of yours that scrolls to the end |
| Before the first message | `ConversationEmpty` (`title`, `description`, `icon`) inside `ConversationContent`, with the first questions as its children | |
| The way back to a question in a long talk | `ConversationCheckpoints`, and a `ConversationCheckpoint` round each question | |
| A message | `ChatMessage` (`from`, `actions`, `pinActions`, `streaming`, `caret`, `error`) | `error` is one sentence: what went wrong with it. `caret={false}` only when your renderer fades each new word in; the story of `ChatMessage` has the recipe for Streamdown |
| The keys under it | `MessageActions` with `CopyMessageAction`, `EditMessageAction`, `ReadAloudAction` or a `MessageAction` of yours; `MessageTimestamp` | |
| A question written again | `EditableMessage` (`value`, `onSubmit`, `onCancel`, `hint`, `returnFocusRef`) | In the place of the message |
| The field | `ChatComposer` (`onSubmit`, `status`, `onStop`, `tools`, `attachments`, `queueWhileBusy`, `submitOnEnter`) | `status` is `submitting` until the first word and `streaming` after it |
| What stands under the field | `ComposerButton`, `ComposerToggle`, `ComposerSelect`, `ComposerMenu`, `VoiceInputButton` in `tools` | |
| Files | `useAttachments({ upload, accept, maxSize, maxFiles })`, `Attachments` (`items`) in the composer or the message, `DropOverlay` round the conversation | The upload is yours; the queue, the progress and the retries are not |
| Numbered sources | `CitationProvider` (`sources`, `previewLoader`) round the answer, `CitationChip` in it, `Sources` under it; `LinkWithPreview` for a link | `previewLoader` returns `null` for a page without a preview and throws when it could not ask. Keep it in a constant |
| Follow-ups | `SuggestionChips` (`items`, `onSelect`) | Three or four |
| A note, a tip or a warning in an answer | `MarkdownCallout` (`kind`, `title`) | |

## An agent at work

What an agent does is a row, and the rows of an answer stand straight inside its `ChatMessage`, one after the other, so they read as one list.

| Job | Use | Notes |
| --- | --- | --- |
| It works and there is nothing to read yet | `AgentThinking` (`activity` `thinking`, `searching`, `reading`, `writing`, `running`, `rendering`, `uploading`; `label`, `timer`) | One line where the answer will be. The words say what it does and the light is on the mark |
| Its reasoning, a search, any other work | `ReasoningDisclosure`, `SearchStepsDisclosure` (`steps`, `sourceCount`), `ActivityDisclosure` | They open and close by themselves until the reader touches them |
| A call of a tool | `ToolCall` (`name`, `state` `pending`, `approval`, `running`, `done`, `error`, `denied`; `input`, `output`, `error`, `duration`, `actions`) | Pass a command as a string |
| A call that asks before it runs | `ToolCall state="approval"` with the answers in `actions` | It opens on what would run. Never a dialog for it |
| The steps of its plan | `TaskList` (`tasks`, `title`) | |
| A picture or a video being made | `GenerationFrame` (`status`, `kind`, `progress`, `aspectRatio`, `alt`, `error`, `actions`, `onOpen`) | In the shape of the result from the start. A document being written is a `ChatMessage` |
| How full its context window is | `ContextMeter` (`parts`, `limit`, `warnAt`, `dangerAt`) | |
| The surface it works on | `WorkingLight` as the last child of a positioned box | One light on a screen |
| A mark in a dense row | `AgentMark` (`variant` `wave`, `orbit`; `outcome`) | Beside words that say the same |

## Accounts and usage

| Job | Use | Notes |
| --- | --- | --- |
| How much is left of each limit, and when it comes back | `ProviderCard` (`provider`; `children` for a foot of yours) | An amount without a known limit has no bar |
| The same in a card of yours, with its own name and actions | `ProviderReadings` (`provider`) for all of it; `ResetInventory`, `BalanceCard`, `ObservationStatus` (how old the reading is) for one fact | None has a plate |
| What other machines report | `SynchronizedAccounts`; `LinkedAccountUsage` as rows inside the card of an account | |
| What was used | `SynchronizedConsumption` (`load`, in a `useCallback`), or `ConsumptionView` with the data | Three figures and one breakdown |
| The readings one by one | `PrivateHistoryView` (`fetchPage`) | |
| A key for an account | `ApiKeyFields` in a `<form>` of yours (`pending`, `error`) | |
| Moving accounts to another machine | `HostedMigration`, `MigrationReviewDetails` | |
| The mark of a provider | `ProviderIcon` (`size`, or what your CSS says), `providerBrand` | Hidden from a screen reader: write the name beside it |

They take `locale` where a number or a date is written, and `now` where there is a moment, for a test or a picture. The ones with a title take `headingLevel`. Their words are the scope `accounts` of `LabelsProvider`. Times are the reader's: pass `timeZone` only when the zone is part of what is said.

## Code and documentation

| Job | Use | Notes |
| --- | --- | --- |
| A sample of code | `CodePanel` (`code`, `language`, `title`, `lineNumbers`, `highlightLines`, `addedLines`, `removedLines`, `highlightWords`, `copyValue`, `bare`) | `title` is the file. Shiki's lines go in as children, in a `code` with one element for each. `CodeLines` is the code alone, for a frame of your own |
| The same in several languages or files | `CodeTabs` | |
| A command for each package manager | `PackageInstall` | It remembers the one that was chosen |
| Commands to run | `Snippet` (`prompt`, `label`) | A long one folds under its own start. A line that starts with `#` is a comment and is not copied |
| A key that copies | `CopyButton` | Only for a frame of your own: every piece above has one |
| Code in an answer | `CodeBlock` (`code`, `language`, `filename`, `wrap`, `download`, `actions`, and what marks lines in `CodePanel`), inside `.fui-markdown` | Map the fenced code of your renderer to it. `.fui-markdown` styles the rest: task lists, keys, tables, footnotes |
| The logo of a language | `LanguageIcon language={…}` | Decorative: the name or the file goes beside it |

## Questions, answers and steps

| Job | Use | Notes |
| --- | --- | --- |
| The answers to a question | `ChoiceGroup` (`markers`, `multiple`, `shortcuts`, `columns`, `size`, `result`, `readOnly`) with `ChoiceOption` (`value`, `description`, `ruledOut`, `result`) | Radios, or check boxes with `multiple`. `result` closes the group and marks the pick; give the right option it missed `result="missed"` |
| What became of an answer | `ChoiceFeedback` (`tone` `correct`, `incorrect`, `partial`, `neutral`) | Under the group. A wrong answer is not an emergency |
| A question, then its answer, then how it went | `RevealCard` (`front`, `back`, `label`, `onRevealedChange`), `RatingBar` (`options`, `onRate`, `resetKey`) | Space reveals and the digits rate. One rating for each card: pass its id as `resetKey` |
| Something shown in steps | `StepControls {...player}` with `useStepPlayer({ count })` (`reset`, `speeds`) | It waits while the page is hidden, and a step taken by hand pauses it |
| Corrections, and what changed | `MarkedText` (`text`, `ranges`) with `AnnotationList` (`items`), `TextDiff` (`before`, `after`, `legend`) | Give a range and its note the same `id`: each leads to the other |
| A keyboard for a script the device lacks | `OnScreenKeyboard` (`rows`, `target`, `onKey`, `dir`, `label`), `useOnScreenKeyboard` | The layout is your data. It writes at the caret of `target`, which keeps the focus |
| A deadline | `Countdown` (`deadline`, `offset`, `onDone`, `format`, `size`), `useCountdown` | Never a `setInterval` that counts down from a number. `clockOffset(serverNow, Date.now())` gives `offset`, for a device whose clock is wrong |

## Pictures, video, sound and drawings

| Job | Use | Notes |
| --- | --- | --- |
| A picture | `Image` (`alt`, `ratio`, `fit`, `caption`, `fallback`) | It keeps its shape while it loads |
| Pictures that open larger | `ImageViewerProvider` once, with `ZoomableImage` (`src`, `full`, `credit`, `sourceUrl`) inside an `ImageViewerGroup` | Outside a provider it is a plain picture. The viewer is fetched when one is about to be opened, so a test waits for the dialog |
| The pictures of a post, a message, a set | `MediaGrid` (`items`; `layout="gallery"` for up to eight; `openWith="viewer"`, `hideBroken`) | A tile has room for one line of `caption`: what has to be read goes beside it |
| The viewer on its own | `ImageViewer` (`items`, `index`, `onIndexChange`, `onClose`) | Dark in both themes |
| A video | `VideoPlayer` (`label`, `poster`, `tracks`) | Inside the viewer through `renderMedia` |
| A recording | `AudioPlayer` (`label`) | A row without a plate |
| A GIF or a silent loop | `AnimatedImage` | It moves only on screen, and can always be paused |
| A drawing larger than its place | `ZoomPan` (`interactive={false}` inside a page that scrolls) | It opens with all of its content in view |
| A box with a fixed shape | `AspectRatio` | |
| A file by its type | `FileThumb` (`filename`, `mime`, `src`) | Under 36 px, its icon alone |

## Brand and illustration

| Job | Use | Notes |
| --- | --- | --- |
| The product's name | `ProductLockup` (`product`, `tagline`; `mark` only for a logo that exists) | |
| The marks of a technical drawing | `CornerMarks`, `GridGuides` | Once on a public page, never on a product screen |
| A drawing in dots that the brief asks for | `DitherCanvas` (`field`, `paint` or `source`; `ramp`), `DitherScene`, `DitherBand` | It paints once. The ramp is read in the order it is written |

## When the default composition is not enough

| Job | Use | Notes |
| --- | --- | --- |
| Place a floating layer in a host container | `DialogPortal` and `DialogOverlay`, `AlertDialogPortal` and `AlertDialogOverlay`, `DrawerPortal` and `DrawerOverlay`, `DropdownMenuPortal` | Use the content part alone unless you need to place the layer yourself |
| Match a navigation link to a trigger | `navigationMenuTriggerStyle`, `NavigationMenuPositioner` | `useSidebar()` reads the sidebar inside its provider |
| Style a custom group | `buttonGroupVariants` | Prefer `ButtonGroup` for normal buttons |
| Share sound with a custom player | `claimSound(owner, stop)` and `releaseSound(owner)` | Map HTTP failures with `clipFailureOfStatus(status)` |
| Read a known file format | `csvToSheet`, `readXlsx` from `@fabrials/ui/spreadsheet` | Use `readSpreadsheet` if the format is unknown |
| Connect a custom source chip to its citation | `useCitation`, `hostnameFromUrl` from `@fabrials/ai-ui` | For a custom search row use `searchPhase({ pending, streaming, isLast })` |
| Identify new rows in a list | `useArrivals(ids)` from `@fabrials/ai-ui` | Does not mark rows present on the first render |
| Replace deprecated formatters | `formatDate` for `formatAbsoluteTime` and `formatLocalTime`; `formatDuration` for `formatCountdown` | For `formatTokens` in ai-ui, use `formatCount` with `compact: true` |

For custom artwork, import only the maths you need:

- `@fabrials/ui/dither`: `seedFrom`, `seeded` for reproducible drawings; `valueNoise`, `fbm` for fields; `BAYER_8`, `DITHER_BACKGROUND` for pattern and ground; `hexToRgb`, `rgbToHex`, `mixHex` for colours.
- `@fabrials/ui/moon`: `lunarPhase`, `lunarPhaseName`, `moonIllumination`, `moonFrame`, `moonLitPath` and `moonShadowPath` for the geometry (`MOON_CX`, `MOON_CY`, `MOON_R`). Choose from `MOON_VARIANTS` with `pickMoonVariant`, or check an id with `isMoonVariantId` and read it with `moonVariant`, `moonVariantCaption` and `moonVariantStrength`.

## Registry blocks: WebMCP and MCP

Installed as source by the shadcn CLI (`npx shadcn@latest add @fabrials/<name>`). They are made of the pieces of `@fabrials/ui`, so change the look in the package or with its tokens, and not in the copy. Import from where the CLI writes them. For a confirmation without an agent use `ConfirmDialog`, and for two dates in a `Field` use the `DateRangePicker` of the package.

| Name | Exports | Installed at |
| --- | --- | --- |
| `webmcp-provider` | `WebMCPProvider`, `useWebMCP`, `useWebMCPTool` | `lib/webmcp/provider.tsx` |
| `webmcp-form` | `WebMCPForm`, `toolField` | `lib/webmcp/form.tsx` |
| `support-badge` | `SupportBadge` | `components/webmcp/support-badge.tsx` |
| `comparison` | `Comparison` | `components/webmcp/comparison.tsx` |
| `action-button` | `ActionButton` | `components/webmcp/action-button.tsx` |
| `arguments-form` | `ArgumentsForm` | `components/webmcp/arguments-form.tsx` |
| `data-explorer` | `SearchFilter`, `DataTable` | `components/webmcp/data-explorer.tsx` |
| `date-range` | `DateRangePicker` | `components/webmcp/date-range.tsx` |
| `wizard` | `Wizard` | `components/webmcp/wizard.tsx` |
| `confirmation-dialog` | `ConfirmationDialog` | `components/webmcp/confirmation-dialog.tsx` |
| `mcp-client` | `MCPProvider`, `useMCPClient`, `BrowserOAuthProvider` | `lib/mcp/provider.tsx`, `lib/mcp/oauth.ts` |
| `connection-panel` | `ConnectionPanel` | `components/webmcp/connection-panel.tsx` |
| `tool-catalog`, `tool-detail` | `ToolCatalog`, `ToolDetail` | `components/webmcp/tool-catalog.tsx` |
| `result-view` | `ResultView` | `components/webmcp/result-view.tsx` |
| `execution-log` | `ExecutionLog` | `components/webmcp/execution-log.tsx` |
| `elicitation-dialog` | `ElicitationDialog` | `components/webmcp/elicitation-dialog.tsx` |
| `resource-explorer` | `ResourceExplorer`, `PromptCatalog` | `components/webmcp/resource-explorer.tsx` |
| `mcp-dashboard` | `MCPDashboard`, `MCPDashboardContent` | `components/webmcp/mcp-dashboard.tsx` |
| `server-connector` | `createConnector` | `lib/mcp-server/connector.ts` |

```tsx
import { WebMCPProvider } from "@/lib/webmcp/provider";
import { MCPDashboard } from "@/components/webmcp/mcp-dashboard";

<WebMCPProvider>{app}</WebMCPProvider>   // tools registered with useWebMCPTool; people keep the same controls
<MCPDashboard defaultEndpoint="https://mcp.example.com/mcp" />
```

Rules from the repository: human use works without WebMCP; one state serves the person's controls and the agent's tools; tool mutations are never replayed silently; browser tokens stay in memory.

## Shims and other libraries

- A shim (`button`, `dialog`, `select`, `table`, `sidebar`…) installs under shadcn's path and exports the Fabrials control under shadcn's names. `npx shadcn@latest add @fabrials/<name>` brings one; the list is `https://ui.fabrials.com/r/registry.json`.
- Nothing of another library is offered. When a product needs a component that only another library has, it is a request for the package: `docs/requests.md`.
