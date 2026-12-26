---
name: fabrials-design-system
description: Build, restyle or review React interfaces with Fabrials UI 0.14 in products that use @fabrials/ui or @fabrials/ai-ui and apps that install from the ui.fabrials.com shadcn registry. Use for task-specific page layouts, components, tokens, theming, on-screen copy and UI QA. Not for backend-only work or a product whose own DESIGN.md or owner has chosen a different look.
---

# Fabrials design system

Fabrials UI shares type, colour, spacing and interaction across products. It does not prescribe a page. Start with the person's job and with real content; this file says how to work, and `references/` holds the detail.

## Sources of truth

This directory is usually a link: resolve it (`readlink -f`). The design-system repository is two directories above it.

| What | Where |
| --- | --- |
| The brief: principles, colour, type, shape, motion, layout, voice | `DESIGN.md` |
| Token values | `packages/ui/src/tokens.css` |
| Components and their props | `packages/ui/src/*.tsx`, `packages/ai-ui/src/*.tsx`, and the `index` of each |
| What each component is for | `apps/site/lib/ui-catalog.ts`, and its live examples in `apps/site/components/examples/` |
| Reference pages | `stories/patterns.stories.tsx`, `stories/instrument.stories.tsx`, `stories/highstorm.stories.tsx`, `apps/site/app/page.tsx` |
| Upgrading | `docs/migration-<version>.md`, one per version |
| What products have asked for | `docs/requests.md` |

Precedence: the user's explicit instruction, the product's `AGENTS.md` and `DESIGN.md`, the system's `DESIGN.md`, this skill. For a value, the code wins over any prose. Report a conflict; do not work around it.

Without a checkout: the repository is public at https://github.com/grok-insider/fabrials-ui. Also https://ui.fabrials.com/docs/design (the same `DESIGN.md`), https://ui.fabrials.com/llms.txt and https://ui.fabrials.com/r/registry.json.

## The look, in twelve rules

1. **One interaction colour.** Stormlight marks focus, links and checked controls. Primary buttons are ink. Red fills a button only where the next click destroys something.
2. **Flat.** A surface is one tone, an edge is one line. No gradient, bevel, glow, glass or resting shadow; only what floats casts one.
3. **Group by space, then by tone, then by one hairline.** No perimeter borders and no panel in a panel.
4. **One sign per state.** The current row has a fill, and nothing else. A state in words is a `StatusDot`; a `Badge` is a fact.
5. **Light has a cause.** The filament (`WorkingLight`, `ShimmerText tone="light"`) is on the one thing that works, and goes out when it ends.
6. **Movement answers a person, data or work.** No entrances, no decorative motion on scroll, nothing at rest. What a key does is there at once.
7. **The whole width.** A page fills the viewport with the shared gutters. Prose has a measure; the page has not.
8. **Three heights.** 32, 40 and 44 px with one `size` prop on every control: one size per row. Everything is 44 px under a finger.
9. **Sharp corners.** Tags 2 px, plates 4, controls and menus 6, dialogs 8.
10. **Mono means "copy this exactly".** Code, commands, identifiers. Numbers, dates and amounts are in the sans.
11. **Plain words, in sentence case.** No label over a title, no arrow after a link, no badge around a count. An error says what happened and what to do.
12. **Ornament is off.** No hero, strip of metrics, illustration, ruler, corner marks or caption unless the task asks for one.

With their tokens and checks: [references/style-rules.md](references/style-rules.md).

## How to work

1. **Read the context.** The product's `AGENTS.md` and `DESIGN.md`, and the version it has installed (`package.json`, or `vendor/fabrials-ui-<version>`). An older version is not a permission to upgrade: that is the product's decision, by its migration notes. Until then the product follows the `DESIGN.md` of its own copy.
2. **Name the task and the first useful thing on the screen.** For a new page compare two different arrangements and choose by what a person does first, on a phone too. In a product that exists, keep its flow. [references/layout.md](references/layout.md) has starting points.
3. **Use the fewest pieces.** [references/components.md](references/components.md) says which component does which job. A heading and a list can be enough. If another title would make this another product's page, look at the structure again.
4. **Compose with tokens**, on the 4 px grid. In a Tailwind host use the bridge: `bg-card`, `bg-field`, `text-muted-foreground`, `text-brand-ink`, `border-separator`, `font-display`, `rounded-plate`, `px-(--fui-page-padding)`.
5. **Write the words.** Names people recognise. An action keeps its name through the flow ("Revoke key", then "Key revoked").
6. **Cover the states**: first load (`Loading` around the real view), refresh, empty, error, stale, long content, a narrow screen.
7. **Verify** with [references/checklist.md](references/checklist.md) and say what you did not test.

## Where code belongs

- Generic presentation in `@fabrials/ui`; chat, agents, providers and quotas in `@fabrials/ai-ui`. Requests, routing, authentication, storage and product policy stay in the host.
- A host styles a shared component through its tokens and `className`, for a documented need of the product, not to restyle it. A floating surface through `--fui-overlay-*`.
- A copy in `vendor/` is never edited. Change the package, build it, and copy it again (`bun run vendor <folder of the product> --write`).
- A product's own piece that does its job better than ours is a request, not a fork: write it in `docs/requests.md`, bring its behaviour into the package in the house look, and the product deletes its copy with the release.
- Nothing is installed from another component library. A piece one of them has is rewritten into the package, with a story, a keyboard test and a picture; adapted code keeps its notice beside it and a row in `THIRD_PARTY.md`.

## Setting up an application

A Fabrials product takes both packages from npm at one version. Any other React 19 application can use the registry:

```sh
npx shadcn@latest init https://ui.fabrials.com/r/init.json      # a new application: palette, styles and the @fabrials registry
npx shadcn@latest add https://ui.fabrials.com/r/styles.json     # an existing one: the styles, with its palette as it is
npx shadcn@latest add @fabrials/button @fabrials/mcp-dashboard  # shims and blocks by name
```

The styles once, in this order:

```css
@import "@fabrials/ui/layers.css";    /* only with Tailwind 4, and first */
@import "@fabrials/ui/tokens.css";
@import "@fabrials/ui/fonts.css";
@import "@fabrials/ui/styles.css";
@import "@fabrials/ai-ui/styles.css"; /* only with AI pieces */
@import "@fabrials/ui/tailwind.css";  /* only with Tailwind 4, after the tokens */
```

- The theme is `class="dark"` on the root, or `data-theme="system"` to follow the system with no script.
- A script that Plex lacks goes in `--fui-font-fallback` on the root (`:root { --fui-font-fallback: "IBM Plex Sans Arabic"; }`).
- Words in another language, numbers and dates: one `LabelsProvider` with `labels` and `locale`, the same on the server and in the browser.
- Import from `@fabrials/ui` in new code, even where a shim exists. A piece without `"use client"` renders in a Server Component.

## Other design skills

General skills (`shadcn-ui`, `frontend-design`, `ui-ux-pro-max`, `taste-design`…) are extra reading. Where their defaults differ, this system wins: no centred page of 1200 px, no bento of cards, no pill badges, no gradient, no second accent, no uppercase eyebrow, no arrow after a call to action, no movement for its own sake.

## Safety and scope

- Stories, docs, pictures and tests use synthetic data. Never real mail, credentials, keys or account records.
- Permission to style a screen is not permission to change accounts, publish, push or deploy. Commit only what was asked.
- Look at pages in an isolated headless browser. Never resize or emulate a viewport in the owner's browser, and never raise windows on their desktop.
