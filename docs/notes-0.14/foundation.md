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
- New: `numberFormat`, `dateFormat`, `relativeFormat` and `pluralRules`, the `Intl` formatters the components use, kept instead of made again for each value. `numberFormat("es", { maximumFractionDigits: 1 }).format(value)`.
- A script that reads a token with `getComputedStyle` still gets one plain colour. A script that parses `tokens.css` as text finds each colour once in the source and compiled in `dist`.

### Styles

- Tokens that are gone, with nothing to replace: `--fui-bevel`, `--fui-highlight`, `--fui-pressed`, `--fui-shadow-well`, `--fui-sheen`, `--fui-sheen-soft`, `--fui-switch-thumb`, `--fui-sidebar-active-shadow`.
- `--fui-shadow-xs` and `--fui-shadow-sm` are still declared, and transparent.
- New tokens: `--fui-field`, `--fui-fill`, `--fui-fill-hover`, `--fui-fill-press`, `--fui-control-border-strong`, `--fui-light-ink`, `--fui-shade`, `--fui-text-control`, `--fui-duration-spring`, `--fui-duration-loop`. In Tailwind: `bg-field`, `bg-fill`, `bg-fill-hover`, `bg-fill-press`, `border-control-border-strong`, `border-separator`, `text-control`.
- The parts of the stylesheet are now one per family of components (`button.css`, `sidebar.css`). Only the layout of the source changed: the shipped `styles.css` is one file, in the same layers.

## Design

`DESIGN.md` already holds these: Colour, Type, Shape, Motion and the filament.

## Catalogue

Done in the tree: `Spinner`, `ShimmerText`, the overlay tokens and the sidebar tokens.

## Skill

- `references/components.md`, Spinner: "One busy mark. `<Spinner label=\"Refreshing\" />` says its label as a status; `<Spinner aria-hidden />` beside words that already say it."
- `references/components.md`, ShimmerText: "Words that name what is happening now; `tone=\"light\"` for the line that names an agent at work. One line per answer."
- `references/components.md`, NavigationMenu: name `NavigationMenuPositioner` among its parts.
- `references/components.md`, a row for the formatters: `numberFormat`, `dateFormat`, `relativeFormat`, `pluralRules`: "Kept `Intl` formatters, locale first. Use them instead of `new Intl.…` inside a component."
- `references/style-rules.md`: the fills (`--fui-fill`, `-hover`, `-press`), the field surface and the two control edges; mono only for what is copied exactly; no resting shadow of any kind.

## Requests

- 0.11 audit, "one size vocabulary": `sm`, `default` and `lg` are 32, 40 and 44 px on every control.
