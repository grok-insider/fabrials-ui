# AGENTS.md: ui.fabrials.com

This app is part of the Fabrials UI repository; the rules are in the root `AGENTS.md` and `DESIGN.md`. The registry is described in `docs/registry.md`. What follows is only about the site.

## Where a docs page comes from

- **The catalogue** is `lib/ui-catalog.ts` (the packages) and `lib/catalog.ts` (registry blocks): one entry per page with its slug, group, description, the exports it documents and notes. A public component that is on no entry has no docs page. `uiGroups` has the groups, in the order the lists show them.
- **A demo** in `components/demos/<group>.tsx` is the preview of a page and its own source: `bun run registry:build` reads it, with its imports and helpers, into `lib/demo-code.generated.ts`, and every snippet must compile on its own. It is the piece in use, and an example teaches one point of it: a page shows nothing twice, and a test holds the two apart. Docs and demos import the packages and the registry sources directly; never duplicate a component.
- **Usage examples** live once, in `components/examples` (a demo and its code per way of using a component, packages only, no Tailwind). The docs pages show them under Examples, and Storybook's Components and Agents pages show the same sets under Overview. A main component gets an example set and a `stories/components` or `stories/agents` page (Overview and a Playground with controls). A set may have the preview of its page too: then it brings its `previewCode` (Prettier, print width 80) and its `previewWidth`, and the component has no demo.
- **A page loads its own.** `components/demos/index.tsx` and `components/examples/index.tsx` are maps of `next/dynamic` imports, by group and by slug; nothing else imports a demo or a set. A new set is a line in the second and a slug in `lib/example-slugs.ts`, which tells the server. Tests and scripts read the sets with `scripts/example-sets.ts`.
- **A miniature** in `components/specimens/<group>.tsx` is the piece itself at rest, small, for the index and for the list of pages. Only what covers the page or takes the focus is drawn, with the classes of the real one (`Menu`, `Question` and `Screen` in `parts.tsx`). It holds still, needs no state, and a test fails when a page has none. The server draws them all; `components/when-near.tsx` hands one to the browser when the reader comes near it.
- Every docs preview shows the code that makes it under Code. Preview stages are plain: no pattern behind a component.
- A preview shows a control at the width it is used at, centred on the stage: wrap the demo in `Frame` (`components/demo-frame.tsx`) with `width` `field` (24rem), `form` (32rem), `wide` (42rem) or `fit`, or `inline` for a row. Only wide pieces (tables, charts, shells, headers) take the whole stage; a field never stretches across it. The generator writes the same width into the code. An example says its width itself (`inlineSize: "min(100%, 30rem)"`): always when its words change, so that nothing moves under a key while somebody presses it.
- A demo that shows a time, a date or a number renders the same on the server and in the reader's browser: fix the day, pass a `locale`, or use `LocalTime`. A demo that differs between the two fails hydration in a browser in another language.

## The frame

- `components/docs/docs-frame.tsx` is the list of pages, for the documentation and for the playground; it stays mounted. `components/docs/docs-page.tsx` is one page: article, neighbours, index. What they list comes from `lib/docs-nav.ts`, on the server.
- **The catalogue stays on the server.** A client component gets the titles and descriptions it shows as props; `tests/client-imports.test.ts` fails when one imports `lib/ui-catalog.ts`, `lib/catalog.ts`, `lib/docs-nav.ts` or a generated list.
- **The stage** (`.docs-stage`) is the page's own ground between two hairlines, so a component that is a plate can be seen. No tint, no frame, no pattern.
- **The playground** is one page per scenario: `lib/scenarios.ts` says what there is, `components/playground/scenario.tsx` loads the demo of the one that is open. A new scenario is a row in the first and an import in the second. One with an agent is an `AgentScenario` (`components/playground/agent-scenario.tsx`): it has the requests, the tools by hand and the activity, and the scenario brings only its own application.
- **A page that goes** leaves its address in `moved`, in `next.config.ts`, with the page that does its work; a test holds both ends.
- **The search** happens in the browser. `app/search.json` writes every page once, at build time: components with what they export and take, and each section of each guide with its address. `lib/search.ts` ranks them, and `lib/also-called.ts` has what people call a piece elsewhere, when its own page does not say it. `lib/guide-text.ts` is the one reader of the guides: it gives a page its text and its index, and the search its sections.
- The skeleton suite finds its pages and its stage by `.docs-gallery-link`, `#preview`, `.docs-preview-stage` and the switch named "Loading state".

## Generated files

Never edited by hand: `public/r`, `public/registry.json`, `public/llms.txt`, `registry/shims/*.tsx`, `lib/*.generated.ts`. Regenerate with `bun run registry:build` from the repository root; `tests/registry.test.ts` fails when they are stale.

## Checks

```sh
bun run check:site             # from the root: types, lint and the site's tests
bun run dev:site               # http://127.0.0.1:3210
bun run test:loading:container -g "skeleton table"   # from the root: one docs preview turned into its skeleton
```

The skeleton suite builds the site and serves it inside its container, unless this build already answers on `LOADING_PORT` (default 3211). It shares `test-results` with the visual suite. Without `-g` it looks at all of them: once, when the work is finished. A preview that leaves the site leaves the sample of `tests/loading/slugs.ts` too; the suite says so.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
