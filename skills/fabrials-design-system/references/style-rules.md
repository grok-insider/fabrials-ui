# Style rules

The rules of `DESIGN.md`, written so that you can check them in a diff or in a picture. Values live in `packages/ui/src/tokens.css`. Product code uses tokens (or the Tailwind names in brackets) and never a literal colour, radius, shadow or font stack.

## Colour roles

| Role | Token [Tailwind] | Light | Dark |
| --- | --- | --- | --- |
| Page | `--background` [`bg-background`] | `#fbfbfb` | `#050505` |
| Plate, sidebar | `--card` [`bg-card`], `--sidebar` [`bg-sidebar`] | `#f4f4f4` | `#111111`, `#0a0a0a` |
| Field: what a person fills in | `--fui-field` [`bg-field`] | `#ffffff` | `#0a0a0a` |
| What floats: menus, dialogs, toasts | `--popover` [`bg-popover`] | `#ffffff` | `#181818` |
| Fill of a control: at rest, under a pointer, held | `--fui-fill`, `-hover`, `-press` [`bg-fill`, `bg-fill-hover`, `bg-fill-press`] | ink at 6, 10, 15 % | ink at 9, 14, 20 % |
| The chosen part of a track | `--fui-segment` | `#ffffff` | `#333333` |
| A solid neutral surface | `--accent`, `--muted`, `--secondary` [`bg-accent`, `bg-muted`] | `#e8e8e8` | `#202020` |
| Band inside a plate (a table head, a code bar) | `--fui-surface-inset` | ink at 3.5 % | the same |
| Hairline between peers | `--fui-separator` [`border-separator`] | black at 9 % | white at 8 % |
| Edge of what floats | `--border` [`border-border`] | black at 12 % | white at 10 % |
| Edge of a field, of an outline button | `--fui-control-border` [`border-control-border`] | black at 20 % | white at 16 % |
| Edge that carries the control by itself | `--fui-control-border-strong` [`border-control-border-strong`] | `#808080` | `#6c6c6c` |
| Ink, and the primary button | `--foreground`, `--primary` [`text-foreground`, `bg-primary`] | `#090909` | `#f0f0f0` |
| Secondary ink | `--muted-foreground` [`text-muted-foreground`] | `#585858` | `#989898` |
| Stormlight as ink: links, focus | `--brand-ink`, `--ring` [`text-brand-ink`] | `#2359b3` | `#98c7ff` |
| Stormlight as a fill: checked controls, the accent button | `--brand` [`bg-brand`] | `#2963c4` | `#8fb8f5` |
| Filament: what is working now | `--fui-light-1` to `-3`, `--fui-light-ink` | ember | amber |
| Status words and icons | `--fui-success-ink`, `--fui-warning-ink`, `--fui-danger-ink` [`text-success-ink`, `text-warning-ink`, `text-danger-ink`] | | |
| Status fills | `--success`, `--warning`, `--destructive` | | |
| Series | `--chart-1` to `--chart-6` [`text-chart-1`…] | | |
| Code | `--fui-code`, `--fui-syntax-*` | | |

- **Stormlight is the only interaction colour**: focus, links, checked controls and the line under the chosen tab. The current item of a navigation is a neutral fill. No decorative blue.
- **Primary is ink.** `variant="accent"` at most once per view, when one action must stand out. Red fills a button only where the next click destroys something; the button that opens that question is an outline.
- **A state is a word with a mark.** `StatusDot` for a passive state, `Badge` for a fact, never a colour alone. A healthy record has no colour to announce it.
- **The filament is not a warning and not a brand.** It belongs to `WorkingLight`, `ShimmerText tone="light"`, the caret of an answer and a live signal, and only while they work.
- **A tint** is a tone at `--fui-tint-strength` (10 %), a tag at `--fui-tint-strong` (16 %), its edge at `--fui-tint-edge` (28 %).
- **Contrast.** Words meet WCAG AA on the surface they are really on, hovered and selected too. Hierarchy comes from size, weight and `--muted-foreground`, never from fading essential text.
- **Both themes are designed.** A product that retints sets the tokens in its global CSS for both themes and records it in its own `DESIGN.md`.

## Typography

| Face | Token [Tailwind] | Use |
| --- | --- | --- |
| Plex Sans Condensed 600 | `--fui-font-display` [`font-display`] | Hero headlines (40 to 96 px, line height 0.94 to 0.98), page titles 32 px, marketing section titles 28 to 30 px, figures 40 px, the wordmark |
| Plex Sans | `--fui-font-sans` [`font-sans`], `--fui-font-label` [`font-label`] | Everything else: body and controls 14 px, small controls 13 px, labels and metadata 12 px, subsections 16 px semibold |
| Plex Mono 13 px | `--fui-font-mono` [`font-mono`] | What a person copies exactly: code, commands, addresses, identifiers, keys, paths, one-time codes |
| Plex Serif | `--fui-font-serif` [`font-serif`] | Quotations only |

Sizes, `--fui-text-*`: `label` and `xs` 12, `control` 13, `sm` 14, `md` 16, `lg` 18, `xl` 20, `title` 24, `2xl` 30, `page` 32, `figure` 40, `display` 48 px. Weights 400, 500, 600.

- Dates, amounts, percentages, durations and columns of numbers are Plex Sans, whose figures are tabular already. Mono for texture is a defect.
- Sentence case everywhere. Headings wrap with `text-wrap: balance`.
- Cap the measure of prose (`65ch` to `72ch`), never the page.
- Do not make a word heavier to say it is selected, and do not set one word of a headline in another colour.

## Space and size

- A 4 px grid: `--fui-space-0-5` (2 px) to `--fui-space-20` (80 px), or Tailwind's own scale.
- **Three heights, one `size` prop** on every button, field and group: `sm` 32, `default` 40, `lg` 44 px. Give one size to every control of a row. `xs` (28) is for a key inside another control.
- Below 768 px and on a coarse pointer every control is 44 px. Something that paints smaller takes `data-hit="44"` (`"y"` in the block direction only, `"end"` in the block direction and past the end edge): the target grows and the layout does not.
- A screen for a learner or a phone uses `size="lg"`, which is 44 px on every pointer and in every density.
- `data-density="compact"` on a container: 32 px controls and 8 px rows. A choice of the composition, not a preference to store.
- Header 56 px, sidebar 16rem (3.5rem folded), page gutter 24 px (16 below 768 px).
- An operational page shows its data above the fold at 1440 x 900. 48 px of padding inside a panel is a defect.

## Shape

| Radius | Token [Tailwind] | For |
| --- | --- | --- |
| 2 px | `--fui-radius-xs` [`rounded-xs`] | Keys, tags, small marks |
| 4 px | `--fui-radius-sm` [`rounded-sm`], `--fui-radius-plate` [`rounded-plate`] | Chips, menu items, small buttons, plates (cards, tables, code, notices) |
| 6 px | `--fui-radius-md` [`rounded-md`] | Controls, menus, popovers, toasts |
| 8 px | `--fui-radius-2xl` [`rounded-2xl`] | Dialogs, sheets, drawers, the sign-in card |

Round (`--fui-radius-full`) only what is round by nature: radios, switches, avatars, the tracks of progress and sliders, the live pill, the play key. Cells of a flush grid have no radius. No `rounded-3xl`, `rounded-4xl` or `rounded-full` on buttons, inputs, tags or containers.

## Surface

The finish is flat. A surface is one tone, an edge is one line, depth is the step between two tones.

- Group with space first, then with tone, then with one hairline. Never a perimeter border, a resting shadow or a panel in a panel.
- **One sign per state.** The current row is a fill: not a fill, a bar, a heavier weight and a shadow.
- Two shadows, both for what floats: `--fui-shadow-md` and, for a dialog, `--fui-shadow-lg`. No gradient, bevel, gloss, inner shadow, glow or glass. The working light is the one exception, and only while something works.
- A press darkens or lightens the fill one step. What is off keeps its place and loses its ink.
- A floating surface is restyled through `--fui-overlay-surface`, `-border`, `-shadow` and `-filter` (`--fui-dialog-*` and `--fui-toast-*` fall back to them), never by overriding `.fui-menu`, `.fui-popover`, `.fui-dialog` or `.fui-command`.
- Forced colours drop every fill and shadow: a state keeps a form in system colours.

## Motion

| Token | For |
| --- | --- |
| `--fui-duration-fast` 100 ms | A colour, a press, a tooltip, a veil, the palette, and anything that leaves |
| `--fui-duration` 150 ms | What fades in: a menu, a popover, a dialog |
| `--fui-duration-slow` 240 ms | What changes place or size |
| `--fui-duration-loop` 1.6 s | The one beat of what repeats while something works |
| `--fui-ease`, `--fui-ease-out` | A change in place; what arrives or leaves |

- Motion answers a person, data or work in progress. One thing moves per cause. At rest nothing moves and the page costs nothing.
- What repeats moves only `opacity`, `translate`, `rotate` or `scale`, and stops off screen and when the work ends.
- What a key does is there at once. What a finger holds has no transition. What has not changed does not animate again.
- No entrance on first paint, no decorative motion on scroll, no blur, lift, glow or overshoot. `.fui-rise` is for content that arrives after the view; a list is done inside 300 ms.
- Every custom animation sits inside `@media (prefers-reduced-motion: no-preference)`. Under reduced motion only the fade of overlays is left.

## Optional pieces

Leave these out unless the brief gives them a job: `CornerMarks`, `GridGuides` (once per page, on a public page), `CardCaption` (a source, a period or a finding that the title does not say), `Meter variant="ruler"` (a figure with a real maximum), a dithered illustration from `@fabrials/ui/dither` (static, behind no text).

## Words, language and time

- Write from the user's side, in plain verbs. An action keeps its name through the flow ("Revoke key", then "Key revoked").
- An error says what happened and how to fix it, with no apology. An empty state says what to do next. A stale value says that it is stale, and a configured connection is not called reachable.
- Every word a shared component says is a prop with an English default. A product in another language sets `LabelsProvider` once (`labels`, `locale`). No count glued together by hand: `plural`.
- Nothing reads the clock, `localStorage`, `matchMedia` or the browser's language while rendering. A time that a server also renders is `LocalTime`; a story or a test fixes it with `now` and `timeZone`.
- A right-to-left product sets `dir="rtl"` and `DirectionProvider direction="rtl"`. A fragment in another language is `ForeignText`.

## Questions

- Inside a flow: `InlineConfirm`. Not modal, the safe answer takes the focus, Escape is the safe answer.
- For something that is lost: `ConfirmDialog`, whose confirm names the consequence. `window.confirm` only for a guard that must answer at once (leaving the page).
- A required tick is `acknowledgement`: the answer stays pressable and says what is missing.

## What makes a page look generated

The owner rejects the generic look. Each rule has its check.

1. **A page clamped to the middle.** Shells, headers, landings, playgrounds, docs and dashboards fill the viewport with gutters of `clamp(1.25rem, 2.5vw, 3rem)` or `--fui-page-padding`. Check: no `max-width: 1200px`, `max-w-6xl`, `mx-auto` or `text-center` on a page, a header or a section.
2. **A template instead of a task.** A hero with artwork, a strip of metrics, a grid of equal cards. Check: with another title, could this be another product's page?
3. **Cards in cards.** Check: no plate or bordered box inside another.
4. **A label over every title.** No uppercase or tracked eyebrow, no coloured kicker. The way back goes in the `breadcrumb` of `PageHeader`, a fact in its `description`.
5. **Badges and pills everywhere.** A tag is for a fact that needs to be found. A count is text.
6. **Arrows after links.** No `→`, `↗` or trailing chevron on a button or a link. Previous and next, a trend and a disclosure keep theirs.
7. **Gradients, glows and glass**, and text filled with a gradient.
8. **Texture without information**: mono for small print, middle dots between every fact, numbered headings, a drawn grid.
9. **Movement for its own sake**: staggered entrances, cards that lift, marquees, a loop at rest.
10. **A second accent.** One interaction colour.
11. **Everything explained.** One line under a title is enough, and often none.

A quick scan. A hit is something to look at, not a verdict:

```sh
rg -n --glob '*.{tsx,jsx,ts,css}' \
  -e 'mx-auto|margin-inline:\s*auto|margin:\s*0 auto|text-center' \
  -e 'rounded-(3xl|4xl|full)' \
  -e 'uppercase|tracking-(wide|wider|widest)' \
  -e 'gradient|bg-clip-text|drop-shadow|box-shadow|blur-' \
  -e 'animate-(pulse|bounce|ping)|infinite' \
  -e '→|↗|»|ArrowRight|ArrowUpRight' \
  -e '#[0-9a-fA-F]{6}\b|rgb\(|hsl\(|(bg|text|border)-(slate|gray|zinc|blue|indigo|violet|purple|sky)-[0-9]' \
  src app components
```
