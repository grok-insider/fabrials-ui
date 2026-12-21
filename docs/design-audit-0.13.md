# Why different pages kept looking the same

Baseline: `9df1da3`. Paths and line numbers in the diagnosis refer to that
revision. The [brief](../DESIGN.md) and [migration](migration-0.13.md) describe
the new defaults.

## What was being repeated

| Source | Finding | Change in 0.13 |
| --- | --- | --- |
| `DESIGN.md:214–219`, skill `references/layout.md:55–135` | The rules chose a silhouette before the task: asymmetric headline, command, technical drawing and storm. The starter code made all four easy to copy together. | The directory, installation example and interactive catalogue now start with different useful objects. Structure is a product choice. |
| `DESIGN.md:111–134,215`, skill `references/checklist.md:13` | Figures, captions, rulers, charts and records formed a required sequence. Even the QA checklist rewarded adding them. | A period, a limit and a trend answer different questions. Require a reason for each. Keep component demonstrations in the pieces bench. |
| `DESIGN.md:49–67`, `packages/ui/src/brand.tsx`, `apps/site/app` | Every product inherited an emblem, a palette and a place for a mark. The artwork also survived in the favicon and Apple touch icon. | Remove that identity system, including the drawing primitives and token bridge. Default to text; an actual logo is a host decision. At narrow widths hide text only beside a nonempty mark. |
| `packages/ui/src/chart.tsx:34–125,216`, `styles/060-instrument-motion.css:92–110,267–270`, `packages/ai-ui/src/agent.tsx:715–723,860–891` | A host could avoid every decorative canvas and still get patterned bars, keys, a four-step pixel mask on late media, and a patterned generation field. | Solid series, a short opacity fade and plain generation surfaces. Keep explicit effects for specialist uses. The animated working light now has its own three colour tokens. |
| `apps/site/components/playground/showcase-demos.tsx`, `stories/monitoring.stories.tsx:42–73` | A generic settings demo had a canvas, starfield, replay button and a motion checkbox that did not control motion. Monitoring opened with a backdrop. | Settings now controls density, loading and a quota result. Monitoring starts with activity. Canvas examples live with the canvas API. |
| `apps/site/lib/ui-catalog.ts:929–944`, skill `references/components.md:183–185`, `packages/ui/src/tokens.css:62–69` | Copy described a 12 px framed card with a resting shadow and a 6 px rounded tag. The implementation uses 4 px and 2 px respectively. | Align guidance with the components. Use spacing for structure; distinguish control boundaries and floating overlays from structural frames. |

Consistency still matters for type, focus, density, spacing, state and navigation.
The test for a new page is whether the first action and information order make
sense at phone width. Changing a title, accent or illustration is not a second
layout. A dashboard remains useful when the task really is monitoring.

## Inventory and method

Static inventory of tracked sources at the baseline, excluding `public/` and
generated TypeScript. CSS counts exclude comments. Blocks count opening braces
(including media queries and keyframe steps); properties count distinct custom
property declarations, including local variables. These are review leads, not
counts of defects or claims that every state was manually exercised.

| Scope | TS/TSX | CSS | Blocks | Custom properties | Keyframes | Reduced-motion / forced-colours queries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `packages/ui/src` | 173 | 37 | 2,501 | 334 | 23 | 24 / 34 |
| `packages/ai-ui/src` | 36 | 15 | 793 | 27 | 17 | 9 / 8 |
| `apps/site` | 277 | 5 | 539 | 22 | 3 | 5 / 2 |
| `stories` | 128 | 10 | 616 | 35 | 0 | 0 / 0 |

No `transition: all` was found. The four scopes contain 35 `outline: none`
or `outline: 0` declarations and 106 `border: 1px solid` declarations. A
blanket removal would break controls. For example, the number field moves
focus indication to the group (`styles/080-inputs.css:97–115`), and forced
colours restore edges on tonal groups (`styles/295-radiant-and-polish.css:40`).
Of the 50 physical left/right padding, margin and border declarations, some
refer to code direction or physical safe areas. Check the owning component's
RTL geometry before converting those.

## Palette: measured web values

Converted the opaque OKLCH tokens to linear sRGB, clipping channels to [0,1].
Hex examples use the sRGB transfer curve and nearest byte. Contrast uses
unrounded channels and WCAG relative luminance, `(lighter + .05) / (darker + .05)`.
The columns give ratios on the page and card, respectively.

| Role | Light on `#fbfbfb` / `#ffffff` | Dark on `#050505` / `#0a0a0a` |
| --- | --- | --- |
| Foreground | `#090909` 19.23 / 19.91 | `#f0f0f0` 17.88 / 17.36 |
| Secondary | `#585858` 6.89 / 7.13 | `#8c8c8c` 6.06 / 5.88 |
| Link / focus | `#2359b3` 6.43 / 6.65 | `#98c7ff` 11.60 / 11.27 |
| Success | `#1e6d54` 6.04 / 6.25 | `#85d0b3` 11.31 / 10.99 |
| Warning | `#875814` 5.93 / 6.13 | `#eac582` 12.41 / 12.05 |
| Danger | `#a83636` 6.26 / 6.48 | `#f1938d` 9.05 / 8.79 |
| Control boundary | `#868686` 3.52 / 3.64 | `#636363` 3.40 / 3.30 |

The original dark control boundary was `#585858` (2.86 / 2.78). Raising its
lightness from .46 to .50 also brings the ratio on `--accent` from 2.57 to
3.05. This applies to the opaque token, not to an arbitrary translucent mix.
Ordinary hairlines are intentionally quieter; do not rely on one alone to
identify a field. In the interactive tag bench axe found secondary text at
3.87:1 and 4.26:1 over two selected tints. Neutral interactive tags now use
foreground ink. Those same cases pass in both themes.

All six solid series exceed 3:1 against page and card (minimum 3.31 light,
4.25 dark). The third light series is only 2.83 against `--accent`: avoid
that background for a plot. Series colours do not guarantee contrast against
one another. Retain the legend, accessible table, keyboard tooltip and explicit
patterns or line styles where colour alone cannot tell series apart.

## Boundaries for follow-up

- `crates/fabrials-theme/src/lib.rs:186–228` describes a separate native
  palette. Its dark canvas is nearer the web card than the web page. Decide
  native parity independently; changing it affects native clients.
- `packages/ai-ui/src/styles/010-markdown.css` still gives a Markdown code
  block a perimeter. Review the block in chat, standalone and forced colours
  together before changing its geometry. A code viewer is not a page template.
- Existing product checkouts may still import removed names, pass an old prop
  or ship cached icons. Update each consumer with the migration note. Historical
  migrations and export baselines intentionally describe earlier contracts.
