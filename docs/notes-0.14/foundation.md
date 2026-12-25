# Notes for 0.14: the foundation

What the look and the shared code change for a product. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### The look

Every product sees these on upgrading, without touching code.

- **Flat.** Gradients, bevels, gloss, inner shadows and resting shadows are gone. A plate separates from the page by its tone, a field is a well with a quiet edge, and only what floats casts a shadow.
- **Light theme.** Plates are light grey (`#f4f4f4`) on the page (`#fbfbfb`) and fields are white, so a field reads as a well. In dark, plates are `#111111` on `#050505` and what floats is `#181818`.
- **The edge of a field** is quieter at rest (about 1.5:1 against its surroundings) and becomes the 3:1 edge under the pointer, when the reader asks for more contrast (`prefers-contrast: more`) and, always, on check boxes, radios and switches. A host that needs 3:1 on every field at rest sets `--fui-control-border: var(--fui-control-border-strong)`.
- **The label voice is the sans** with tabular figures, at 12 px. Plex Mono is for what a person copies: code, commands, addresses, identifiers, keys and one-time codes. A host that sets `.fui-label` or `.fui-eyebrow` in tracked capitals should drop that rule: it was written for the mono voice.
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
  - These are gone: `formatRecordingClock(ms, locale)` is `formatDuration(ms, { locale })`; `spokenClock(seconds)` is `formatDuration(seconds * 1000, { style: "spoken" })`; from `@fabrials/ai-ui`, `formatWorkTime(ms)` is `formatDuration(ms, { style: "short" })`, `formatElapsed(ms)` is `formatDuration(ms)`, and its `formatBytes(bytes, locale)` is `formatBytes(bytes, { locale })` from `@fabrials/ui`.
  - `formatBytes` no longer throws for a size nobody knows: it writes `unknown`, which is nothing by default.
  - An attachment writes its size as `FileSize` does (1.5 kB, where it was 1.5 KB). The time an agent has worked, the player's clock and what its seek bar says aloud follow the language of `LabelsProvider`.
  - `LabelsProvider` now reaches the pieces that only took their words as props: the composer (`composer`: label, placeholder, send, queue, stop), `ComposerSelect` (`composerSelect`), the jump key and the rail of a conversation (`conversationScrollButton`, `conversationCheckpoints`), `EditableMessage` (`editableMessage`), `ReadAloudAction` (`readAloud`), `SuggestionChips` (`suggestionChips`), `ToolCall` (`toolCall`), `useAttachments` (`uploads`) and `VoiceInputButton` (`voiceInput`). A prop still wins.
- `useClock` lives in `@fabrials/ui` and takes the interval, a minute by default; `@fabrials/ai-ui` still exports it. `RelativeTime` listens to the same clock, so a page has one timer for each interval and none while it is hidden.
- `groupByRecency` writes the months in English when it is given no locale, as everything else does.
- `fileTypeLabel` calls the Office types XLSX, DOCX and PPTX when a file has no name; it said VND.
- New for components of your own: `numberFormat`, `dateFormat`, `relativeFormat` and `pluralRules`, the kept `Intl` formatters themselves. `numberFormat("es", { maximumFractionDigits: 1 }).format(value)`.
- A script that reads a token with `getComputedStyle` still gets one plain colour. A script that parses `tokens.css` as text finds each colour once in the source and compiled in `dist`.

### Styles

- Tokens that are gone, with nothing to replace: `--fui-bevel`, `--fui-highlight`, `--fui-pressed`, `--fui-shadow-well`, `--fui-sheen`, `--fui-sheen-soft`, `--fui-switch-thumb`, `--fui-sidebar-active-shadow`.
- `--fui-shadow-xs` and `--fui-shadow-sm` are still declared, and transparent.
- New tokens: `--fui-field`, `--fui-fill`, `--fui-fill-hover`, `--fui-fill-press`, `--fui-control-border-strong`, `--fui-light-ink`, `--fui-shade`, `--fui-text-control`, `--fui-duration-spring`, `--fui-duration-loop`. In Tailwind: `bg-field`, `bg-fill`, `bg-fill-hover`, `bg-fill-press`, `border-control-border-strong`, `border-separator`, `text-control`.
- The parts of the stylesheet are now one per family of components (`button.css`, `sidebar.css`). Only the layout of the source changed: the shipped `styles.css` is one file, in the same layers.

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

## Requests

- 0.11 audit, "one size vocabulary": `sm`, `default` and `lg` are 32, 40 and 44 px on every control.
