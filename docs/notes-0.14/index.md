# Notes for 0.14: what the packages publish

What each package exports, and from where. Folded into `docs/migration-0.14.md`, `DESIGN.md`, `docs/registry.md` and the skill when the release is made.

## Migration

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
| `SPEEDS`, `stepSpeed`, `bufferedEnd`, `keyAction`, `mayAnimate`, `playbackProblem`, `preloadTargets`, `galleryLayout`, `GalleryLayout`, `PlayerAction` | `VideoPlayer`, `AudioPlayer`, `AnimatedImage`, `MediaGrid` and `ImageViewer` decide it inside |
| `clamp`, `zoomLimit`, `ZOOM_STEP`, `focusOf`, `scrollToKeep`, `panDelta`, `isDrag`, `DRAG_SLOP`, `swipeStep`, `SWIPE_DISTANCE`, `dragAxis`, `AXIS_SLOP`, `dragDown`, `closesOnRelease`, `CLOSE_DISTANCE`, `FLICK_SPEED`, `FLICK_DISTANCE`, `isDoubleTap`, `DOUBLE_TAP_TIME`, `DOUBLE_TAP_DISTANCE` | `ImageViewer` and `ZoomPan` |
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

### The products

A copy of each of the eleven was type-checked with the two packed packages, against the version that it has. None of them asks for a name or a prop that this note takes out of the indexes. What stops each is below, and most of it left in 0.13: write the product's name alone, or pass a logo that it already has as `mark` (see [Product names](migration-0.13.md#product-names)).

| Product | Has | What TypeScript says |
| --- | --- | --- |
| Admin, Subsidized | 0.8.2, 0.12 | Nothing |
| Radiant | 0.12 | `duration` of `ShimmerText` goes: `generated-media.tsx:51`, `image-results.tsx:36` (*foundation*) |
| X Tracker | 0.9 | `order` of `DitherCanvas` goes: `banner-art.tsx:18` and `:23` (*media*). `gem`: `(app)/layout.tsx:64`, `signin/page.tsx:30` |
| Spanreed | 0.4 | `gem`: `desktop-shell.tsx:55` |
| OnlyClerics | 0.12 | `DitherGem`: `day-dial.tsx:3` |
| X Wrapped | 0.12 | `DitherGem`: `archive-drop-screen.tsx:14`, `story-deck.tsx:25`. `gem`: `wrapped-app.tsx:276` |
| Palanaeum | 0.12 | `RadiantGlyph`: `assistant-panel.tsx`, `add-account-dialog.tsx`, `glance.tsx`, `welcome.tsx`, `senders.tsx`, `settings.tsx`, `shell.tsx`. `gem`: `shell.tsx:129` |
| Glyphward | 0.12 | `RadiantGlyph`: `SummaryPanel.tsx`, and the `main.tsx` of the options and of the popup. `gem`: the `main.tsx` of the options |
| AI Relay | 0.12 | `FabrialsGem`, `RadiantGlyph` and `gem`: `app-shell.tsx`, `auth-methods.tsx` and the pages `join`, `login` and `setup` |
| Web | 0.12 | `DitherGem`, `FabrialsGem`, `RadiantGlyph`, `GemName`, `RadiantOrder` and `gem`: `header.tsx`, `footer.tsx`, `product-page.tsx`, `lib/nav.ts`, and the pages of the site, `syl`, `spanreed`, `account`, `login` and `reset-password` |

`gem` is the prop of `ProductLockup`. In two branches there is more: Radiant's `feat/night-sky-login` takes the carousel from the index, and X Tracker's `spike/caps-captures-prototype` draws `Starfield`. What a style rule of a product reaches for is in the notes of each area.

### What it costs

What a page downloads for one import, in KB gzip without React, with the bundler of Bun:

| Import | 0.13 | 0.14 |
| --- | ---: | ---: |
| `Button` | 4.0 | 3.7 |
| `Input` | 2.0 | 2.4 |
| `Select` | 48.9 | 49.4 |
| `Dialog` | 26.5 | 26.3 |
| `Toaster` | 12.7 | 17.8 |
| `Command` | 44.1 | 27.7 |
| `SeriesChart` | 136.4 | 7.9 |
| `RecorderPanel` | 72.3 | 45.3 |
| `Conversation`, `ChatMessage` and `ChatComposer` | 51.2 | 40.6 |
| Everything in `@fabrials/ui` | 455.8 | 292.2 |
| Everything in `@fabrials/ai-ui` | 160.8 | 155.6 |

`Toaster` was Sonner and is ours, on the toast of Base UI (*overlays*). The rest of what grew is what the pieces learnt to do.

An app with the two packages and React installs 15 packages in place of 82, and 62 MB in place of 91; its `bun.lock` has 46 lines in place of 182. What went is `recharts`, `sonner`, `cmdk`, `embla-carousel-react`, `react-resizable-panels` and all they brought. The library of the carousel is 0.6 MB, and that of the panes 3 MB.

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

## Design

Sentences of `DESIGN.md` to change, with the replacement.

- Figures and technical drawings, the row of the ruler: "Forty ticks, or as many as `ticks` says, taller every 5 and 10" becomes "Forty ticks, taller every 5 and 10".
- Components, Patterns: "ResizablePanelGroup" becomes "ResizablePanelGroup (from `@fabrials/ui/resizable`, with `react-resizable-panels` in the app)".
- Components, Media, at the end: ", Carousel (from `@fabrials/ui/carousel`, with `embla-carousel-react` in the app)". The list does not name it today.
- Using the system in a product, a sentence on the page itself, which the packages never style: "An app without Tailwind gives `body` its `background`, its `color` and `font-family: var(--fui-font-sans)`; the installation guide has the rule."
- The same section, a sentence after the style sheets: "The indexes hold what a screen is written with. What stands on a library of its own, or is only for some apps, has an address: `/carousel`, `/resizable`, `/spreadsheet`, `/export`, `/dither`, `/moon`, `/button-variants`, and `@fabrials/ai-ui/markdown`."

## Catalogue

Done in the tree. No route is new and none disappears.

- Each entry names what is still exported, and a test holds it to that. The snippets of `carousel`, `resizable`, `export` and `markdown-helpers` import from the address of each, and the page of the first two says which library to install.
- The rows of what left are gone: the parts of `BulkActions`, `ticks`, `absoluteFormat`, `plain`, the nine props of `NumberTicker`, `canRecord` and the rest of the helpers.
- The installation guide has a table of the addresses, with the library that two of them need, and a test holds it to `exports`. It says how to give the page the type and the colours of the theme too: an app without Tailwind that followed the guide had its controls in Times.

## Skill

`references/components.md`. Where the notes of another area have the whole row, only the names to leave out are here.

The imports at its start (`:7` to `:14`):

```ts
import { Button, PageHeader, Table, toast } from "@fabrials/ui";         // components, hooks and the helpers of a screen
import { ChatComposer, ChatMessage } from "@fabrials/ai-ui";             // needs @fabrials/ai-ui/styles.css
import { buttonVariants } from "@fabrials/ui/button-variants";           // class names alone, for a server component
import { Carousel, CarouselContent } from "@fabrials/ui/carousel";       // the app installs embla-carousel-react
import { ResizablePanelGroup } from "@fabrials/ui/resizable";            // the app installs react-resizable-panels
import { readSpreadsheet } from "@fabrials/ui/spreadsheet";              // a CSV or an .xlsx into what Spreadsheet draws
import { downloadFile, svgToPng } from "@fabrials/ui/export";            // downloading and copying, no DOM until called
import { STORM_RAMP, seeded } from "@fabrials/ui/dither";                // the drawing engine, no DOM
import { lunarPhase, moonLitPath } from "@fabrials/ui/moon";             // the maths of the moon, no DOM
import { calloutOf, textDirection } from "@fabrials/ai-ui/markdown";     // the half of a markdown pipeline that is not React
```

And a line under it: "What has no row below is not public. `@fabrials/ui/internal` belongs to `@fabrials/ai-ui` and can change in any version: never import from it."

Which component to use:

- `:48`: "`ResizablePanelGroup` + `ResizableHandle label`, from `@fabrials/ui/resizable`".
- `:78`: "A date that must not drift (a list row) | `LocalTime format="shortDate"`, with a `timeZone` when it is part of what is said".

The rows of the pieces, what goes and what comes in its place:

- `:97`, Input: "`countText(value, unit, locale)` counts the same way before you send" in place of the sentence on `countText`, `countLevel`, `countMilestone` and `countLimit`.
- `:98`, Field: without `FieldCount`, which the row in the notes of *controls* still names.
- `:113`, Dropzone: without `acceptsFile`, `sortFiles`.
- `:122`, Toggle: `variant` is `default` or `outline`.
- `:125`, ButtonGroup: add "`buttonGroupVariants` is its classes, for a group that you draw".
- `:153`, Dialog; `:154`, AlertDialog; `:158`, DropdownMenu; and the new row of Drawer: name `DialogPortal`, `DialogOverlay`, `AlertDialogPortal`, `AlertDialogOverlay`, `AlertDialogHeader`, `AlertDialogMedia`, `AlertDialogFooter`, `DropdownMenuPortal`, `DropdownMenuGroup`, `DrawerPortal`, `DrawerOverlay` and `DrawerSwipeHandle`: "the content brings its portal and its veil; these are for a frame of your own".
- `:179`, Item: without `ItemControl`: "`ItemActions` holds what acts in the row, above the stretched target".
- `:194`: "`groupByRecency(items, getDate, now, { labels, timeZone })`", without `RECENCY_LABELS`.
- `:212`, ResizablePanelGroup: "from `@fabrials/ui/resizable`", and add `ResizablePanel`, `ResizableHandle`, `useResizableGroupRef`, `ResizableLayout`.
- `:213`, NavigationMenu: name `NavigationMenuIndicator`, `NavigationMenuPositioner` and `navigationMenuTriggerStyle` (the classes of its trigger, for a link that stands beside one).
- `:214`, Sidebar: `useSidebar()` in place of `useSidebarSide`: "`useSidebar()` gives `open`, `isMobile` and `toggleSidebar` to what stands inside the provider".
- `:229`, `useCopy`: without `copyState` and the sentence on it.
- `:232`, Carousel: "from `@fabrials/ui/carousel`"; add `useCarousel()`, which gives the `api` of Embla to what stands inside.
- `:242`, Meter: without `(`ticks`, 40)`.
- `:245`, ActivityStrip: without `activityLevel`.
- `:247`: "`RelativeTime` (`now`, `timeZone`, `style`, `absoluteAfterDays`), `formatRelativeTime` | "3 minutes ago" with the exact date in a `time` element. `now` (a fixed number stops the timer) and `timeZone` make it the same on a server. For a date and not an age, `LocalTime`".
- `:248`, NumberTicker: "A total that is there at first paint, as text, and whose changed digits roll in 240 ms; it jumps under reduced motion. `format` writes all of it, with its currency or its unit". `rollIn` goes, which the row in the notes of *data* still names.
- `:267`: "`BulkActions` | `count` and what can be done with it, in one bar. It draws nothing until `count` is at least 1; `keepMounted` keeps the region for a status that announces the first row". The rest of the row goes.
- `:302`, LocalTime: "`formatDate` is the pure half", without `formatLocalTime` and `localTimeIso`.
- `:304`, `useHotkeys`: without `matchHotkey`, `parseHotkey`, `isTypingTarget` and `isControlTarget`; `ariaKeyshortcuts` stays.
- `:308`, `useResolvedTokens`: without `colorToRgba`.
- `:312`, LabelsProvider: without `useProvidedLocale` and `localeTag`.
- `:313`, ThemeProvider: without `themeRuntime`, `themeConfig` and `THEME_STORAGE_KEY`.
- `:314` (`useOverflowTabStop`) and `:316` (`useSlow`): the rows go.
- `:317`, what a server component calls: `formatCount`, `formatMoney`, `formatBytes`, `formatDuration`, `formatDate`, `formatRelativeTime`, `plural`, `countText`, `groupByRecency`, `avatarInitials`, `avatarTint`, `fileTypeLabel`, `placeholderText`, `placeholderList`, `toISODate`, `parseISODate`, `languageMark`, `clockOffset`. The row of the formatters in the notes of *foundation* ends at `plural`: `numberFormat`, `dateFormat`, `relativeFormat` and `pluralRules` are private.
- `:330`, `useClipPlayer`: add "`load` throws a `ClipError`: `clipFailureOfStatus(response.status)` is its kind, and `clipRetryable(kind)` says whether to offer it again".
- `:332`, `useSpeech`: without `speechChunks` and `matchVoice`.
- `:350` (`highlightCode`, `packageCommand`): the row goes.
- `:375`, the engine in `@fabrials/ui/dither`: `paintRampField`, `ditherLumaToRamp` and `ditherChannels` paint; `stormField`, `stormBandField`, `fbm`, `valueNoise` are fields; `STORM_RAMP`, `DITHER_BACKGROUND` and `BAYER_8` are its constants; `seedFrom(text)` and `seeded(seed)` make a drawing that is the same every time; `coverFit`, `containFit`, `luma`, `toneLuma`, `desaturate`, `mixHex`, `hexToRgb` and `rgbToHex` are its arithmetic.
- New, in place of the paragraph on `MoonPhase` and `Starfield`: "`@fabrials/ui/moon` is the maths of a moon that you draw: `lunarPhase(date)`, `lunarPhaseName`, `moonIllumination`; the paths `moonLitPath` and `moonShadowPath` in a drawing of `MOON_CX`, `MOON_CY` and `MOON_R`; the variants `MOON_VARIANTS`, `moonVariant`, `isMoonVariantId`, `pickMoonVariant`, `moonVariantCaption`, `moonVariantStrength`; and `moonFrame`, all of it at once".
- `:393`, ToolCall, and `:398`, ActivityDisclosure: without `toolCallLabel`, `toolPayload` and `ActivityIcon`, which the rows in the notes of *work* still name. `searchPhase({ pending, streaming, isLast })` says whether the searches of an answer are `searching`, `reading` or `done`.
- `:396`, the citations: add `useCitation` (a chip of your own and its source mark each other), `useLinkPreview`, `sourceLabel` and `hostnameFromUrl`.
- A row for `useArrivals(ids)`: "Which rows of a list are new since it was first drawn, for the class `fui-rise`".
- A row, "Deprecated, and gone in 0.15: do not write them": `formatAbsoluteTime`, `formatLocalTime`, `formatCountdown`, `formatTokens`, `ApiKeyForm`, `RoutingExplanation`, `RoutingPolicyForm`, with what to write instead (the table above).

`references/layout.md:110`: "`ResizablePanelGroup`" is "`ResizablePanelGroup` (from `@fabrials/ui/resizable`)".

## Third party

`THIRD_PARTY.md` is written again, and it ships in both packages. It names the modules of each project, and has each licence once with every copyright line, copied from the projects' own files. `docs/provenance.md` is gone: what a reader of the licence needs is in that page, and what the repository remembers of its own products is in its history.

- `README.md:65` still links to `docs/provenance.md`: "Code and recipes adapted from other projects keep their notices; see [THIRD_PARTY.md](THIRD_PARTY.md)."
- What the notes of the other areas ask of `docs/provenance.md` (*chat*, *charts*, *media*, *overlays*, *work*) falls with it.
- The number ticker comes from beUI (MIT, Saurabh Chauhan). Spectrum UI (Apache-2.0), which the repository named alone, installs it from there and has changed it.
- Two origins have no licence file of their own, and the page says so: command-score, whose package says MIT, and OpenJDK's Duke, whose project says "New BSD license".

## Requests

- "Move `recharts`, `embla-carousel-react`, `cmdk` and `react-resizable-panels` to optional peers or subpaths" (the audit of 0.11): done.
- "Remove deprecated names" (the same): what is left is the table *Deprecated, and gone in 0.15*.
- Seen and left: the handle between two panes takes a finger 24 px around its line, and `AGENTS.md` asks for 44. At 44 it would take 22 px of the pane on each side, where the end of a row or a scroll bar can be. A product sets `resizeTargetMinimumSize` on the group.

## Tokens

None needed. `--fui-ticker-duration` and `--fui-ticker-delay`, which `NumberTicker` set on itself, are gone with the props that wrote them.

## After the merge

- **The two lists keep the beginning of their headings.** `docs-coverage.test.ts` reads the tables under `### What left …` and `### What arrived …`, here or, when this folder is gone, in `docs/migration-0.14.md`. Names are read from the first cells.
- **Six pictures have no test**: `tests/visual/foundation.spec.ts-snapshots/commands-bulk-parts-*.png`.
- **Joining with *site***, tried on its commit `a9849597`: after this, its types, its lint, its generators, its 505 tests and its build pass.
  - What it deletes stays deleted: `components/ui/*`, `components/ui-demos*.tsx`, `components/examples/controls-012.tsx` and `components/specimens/metrics-and-patterns.tsx`.
  - `lib/ui-catalog.ts`: its groups and its sentences, with the lists of names of here.
  - `scripts/generate-shims.ts`: `coveredPrimitives(await fabrialsModules())` and `shimSource(shim)`, and no copy into `components/ui`.
  - The carousel comes from its address in `examples/carousel.tsx`, `demos/media.tsx` and `specimens/media.tsx`, and the panes from theirs in `demos/layout.tsx` and `specimens/layout.tsx`.
  - `demos/helpers.tsx`: a paragraph with the answer in place of `speechChunks`, and `useClock(1000)` in place of `subscribeTick`. `demos/numbers.tsx`: the paragraph with `absoluteFormat` goes. `docs/[slug]/page.tsx`: the `CodeBlock` with the library to install has `language="bash"`, and no `variant` or `label`.
  - Then `bun run registry:build`.
- **Joining with *guards***, tried on its commit `60e9e896`: `chart.tsx` has its `labels`, and keeps `/* @__PURE__ */` before `memo`. In `default-locale-bench.stories.tsx`, its commas and the lines of here. In the unit tests, its assertions, its import from `./read-styles` and the other imports of here, with no line for `formatClock`, `firstDayOfWeek` and `sourcesLabel` in `default-locale-probe.tsx`.
- **What the other notes say that is no longer so**, for whoever folds them:

| Note | Says | Now |
| --- | --- | --- |
| *foundation* | `formatClock(seconds)` goes in 0.15 | It is gone |
| *foundation* | `numberFormat`, `dateFormat`, `relativeFormat` and `pluralRules` are for components of your own, in *Migration* and in the row for the skill | Private. `formatCount`, `formatDate`, `formatRelativeTime` and `plural` keep their `Intl` objects; for another format, `Intl` itself |
| *data* | `suffix` and `rollIn` of `NumberTicker`, in *Migration* and in the row for the skill | Gone. The row is under *Skill* here |
| *data* | "Forty ticks, or as many as `ticks` says" | Forty |
| *data* | The idea of the ticker is Spectrum UI's, and its row in `THIRD_PARTY.md` stays | It is beUI's, and so says the row |
| *code* | `backspaceAtCaret` does what `backspaceAtCaretWithoutSegmenter` did | Private |
| *work* | `searchLabel`, `searchDoneLabel` and `reasoningLabel` among what changed, `useWorkTime` once a second, and `toolCallLabel`, `toolPayload` and `ActivityIcon` in two rows for the skill | Private |
| *chat* | `attachmentDetail` has a space where it had a dot | Private: the words are those of `Attachments` |
| *controls* | `FieldCount` in the row of Field | Gone |
| *live* | `useSlow` keeps its row until it leaves | It left |
| *shell* | To decide: `BulkActions`, one piece or three parts | One piece |
| *charts*, *media*, *overlays*, *work* | Rows for `docs/provenance.md` | The document is gone |
