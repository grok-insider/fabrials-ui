# Notes for 0.14: the foundation

What the look and the shared code change for a product. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### The look

Every product sees these on upgrading, without touching code.

- **Flat.** Gradients, bevels, gloss, inner shadows and resting shadows are gone. A plate separates from the page by its tone, a field is a well with a quiet edge, and only what floats casts a shadow.
- **Light theme.** Plates are light grey (`#f4f4f4`) on the page (`#fbfbfb`) and fields are white, so a field reads as a well. In dark, plates are `#111111` on `#050505` and what floats is `#181818`.
- **The edge of a field** is quieter at rest (about 1.5:1 against its surroundings) and becomes the 3:1 edge under the pointer, when the reader asks for more contrast (`prefers-contrast: more`) and, always, on check boxes, radios and switches. A host that needs 3:1 on every field at rest sets `--fui-control-border: var(--fui-control-border-strong)`.
- **The label voice is the sans** with tabular figures, at 12 px. Plex Mono is for what a person copies: code, commands, addresses, identifiers, keys and one-time codes. A host that sets `.fui-label` or `.fui-eyebrow` in tracked capitals should drop that rule: it was written for the mono voice.
- **`destructive` is a solid red button.** It was a faint red tint with red words. It belongs on the click that destroys something; the button that only opens the question is `outline` or `ghost`.
- **The series have other hues.** `--chart-1` to `-5` are blue, sky, violet, pink and olive, where they were blue, green, amber, red and violet: none of them reads as a state any more. A host that borrowed one for a state takes the state's own: `--success`, `--warning` or `--destructive`.
- **Lines are see-through.** `--border`, `--input` and `--fui-control-border` carry alpha, so one value works on the page, a plate and a menu. A script that reads one gets `#0000001f` where it got `#dbdbdb`, and an outline button shows what is under it.
- **One sign per state.** The current row of a sidebar is a fill and no longer also a weight, a shadow and a bar. The bar is still there for a host that sets `--fui-sidebar-active-bar`, and forced colours always draw it.
- **The filament.** The working light is warm, ember to white heat, and is the only thing that glows. It turns on the compositor: a page with an agent at work does about thirty times less on its main thread.
- **Pressing** a control changes its fill at once and lets go in 150 ms. Nothing moves, lifts or blurs.
- **Sizes.** Small, default and large controls are 32, 40 and 44 px everywhere. A large toggle group or theme switcher is 44 px as a whole (it was 50 with its padding), so it lines up with a button; what a finger can hit is still 44 px.

### Code

- `Spinner` is one mark. `variant` (`dots`, `bars`, `grid`, `line`) and the type `SpinnerVariant` are gone; delete the prop. The mark is a `<span>`, no longer an `<svg>`: `className` sizes still work, SVG attributes do not. With `aria-hidden` it says nothing, so `label=""` and `role="presentation"` can go.
- `ShimmerText` keeps `children`, `as` and `tone`. `duration`, `spread` and `variant="letters"` are gone; delete the props. The words breathe between full and muted ink.
- `AgentThinking`: `shimmer` keeps its meaning. The label no longer takes a duration.
- `WorkingLight` takes `state="failed"`: the light gutters once and goes out in under a second. The inner bloom element is gone, so `.fui-working-light-bloom` matches nothing.
- `Tooltip`, `TooltipTrigger`, `TooltipContent` and `TooltipProvider` moved to a module of their own; the import from `@fabrials/ui` does not change. A field with a key inside it (`PasswordInput`, `SearchInput`, `NumberField`) no longer carries the tooltip's 28 KB.
- **One family of formatters.** The value comes first, the options after it, and English is the language when none is given. The `Intl` formatters behind them are kept instead of made again for each value, so a list of 500 dates costs 2 ms where it cost 70.

  | Write | To get |
  | --- | --- |
  | `formatCount(12840, "es")`, `formatCount(12840, { compact: true })` | 12.840, 12.8K |
  | `formatMoney(12.5, { currency: "EUR", locale: "es" })` | 12,50 € |
  | `formatBytes(1536, { locale, unknown: "Unknown size" })` | 1.5 kB |
  | `formatDuration(ms)`, `{ style: "short" }`, `{ style: "spoken" }`, `{ round: "up" }` for what is left | 1:04:59, 1h 04m, 1 hour 4 minutes 59 seconds |
  | `formatDate(value, { format: "message", locale, timeZone, now })` | 09:31, or Sep 26, 09:31 on another day |
  | `formatRelativeTime(date, { now, locale, timeZone })` | 3 minutes ago |
  | `plural(count, forms, locale)` | 3 sources (unchanged) |

  - These still work and go in 0.15: `formatBytes(locale, bytes)`, `formatRelativeTime(date, now, locale, options)`, `formatLocalTime(value, format, options)`, `formatAbsoluteTime(date, locale, format, options)`, `formatClock(seconds)` and `formatCountdown(ms, locale, options)`.
  - These are gone: `formatRecordingClock(ms, locale)` is `formatDuration(ms, { locale, hours: "never" })`; `spokenClock(seconds)` is `formatDuration(seconds * 1000, { style: "spoken" })`; from `@fabrials/ai-ui`, `formatWorkTime(ms)` is `formatDuration(ms, { style: "short" })`, `formatElapsed(ms)` is `formatDuration(ms)`, and its `formatBytes(bytes, locale)` is `formatBytes(bytes, { locale })` from `@fabrials/ui`.
  - `formatBytes` no longer throws for a size nobody knows: it writes `unknown`, which is nothing by default. What rounds to a full step is the next unit: 1 MB, not 1,024 kB.
  - `formatRelativeTime` counts days on the calendar of its `timeZone`, so "yesterday" is the day before and never the one before that, and a time that rounds to a full unit is said in it: 1 hour ago, not 60 minutes ago. A week, a month and a year are numbers: 1 week ago, not last week.
  - An amount that rounds to nothing has no sign: a balance of -0.003 is $0.00, not -$0.00.
  - An attachment writes its size as `FileSize` does (1.5 kB, where it was 1.5 KB). The time an agent has worked, the player's clock and what its seek bar says aloud follow the language of `LabelsProvider`.
  - `LabelsProvider` now reaches the pieces that only took their words as props: the composer (`composer`: label, placeholder, send, queue, stop), `ComposerSelect` (`composerSelect`), the jump key and the rail of a conversation (`conversationScrollButton`, `conversationCheckpoints`), `EditableMessage` (`editableMessage`), `ReadAloudAction` (`readAloud`), `SuggestionChips` (`suggestionChips`), `ToolCall` (`toolCall`), `useAttachments` (`uploads`) and `VoiceInputButton` (`voiceInput`). A prop still wins.
- `useHotkeys` leaves alone a key pressed behind an open dialog, menu or list. A key that must also work there, such as the one that closes the palette it opened, says `inOverlays`: `useHotkeys({ "mod+k": { handler, inOverlays: true } })`. `ignoreInOverlays: false` turns the rule off for a whole map.
- Keep the `labels` of a `LabelsProvider` in a constant. Many more pieces read them now, and an object written in the JSX draws every one of them again on each render of the host.
- `useClock` lives in `@fabrials/ui` and takes the interval, a minute by default; `@fabrials/ai-ui` still exports it. `RelativeTime` listens to the same clock, so a page has one timer for each interval and none while it is hidden.
- `groupByRecency` writes the months in English when it is given no locale, as everything else does.
- `fileTypeLabel` calls the Office types XLSX, DOCX and PPTX when a file has no name; it said VND.
- New for components of your own: `numberFormat`, `dateFormat`, `relativeFormat` and `pluralRules`, the kept `Intl` formatters themselves. `numberFormat("es", { maximumFractionDigits: 1 }).format(value)`.
- A product that has `lucide-react` or `@base-ui/react` of its own raises them to `^1.95.0` and `^1.10.0` in the same change. Its lock file must then name one version of each: with Bun an older one stays beside the new one, without a message.
- A script that reads a token with `getComputedStyle` still gets one plain colour. A script that parses `tokens.css` as text finds each colour once in the source and compiled in `dist`.

### Styles

- Tokens that are gone, with nothing to replace: `--fui-bevel`, `--fui-highlight`, `--fui-pressed`, `--fui-shadow-well`, `--fui-sheen`, `--fui-sheen-soft`, `--fui-switch-thumb`, `--fui-sidebar-active-shadow`, `--fui-text-3xl`, `--fui-text-display-lg`.
- `--fui-button-image` and `--fui-button-shadow` do nothing any more: delete the lines that set them.
- Also gone: the class `.fui-sparkline-hatched` and the keyframes `fui-spin`, `fui-pulse`, `fui-light-turn`, `fui-progress-turn`, `fui-pixel*` and `fui-shimmer*`.
- `--fui-shadow-xs` and `--fui-shadow-sm` are still declared, and transparent.
- New tokens: `--fui-field`, `--fui-fill`, `--fui-fill-hover`, `--fui-fill-press`, `--fui-control-border-strong`, `--fui-light-ink`, `--fui-shade`, `--fui-text-control`, `--fui-duration-spring`, `--fui-duration-loop`. In Tailwind: `bg-field`, `bg-fill`, `bg-fill-hover`, `bg-fill-press`, `border-control-border-strong` and `border-separator`. The size of a small control is `text-(length:--fui-text-control)`.
- The parts of the stylesheet are now one per family of components (`button.css`, `sidebar.css`). Only the layout of the source changed: the shipped `styles.css` is one file, in the same layers.

### The packages

- The declarations name their neighbours with the extension, so a project on `node16` or `nodenext` gets the types it could not find before.
- `verify.mjs` and `integrity.mjs` are no longer in the npm package, where they had nothing to check. A copy in a `vendor/` folder still brings them.
- `bun run vendor` takes the folder with the product's `package.json` in place of a name (`bun run vendor ../../radiant --write`), builds the packages first, copies the ones that file depends on and leaves no backup folder behind. Delete the old `.fabrials-backup-*` folders.

## Design

`DESIGN.md` already holds these: Colour, Type, Shape, Motion and the filament.

## Catalogue

Done in the tree: `Spinner`, `ShimmerText`, the overlay tokens, the sidebar tokens, and the formatters under File size, Relative time, Local time, Countdown and Labels and locale.

## Skill

- `references/components.md`, Spinner: "One busy mark. `<Spinner label=\"Refreshing\" />` says its label as a status; `<Spinner aria-hidden />` beside words that already say it."
- `references/components.md`, ShimmerText: "Words that name what is happening now; `tone=\"light\"` for the line that names an agent at work. One line per answer."
- `references/components.md`, NavigationMenu: name `NavigationMenuPositioner` among its parts.
- `references/components.md`, a row for the formatters: `formatCount`, `formatMoney`, `formatBytes`, `formatDuration`, `formatDate`, `formatRelativeTime`, `plural`: "Value first, options after. English without a locale. Safe on a server." And `numberFormat`, `dateFormat`, `relativeFormat`, `pluralRules`: "The kept `Intl` formatters, locale first. Use them instead of `new Intl.…` inside a component."
- `references/components.md:191` (`FileSize`, `formatBytes`), `:247` (`RelativeTime`), `:273` (`Countdown`), `:302` (`LocalTime`) and `:317` (the server-safe helpers): the new names, without `formatAbsoluteTime`, `formatLocalTime`, `formatClock` and `formatCountdown`.
- `references/style-rules.md`: the fills (`--fui-fill`, `-hover`, `-press`), the field surface and the two control edges; mono only for what is copied exactly; no resting shadow of any kind.

## For the products

- Radiant draws the callouts of its lessons with series colours (`src/app/features.css:540-549` and `658-676`): `tip` and `example` take `--success`, `warning` and `key` `--warning`, `important` `--brand`.
- Buttons with `variant="destructive"` that open a question: `web` `components/urithiru/bot-actions.tsx:23` and `34`; Radiant `surface-catalog.tsx:112`, `app-sidebar.tsx:584` and `617`, `memories-manager.tsx:349`; Spanreed `migration.tsx:148`, `accounts.tsx:223`; AI Relay `accounts/page.tsx:849`.
- `--fui-button-image` or `--fui-button-shadow` is set in Palanaeum `src/web/app.css:306`, `web` `app/globals.css:307`, `316` and `317`, Radiant `src/app/globals.css:301-302` and AI Relay `frontend/src/app/globals.css:331-332` and `353-354`.
- `ShimmerText duration={1.4}`: Radiant `generated-media.tsx:51` and `image-results.tsx:36`.

## Requests

- 0.11 audit, "one size vocabulary": `sm`, `default` and `lg` are 32, 40 and 44 px on every control.
