---
name: fabrials-design-system
description: Build, restyle or review React interfaces with Fabrials UI 0.13 in products that use @fabrials/ui or @fabrials/ai-ui and apps that install from the ui.fabrials.com shadcn registry. Use for task-specific page layouts, components, tokens, theming, on-screen copy and UI QA. Not for backend-only work or a product whose own DESIGN.md or owner has chosen a different look.
---

# Fabrials design system

Fabrials UI 0.13 shares typography, semantic colours, spacing and interaction across products. It does not prescribe one page silhouette. Start with the user's job and representative content. This file is the operating guide; `references/` holds details.

## Sources of truth

Resolve this skill directory's real path (`readlink -f`, it is usually a symlink). The design-system repository is two directories above it. Read from that repository:

| What | Where |
| --- | --- |
| The brief: principles, colour, type, shape, dithering, motion, layout, voice | `DESIGN.md` |
| Token values (oklch, both themes, density, breakpoints, reduced motion) | `packages/ui/src/tokens.css` |
| Component source and exports | `packages/ui/src/*.tsx`, `packages/ui/src/index.ts`, `packages/ai-ui/src/index.tsx` |
| Catalogue: what each component is for, its exports and notes | `apps/site/lib/ui-catalog.ts` (packages), `apps/site/lib/catalog.ts` (registry blocks) |
| Reference layouts | `stories/instrument.stories.tsx` + `instrument.css` (landing, product overview, pieces), `stories/highstorm.stories.tsx` + `highstorm.css` (sign-in), `apps/site/app/page.tsx`, `apps/site/components/docs/` |
| Component usage in context | Storybook (`bun run storybook`, port 6041), `apps/site/components/ui-demos*.tsx` |
| Upgrading | `docs/migration-<version>.md`, one per version from 0.7 to 0.13 |
| Why defaults changed | `docs/design-audit-0.13.md` |
| What products have asked for, and what a product can delete after upgrading | `docs/requests.md` |
| Registry, shims, adopting a component from another library | `docs/registry.md` |

Examples demonstrate particular tasks, not templates. Compare the directory in `stories/highstorm.stories.tsx`, installation in `stories/instrument.stories.tsx` and interactive catalogue in `apps/site/app/page.tsx`. Borrow a control or interaction without reproducing a page.

Precedence: the user's explicit instruction, then the product's own `AGENTS.md` and `DESIGN.md`, then the design-system `DESIGN.md`, then this skill. When this skill and `DESIGN.md` disagree, `DESIGN.md` wins; say so in your report. Code wins over prose for values: read the token or the component instead of guessing.

Without a local checkout (an outside app), the repository is public at https://github.com/grok-insider/fabrials-ui (same paths as above); also read https://ui.fabrials.com/docs/design (the same `DESIGN.md`), https://ui.fabrials.com/llms.txt and https://ui.fabrials.com/r/registry.json. Registry entries install `@fabrials/ui` from npm.

## Instrument in operational rules

1. **One interaction colour.** Stormlight (`--brand-ink`, `--ring`, `--brand`) marks focus, links, checked controls and the current navigation item. Data series use `--chart-*`. Primary buttons are ink (`variant="default"`); `variant="accent"` only when one action must stand out.
2. **No default ornament.** Leave `DitherScene`, `DitherBand`, `GridGuides`, `CornerMarks` and entrance effects out unless the brief gives them a job. `DitherScene` is static by default. Working light is for real work only.
3. **Full canvas.** Use the viewport with shared gutters (`clamp(1.25rem, 2.5vw, 3rem)` or `--fui-page-padding`). Cap long prose at 65–72ch and size fields to their content. Do not clamp the whole shell or fill spare space with widgets.
4. **Group by space.** Use tonal groups or single-axis `--fui-separator` hairlines where needed. No structural perimeter borders, resting shadows or nested panels. Controls, overlays, focus and forced colours retain their boundaries.
5. **Choose by information.** A list for scanning, a table for comparing, a split for inspection, a canvas for editing. Use a specimen grid only when seeing peers together helps. No repeated filler cards.
6. **Geometry.** Keys and badges 2 px, plates 4 px, controls and menus 6 px, dialogs 8 px. Controls 40 px, 44 px on phones and coarse pointers. Body 14 px in apps, metadata 12 px.
7. **Plain text first.** A badge is a short fact or status, not a wrapper for every count. A passive status can use a small square marker next to the word.
8. **Sentence case, plain words.** No tracked uppercase eyebrows, no word of a headline in another colour, no `→` or arrow icons appended to buttons or links. Plex Sans Condensed 600 is for hero headlines, page titles, marketing section titles, figures and the wordmark only.
9. **Identity belongs to the product.** `ProductLockup` is text by default. Use `mark` for an existing logo only. No placeholder icons. Keep charts solid and media free of patterns unless the brief calls for them.
10. **Motion gives feedback.** 100/150/240 ms. Frequent or keyboard actions show at once. Reduced motion keeps only overlay fades. No entrance by default. Stop activity indicators when work ends.
11. **Say what happened.** Stale is not fresh, configured is not reachable. Errors say what went wrong and what to do; empty states offer the next action; every pattern covers loading, empty, error and long content.
12. **Accessible by default.** Every control has a name, a visible 2 px Stormlight focus and a keyboard path; colour always travels with a word or symbol; AA contrast in both themes.
13. **Both themes are designed.** Light (crisp paper `#fbfbfb`, white `#ffffff` plates, `#f7f7f7` sidebar) and dark (pure neutral carbon obsidian `#050505`, `#0a0a0a` plates, `#030303` sidebar, zero blue tint on chrome) are each checked; no literal colours, only tokens.
14. **Omit unnecessary chrome.** No required hero, eyebrow, KPI strip, chart, ruler or caption. A summary should change a decision, a chart reveal a trend, a caption add context, a meter have a real maximum. Use Plex Mono for technical readings, not every label.
15. **Words and time belong to the host (0.12).** Every word a shared component says is a prop with an English default, and a product that is not in English sets `LabelsProvider` once (`labels`, `locale`) instead of replacing sentences; a component's own `labels` prop still wins. A time the server also renders is `LocalTime`; nothing reads the clock, `localStorage` or the browser's locale while rendering.
16. **A better piece is a request, not a fork (0.12).** When a product's own component does its job better than ours, write it in `docs/requests.md` and bring the behaviour into the package in the house look; the product deletes its copy with the release. Floating surfaces are restyled through `--fui-overlay-*`, never by overriding `.fui-menu` or `.fui-popover`.

The full list with checks: [references/style-rules.md](references/style-rules.md).

## Decision flow for a UI task

1. **Read the context.** The product's `AGENTS.md` and `DESIGN.md`; the installed version (`vendor/fabrials-ui-<version>` in a Fabrials product, `package.json` elsewhere). An older version is not permission to migrate; migrating is the product's decision and follows the migration notes from its version up (`docs/migration-<version>.md`, one per version). Until then the product follows the `DESIGN.md` shipped inside its vendored copy.
2. **Name the task and first useful object.** For a new page compare two different arrangements, such as a filterable directory and an inline tool. Choose based on what a person will do first on a phone. Preserve an established product flow when editing.
3. **Compose the fewest pieces that serve it.** A heading can be enough. Reuse shared controls and semantics from [references/components.md](references/components.md); [references/layout.md](references/layout.md) describes options. If exchanging the title could make this another product's page, reconsider the structure.
4. **Compose with tokens.** Spacing on the 4 px grid (`--fui-space-*`), radii from `--fui-radius-*`, colours from roles. In Tailwind hosts use the bridge (`bg-card`, `text-muted-foreground`, `text-brand-ink`, `font-display`, `font-label`, `rounded-md`, `rounded-plate`, `px-(--fui-page-padding)`).
5. **Write the copy.** Sentence case, names people recognise, an action keeps its name through the flow ("Revoke key", then "Key revoked"). English unless the product decides otherwise; then the product's strings go through `LabelsProvider` and its locale with them, rather than into a copy of every component's sentence.
6. **Cover the states.** Loading (a first load is the real view inside `<Loading when label>` with placeholder data; a refresh keeps the last value), empty, error, stale, offline, long content, narrow screen.
7. **Verify** with [references/checklist.md](references/checklist.md). Report what you did not test.

## Where code belongs

- Generic presentation: `@fabrials/ui`. Provider, quota, migration and chat presentation: `@fabrials/ai-ui`. Network clients, routing, authentication, theme storage, native window chrome and product policy: the host.
- A Fabrials product consumes a verified copy made by `bun run vendor <folder of the product> --write` in the design-system repo. Never edit a `vendor/` copy; change the package and write the copy again.
- A missing generic piece is added to the package with a story, a keyboard test and a visual reference, using shadcn's part names where shadcn has them. A product-only exception is recorded in that product's `DESIGN.md`.
- A product's own component that is better than ours is a request, not a fork: write it down in `docs/requests.md`, then bring its behaviour into the package in the house look. The product deletes its copy when it takes the release.
- Nothing is installed from another component library through the registry. When a product needs a component another library offers, adopt it into the package in the Fabrials style (story, keyboard test, visual reference); adapted code keeps its license notice beside it and in `THIRD_PARTY.md`.

## Setting an app up

Fabrials products import the vendored packages. Any other React 19 app with shadcn uses the registry:

```sh
npx shadcn@latest init https://ui.fabrials.com/r/init.json      # new app: Base UI style, @fabrials registry, palette, styles
npx shadcn@latest add https://ui.fabrials.com/r/styles.json     # existing app: styles only, palette unchanged
npx shadcn@latest add @fabrials/button @fabrials/mcp-dashboard  # shims and blocks by name
```

CSS, once, in this order; theme on the root element:

```css
@import "@fabrials/ui/layers.css";   /* 0.12: only in a Tailwind 4 host, and FIRST: @layer theme, base, components, utilities */
@import "@fabrials/ui/tokens.css";
@import "@fabrials/ui/fonts.css";
@import "@fabrials/ui/styles.css";
@import "@fabrials/ai-ui/styles.css"; /* only with AI pieces */
@import "@fabrials/ui/tailwind.css";  /* only in Tailwind 4 hosts, after tokens */
```

```html
<html class="dark">
```

`layers.css` declares the layer order the styles assume, so a bundler that emits the imports in another order cannot put `base` above `components`. `--fui-font-fallback` is the slot inside `--fui-font-sans`, `-display`, `-mono` and `-label` for a script Plex lacks: set it on the root (`:root { --fui-font-fallback: "IBM Plex Sans Arabic"; }`), not per component. Unset, the stacks are the ones of 0.11.

Shared components use `fui-` classes in the `components` layer and work without Tailwind. Host overrides come after them and express a documented product requirement, not a restyle. Do not read `localStorage` or browser globals while rendering shared components; 0.12 marks a module as a client module by its own `"use client"`, so a pure helper or a hook-free component can be called from a Server Component. New code imports from `@fabrials/ui` directly, even where a shim exists.

## Other design skills

Generic skills (`shadcn-ui`, `frontend-design`, `ui-ux-pro-max`, `taste-design` and similar) are supporting material only. Their defaults lose to this system wherever they conflict. Common conflicts to reject: narrow clamped or centred page shells (`max-w-6xl`/`1200px`/`1440px`/`1520px` + `mx-auto`) leaving dead horizontal wings, centred heroes, bento or feature-card grids, rounded-2xl cards, pill badges, gradient or glow accents, perpetual micro-motion, uppercase eyebrows, a second accent colour, arrow-suffixed calls to action, looser padding than the tokens.

## Safety and scope

- Stories, docs, previews, screenshots and test data are synthetic. Never show real mail, credentials, keys or account records.
- Approval to style a screen is not approval to mutate accounts, publish to npm, push or deploy. Commit only what the task asks.
- Visual checks run in an isolated browser (the pinned Playwright container, or a clean headless context). Never resize or emulate a viewport in the owner's desktop browser window.
- For headed tests on the owner's Hyprland host, inspect workspaces first and use an empty one; do not move existing windows; close your test windows and return to the previous workspace unless the owner has moved elsewhere.

## References

- [references/layout.md](references/layout.md): how to choose a starting point, with examples and responsive rules.
- [references/components.md](references/components.md): which component for which job, with imports, including `@fabrials/ai-ui` and the registry's WebMCP and MCP blocks.
- [references/style-rules.md](references/style-rules.md): tokens and the anti-slop rules as checks.
- [references/checklist.md](references/checklist.md): QA before calling UI work done.
