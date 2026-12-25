# Notes for 0.14: what the packages publish

What each package exports, and from where. Folded into `docs/migration-0.14.md`, `DESIGN.md`, `docs/registry.md` and the skill when the release is made.

## Migration

An index publishes what a product writes in its own code: components, hooks, the few helpers a product calls, and the types of all of them. What only our own modules and tests used is private now. No product imported any of what follows, unless a line says so.

### What left the index of `@fabrials/ui`

| Export | Instead |
| --- | --- |
| `SPEEDS`, `stepSpeed`, `bufferedEnd`, `keyAction`, `mayAnimate`, `playbackProblem`, `preloadTargets`, `galleryLayout`, `GalleryLayout`, `PlayerAction` | `VideoPlayer`, `AudioPlayer`, `AnimatedImage`, `MediaGrid` and `ImageViewer` decide it inside |
| `clamp`, `zoomLimit`, `ZOOM_STEP`, `focusOf`, `scrollToKeep`, `panDelta`, `isDrag`, `DRAG_SLOP`, `swipeStep`, `SWIPE_DISTANCE`, `dragAxis`, `AXIS_SLOP`, `dragDown`, `closesOnRelease`, `CLOSE_DISTANCE`, `FLICK_SPEED`, `FLICK_DISTANCE`, `isDoubleTap`, `DOUBLE_TAP_TIME`, `DOUBLE_TAP_DISTANCE` | `ImageViewer` and `ZoomPan` |
| `acceptsFile`, `sortFiles`, `carriesFiles`, `draggedFilesRefused` | `accept`, `maxSize` and `maxFiles` of `Dropzone`, `DropOverlay` and `useAttachments`, which report each refused file with its reason |
| `isSameDay(a, b)` | `toISODate(a) === toISODate(b)` |
| `matchesDate`, `firstDayOfWeek` | `disabled` and `weekStartsOn` of `Calendar`, `DatePicker` and `DateRangePicker`. The week of a reader starts where their locale says unless `weekStartsOn` is given |
| `recencyGroupFor`, `RECENCY_LABELS` | `groupByRecency(items, getDate)`, with your own words for some or all of its buckets in `labels` |
| `numberFormat`, `dateFormat`, `relativeFormat`, `pluralRules` | `formatCount`, `formatMoney`, `formatDate`, `formatRelativeTime`, `plural`. They arrived in the notes of the formatters, for components of your own, and are taken back: a component of yours calls those five, or `Intl` |
| `localeTag`, `useProvidedLocale` | `useLocale(own)`, which every formatter takes |
| `localTimeIso(value)` | `<LocalTime>` writes its `dateTime`; `new Date(value).toISOString()` for a `time` of your own |
| `FieldCount`, `FieldCountProps`, `countId`, `countLimit`, `countLevel`, `CountLevel`, `countMilestone`, `CountMilestone`, `countReading`, `countWords`, `countGraphemes`, `canSegment`, `COUNT_LABELS`, `COUNT_NEAR`, `mergeDescribedBy` | `count` on `Input` and `Textarea` is the counter under a field. For another control, write `countText(value, unit, locale)` in its `description` |
| `sliderDecimals` | `Slider` works its decimals out from `step` |
| `canonicalSize` | every `size` takes `md` and `default` for the middle one. The types `ControlSize` and `SizeWord` stay, because the props name them |
| `highlightCode`, `highlightedLanguages`, `SyntaxToken`, `SyntaxKind` | `CodeLines` draws highlighted code in a frame of your own, and `CodePanel` in ours |
| `packageCommand`, `PACKAGE_MANAGERS`, `PackageManager` | `PackageInstall` writes the command of each package manager |
| `segmentText`, `diffWords`, `TextSegment` | `MarkedText` cuts a text by its `ranges`; `TextDiff` compares `before` with `after`, or draws the `parts` it is given |
| `insertAtCaret`, `backspaceAtCaret`, `CaretEdit`, `neighbourKey`, `KeyBox`, `KeyDirection` | `OnScreenKeyboard` with a `target` writes at the caret and moves between its keys |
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
| `COUNTDOWN_MARKS`, `COUNTDOWN_THRESHOLDS`, `crossedMark`, `deadlineTime`, `remainingMs()`, `toneOf`, `wholeSeconds` | `useCountdown(deadline, { offset, marks, thresholds })` returns `remainingMs`, `seconds`, `tone` and `crossed` |
| `columnName`, `cellAddress`, `parseAddress`, `asCell`, `cellText`, `cellKind` | `Spreadsheet` names and draws its cells. The five types of a workbook stay |
| `useResizablePanelRef`, `ResizablePanelHandle`, `ResizableGroupHandle` | `useResizableGroupRef()` sets the layout of every pane. For one pane, `usePanelRef` of `react-resizable-panels`, which the app installs itself now |
| `formatClock(seconds)` | `formatDuration(seconds * 1000)`. The note of the formatters gave it until 0.15 |

### What left the index of `@fabrials/ai-ui`

| Export | Instead |
| --- | --- |
| `ActivityIcon`, `reasoningLabel`, `searchLabel`, `searchDoneLabel`, `searchStepLabel`, `countSearches` | `ActivityDisclosure`, `ReasoningDisclosure`, `SearchStepsDisclosure` and `SearchStepList` draw the icon and write the sentence, from `icon`, `phase`, `steps` and `labels`. `searchPhase` stays: Radiant calls it |
| `agentActivities` | the `activity` of `AgentThinking`, with your words in `labels` or `label` |
| `useWorkTime` | `startedAt` on `AgentThinking` and on the rows of `activity`, which show the time themselves |
| `toolCallLabel`, `toolPayload`, `ToolPayload` | `ToolCall`, with your sentences in `labels` |
| `sourcePath`, `sourcesLabel` | `Sources`, with `label` or `labels.count`; `SourceCard` writes the second line of a source |
| `codeFilename` | `filename` on `CodeBlock`. Without it the file takes its name from the language, as before |
| `useCopyToClipboard()` | `useCopy({ resetAfter: 2000 })` of `@fabrials/ui`: `copied` is `status === "copied"`. `copy(text, write)` takes a `write` of your own as before |
| `reduceAttachments`, `EMPTY_ATTACHMENTS`, `toAttachmentItems`, `isUploading`, `clampProgress`, `hasPreview`, `createLimiter`, `uploadErrorText`, `failureMessage`, `DEFAULT_ATTACHMENT_LABELS`, `AttachmentAction`, `AttachmentState`, `Limiter` | `useAttachments`: its `entries`, `items` and `uploading`, and its options `accept`, `maxSize`, `concurrency` and `labels`. `AttachmentsError` stays |
| `attachmentCategory`, `AttachmentCategory`, `attachmentDetail`, `formatPercent` | `Attachments` and `AttachmentChip` write the type, the size and the percentage. For text of your own, `fileTypeLabel` and `formatBytes` of `@fabrials/ui` |
| `END_THRESHOLD`, `scrollButtonName`, `ConversationMetrics` | `threshold` on `Conversation`, 48 px by default; `ConversationScrollButton` with `labels`. A key of your own reads `atEnd`, `unread` and `hasNew` from `useConversation()` |
| The types `Capabilities`, `ProviderDescriptor`, `MigrationSelection` | nothing: no piece takes one. The other types of the relay stay, and `contracts.ts` still has the three |

`useCitation` and `useArrivals` stay although no product writes them. They are hooks and nothing replaces them: the first joins a chip of your own to its source, the second says which rows of a list are new, for `.fui-rise`.

### What left the other addresses

| Export | Instead |
| --- | --- |
| `parseXml`, `XmlNode`, `unzip`, `isDateFormat`, `formatNumber`, `serialToDate`, `detectDelimiter`, `csvNumber`, `parseCsv`, of `@fabrials/ui/spreadsheet` | `readSpreadsheet`, `readXlsx` and `csvToSheet`, which stay there with `SpreadsheetError` and the types |

### Props and pieces that went

No product wrote any of these.

| Was | Now |
| --- | --- |
| `Toggle variant="plain"`, `toggleVariants({ variant: "plain" })` | `ComposerToggle` was its one user and is a `ComposerButton` now. For a pressed key with a look of your own, `Toggle` from `@base-ui/react/toggle` |
| `NumberTicker` `rollIn`, `startOnView`, `stagger`, `duration`, `blur` | A number that is there when the page opens is there at once, and one that changes rolls in 240 ms. A figure that counts up to itself moves with no cause, which `DESIGN.md` rules out; 0.12 kept it behind `rollIn` and nobody asked for it. `--fui-ticker-duration` and `--fui-ticker-delay` do nothing now |
| `NumberTicker` `prefix`, `suffix`, `pad` | `format` writes all of it: ``format={(value) => `$${value}`}``, or with `formatMoney` and `formatBytes` of the package. `prefix` is an attribute of HTML too, so TypeScript does not point at one that is left behind |
| `NumberTicker` `digitClassName` | `className` on the ticker: the digits take the size, the weight and the ink of what surrounds them |
| `Meter` `ticks` | nothing: a ruler has forty parts, whose tallest ticks are the quarters |
| `ItemControl` | `ItemActions`, which stands above the stretched target too and lays out what it holds. In a grid of your own, `position: relative; z-index: 1` on the control is all `ItemControl` was |
| `BulkActionsRoot`, `BulkActionsStatus`, `BulkActionsContent` | `BulkActions`: the count and what can be done with it, in one bar. Where the count stands in a title row and the actions in a form under it, that is a `<span role="status">` with your sentence and a `<div role="group" aria-label="…">` in your own layout. Keep the span in the page at a count of 0 (visually hidden), so that the first selection is announced, and `hidden` on the group while nothing is selected |
| `RelativeTime` `absoluteFormat` | `LocalTime`, whose `format` takes the same `Intl` options and the names `"shortDate"` (no year when it is this one) and `"message"` (the hour today, the day before): `<LocalTime value={date} format="shortDate" timeZone="Europe/Madrid" />` |

### What stands on a library you install

What stands on a library that few apps need has an address of its own, and the app that uses it installs the library: it is an optional peer, so nothing asks for it until something imports the address.

| Import from | What | Install with it |
| --- | --- | --- |
| `@fabrials/ui/carousel` | `Carousel`, `CarouselContent`, `CarouselItem`, `CarouselPrevious`, `CarouselNext`, `useCarousel`, and the types `CarouselApi` and `CarouselLabels` | `embla-carousel-react@^8.6.0` |
| `@fabrials/ui/resizable` | `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle`, `useResizableGroupRef`, and the types `ResizableLayout`, `ResizablePanelGroupProps` and `ResizableHandleProps` | `react-resizable-panels@^4.27.7` |

The styles are in `@fabrials/ui/styles.css` as before. If you installed a shim of these, install it again, which brings the library too: `npx shadcn@latest add @fabrials/carousel @fabrials/resizable`. The index cannot keep the old names as aliases: a bundler looks for a library before it drops what nobody uses, so every app would need both.

### What has one address now

These were in the index and on a subpath. Only the subpath is left.

| Import from | What |
| --- | --- |
| `@fabrials/ui/moon` | `lunarPhase`, `lunarPhaseName`, `moonIllumination`, `moonFrame`, `moonLitPath`, `moonShadowPath`, `moonVariant`, `moonVariantCaption`, `moonVariantStrength`, `pickMoonVariant`, `isMoonVariantId`, `MOON_VARIANTS`, `MOON_CX`, `MOON_CY`, `MOON_R`, and the types `LunarPhaseName`, `MoonFrame`, `MoonRarity`, `MoonVariant`, `MoonVariantId`. Radiant imports them from here already |
| `@fabrials/ai-ui/markdown` | `calloutOf`, `calloutKind`, `CALLOUT_KINDS`, `textDirection`, `normalizeMath`, and the type `CalloutParse`. The type `CalloutKind` is in both, because `MarkdownCallout` takes it |
| `@fabrials/ui/export` | `downloadFile`, `fileStem`, `serializeSvg`, `svgToPng`, `copyImage`, `copyText`, `ExportError`, and the types `ExportErrorCode`, `SerializeSvgOptions`, `SvgToPngOptions` |
