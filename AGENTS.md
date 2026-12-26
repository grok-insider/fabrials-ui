# AGENTS.md: Fabrials UI

The Fabrials design system and ui.fabrials.com. Independent git repository; `master` is the default branch. Git identity: Grok Insider <admin@grokinsider.net>, commits signed.

## Before you change anything

- **Work from `master`.** Run `git fetch` and `git status -sb` first. A checkout behind `origin/master` gives you old rules, an old skill and old components; the skill that agents load is a link into `libs/fabrials-ui`, so that checkout stays on `master`. Do a task in its own worktree (`git worktree add -b <branch> ../../.worktrees/fabrials-ui-<task> origin/master`), never on a branch someone else left behind.
- Read `DESIGN.md`. It is the brief for every visible change; a product's own `DESIGN.md` wins for that product.
- Commit only; publishing to npm, pushing and deploying need the owner's explicit go-ahead.
- Stories, docs, previews and tests use synthetic data only.

## Layout

- `packages/ui`, `packages/ai-ui`: the packages. Change them here and build with `bun run build`. Products take them from npm or from a verified copy made by `bun run vendor <folder of the product> --write`, which builds first; never edit a product's `vendor/` copy.
- `crates/fabrials-theme`: the look for native Rust apps, which pin it by revision, on a branch that holds nothing else (Releasing, step 6). `node scripts/theme-rs.mjs` writes its `src/tokens.rs` from `packages/ui/src/tokens.css`; a unit test fails while it is stale.
- `apps/site`: ui.fabrials.com (Next.js, Tailwind 4, MDX) and the registry. Its own rules are in `apps/site/AGENTS.md`.
- `stories`, `tests/unit`, `tests/visual`: Storybook, unit tests, and the Playwright suite that photographs the `Tests/*` stories and drives components by keyboard.
- `skills/fabrials-design-system`: the agent skill (`SKILL.md` and `references/`). Agents' skill folders link to it by that name, so keep the folder where it is.
- `docs/`: one migration note per version (`migration-<version>.md`), `registry.md`, `requests.md` (what products have asked of the library), and the plan of the release in progress when there is one.

## Rules

- React 19 and Base UI. Keep keyboard operation, visible focus and human use without WebMCP.
- A new public export needs a story, a keyboard test and a visual reference; use shadcn's name for a part when shadcn has one (that is what lets a shim cover it). Bump the version and write the migration note when a public contract changes.
- Generated files are never edited by hand: `public/r`, `public/registry.json`, `public/llms.txt`, `registry/shims/*.tsx`, `components/ui/*`, `lib/*.generated.ts`. Regenerate with `bun run registry:build`; tests fail when they are stale.
- The registry publishes only Fabrials components and shims, never another library's components. When a product needs a component another library offers, adopt it: rewrite it into the packages in the Fabrials style, with a story, a keyboard test and a visual reference. Code or recipes adapted from a permissively licensed project (MIT, Apache-2.0, ISC, BSD) keep their copyright and license notice beside the adapted code and a row in `THIRD_PARTY.md`; nothing under extra terms (Commons Clause and the like) is adapted, only learnt from.
- A product's own component that is better than ours is a request, not a fork: write it down in `docs/requests.md`, then bring its behaviour into the packages in the house look. The product deletes its copy when it takes the release.
- MCP target 2026-07-28 with the official SDK v2; keep legacy compatibility isolated and never replay tool mutations silently. Browser tokens are memory-only; never log credentials, arguments or tool results on the server. The Node connector uses operator-configured destinations and never becomes an open proxy.

## Adding or changing a component

A piece is done when all of this is true. Complete examples to copy from: `combobox`, `conversation`, `number-ticker` (in `packages/ui/src`, `stories/components`, `tests/unit`, `tests/visual`).

1. **Source.** One module in `packages/ui/src` (generic presentation) or `packages/ai-ui/src` (chat, agents, providers). Named exports, appended to the package index. `"use client"` only in a module that uses hooks, handlers or browser APIs; pure helpers live in a module without it, so a Server Component can call them. `render` for polymorphism, `...props` and `className` on the root. No new dependency without the owner.
2. **Words.** Every visible or spoken string is a prop with an English default (`labels` for several, `*Label` for one); counts go through `Intl.PluralRules`; no fixed heading level.
3. **Styles.** `fui-` classes in the `components` layer of a part in `packages/<package>/src/styles/`, listed in that folder's `order.json`. A part is a family of components and holds all of its rules: a change edits the rule where it is, and a new part is a new family. Tokens only, logical properties only, every animation inside `prefers-reduced-motion: no-preference` (the one thing kept under reduced motion is the fade of overlays, at the end of `dialog.css`), a forced-colors form for every state that is otherwise a fill or a shadow, 44 px targets on coarse pointers, hover styles under `(hover: hover)`.
4. **Unit test** in `tests/unit`: markup, the rules the piece relies on, and its pure logic.
5. **Stories.** A `Tests/*` bench with every state side by side, fixed data and an RTL frame; for a main component also a page in `stories/components` or `stories/agents` (Overview and Playground).
6. **Spec** in `tests/visual`: six references of the bench (`references()`: light and dark at 390, 768 and 1440 px, with axe) and the behaviour by keyboard and pointer, asserting state and geometry. Run it, and look at the pictures.
7. **Docs.** A catalogue entry with a demo, an example set for a main component (`apps/site/AGENTS.md`), a row in `skills/fabrials-design-system/references/components.md`, a line in `DESIGN.md` › Components, and a section in the version's migration note.

## UI work

- Read `DESIGN.md`, then use the `fabrials-design-system` skill: its `references/` hold the layout recipes, which component to use, the style rules as checks and the QA checklist. `DESIGN.md` wins over the skill; report a conflict instead of working around it.
- The rules agents break most:
  - Full-canvas layout: pages fill 100 % of the viewport width with disciplined edge gutters (`clamp(1.25rem, 2.5vw, 3rem)` or `--fui-page-padding`). Never clamp page shells, headers, landings, playgrounds, docs or dashboards to narrow centred containers (`1200–1520px`); constrain measure (`65–72ch`) only on long-form prose blocks or intentionally small modal/auth cards, and let grids, tables and showcases expand proportionally across `2560×1440` and ultrawide screens.
  - Neutral chrome (`#050505` / `#fbfbfb`). Group with space, single-axis `--fui-separator` hairlines or tonal contrast. Avoid nested boxes, structural perimeter borders and resting shadows. Keep boundaries where needed for controls, overlays, focus and forced colours.
  - Use the product task to choose the first screen. No required hero, dashboard stack or decorative canvas. Compare a directory, a direct task and a preview before borrowing a layout. Dither is opt-in for a specific illustration or print requirement.
  - Stormlight is the only interaction colour; primary buttons are ink. Product names stand alone unless the host supplies a real logo. Tokens only.
  - Sharp architectural radii 2/4/6/8 px (`--fui-radius-plate: 4px`, dialogs `8px`), states as tints, sentence case, no uppercase eyebrows, no `→` on buttons or links, no gradient or glow except the working light while something works.
  - Motion answers a person, data or work in progress. Reduced motion keeps only in-place overlay fades.
  - Both themes and every state: first-load skeletons, empty with a next action, error with a fix, stale said as stale, long content, 390 px.
- Reference screens: `stories/instrument.stories.tsx` (landing, workspace, pieces), `stories/highstorm.stories.tsx` (sign-in), `stories/patterns.stories.tsx` (PublicSite, Settings, Console), `stories/generic-patterns.stories.tsx`, `apps/site/app/page.tsx`, and the docs frame in `apps/site/components/docs/`.
- Verify with `bun run check` and the spec your change touches, then look at 2560 x 1315 in an isolated headless browser. Never emulate a viewport in the owner's desktop browser window.

## Checks

```sh
bun install --frozen-lockfile
bun run check                  # packages and site: types, lint, tests, builds (about a minute)
bun run test:visual:container tests/visual/overlays.spec.ts   # one spec, in Playwright's pinned container, over stories built first
bun run test:loading:container -g "skeleton table"            # one docs preview, turned into its skeleton
docker build -f Dockerfile.site .
nix run nixpkgs#gitleaks -- git --config .gitleaks.toml .   # before making history public
```

Bun 1.4.5 manages dependencies with the frozen `bun.lock` and takes no version younger than three days (`bunfig.toml`); Node 26 builds and serves Next.js. The site deploys through Coolify from `Dockerfile.site` with the repository root as the build context; secrets live only in Coolify.

- While you work, run the test file and the spec your change touches. The whole visual suite and the whole skeleton suite (the same commands without an argument, about a quarter of an hour each) run once, when the work is finished: a computer has other things to do.
- The visual suite reads the Storybook that answers on `STORYBOOK_PORT` (default 6041), of whatever checkout it is. With none it builds this one's and serves it inside the container, which has no network then. `STORYBOOK_SKIP_BUILD=1` takes the last build again.
- The six references of a bench are one test and one page: `references()` in `tests/visual/references.ts`. `FRESH_PAGES=1` opens a page for each picture and must give the same ones; do it before a release.
- The skeleton suite looks at every preview in Chromium and at a sample in Firefox and WebKit (`tests/loading/slugs.ts`); `LOADING_ENGINES=all` asks the three for everything, as the weekly run does.
- Neither suite records what it does unless you pass `--trace on`: recording costs half as much again.
- Storybook reads `@fabrials/ui/fonts.css` from `packages/ui/dist`. In a fresh worktree run `bun run build` (or `bun run check`) before the visual suite, or Storybook does not build.
- The visual suite and the skeleton suite both write `test-results`: never run them at the same time in one checkout.
- A reference changes only on purpose: regenerate with `--update-snapshots=all` for the spec you changed, look at the new picture, and say in the commit why it changed. Without `=all` Playwright keeps every old picture that the comparison forgives.
- Held back on purpose: Storybook 10 (11 prints the imports of the story helpers under every story, storybookjs/storybook#38060), and with it the override of `glob`, whose older version has three advisories; `typescript` is 6.0, because typescript-eslint and eslint-config-next do not take 7 yet (the build uses 7, as `@typescript/native`); `axe-core` is one version for the Storybook addon and the suite.
- The workflows name every action by its commit, with the version in a comment: raise both together. `nix shell nixpkgs#actionlint nixpkgs#shellcheck -c actionlint` checks them.
- CI type-checks before it builds. A stale `dist` hides a missing path in `tsconfig.json`, so before a release run `bun install --frozen-lockfile && bun run check` in a clean worktree.
- Stop a server by its PID. `pkill -f` with a pattern that appears in your own command kills your shell.

## Releasing

Only with the owner's go-ahead, and in this order:

1. The version in `package.json`, `packages/ui/package.json` and `packages/ai-ui/package.json` (ai-ui pins `@fabrials/ui` to exactly the same version), `docs/migration-<version>.md`, `DESIGN.md`, the skill and `README.md` up to date, `bun run registry:build`.
2. `bun run check`, the visual suite (once more with `FRESH_PAGES=1`), the skeleton suite and gitleaks, on the commit to be tagged.
3. Push the commit on a branch and open a pull request to `master`: `checks.yml` and `loading.yml` run on it. When both are green, fast-forward `master` and push it together with the signed tag: `git push --atomic origin master v<version>`. The last two versions reached npm before their checks had ended, and the checks were red.
4. The tag starts `publish.yml`, which publishes both packages to npm by trusted publishing (no token anywhere): one job checks, builds and packs them, and a second one, the only one that may ask for npm's trust, publishes the two tarballs. The tag must match the version of both packages. A run that stopped half way can be run again. When `publish.yml` has changed since the last release, try it first with `v<version>-rc.1` on a commit that does not go to `master`, with that version and the registry prepared as for a release: it goes to npm's tag `next` and moves nobody. (The two jobs are new in 0.14 and have not run yet.)
5. The site deploys from `master` through Coolify. Its registry entries install `@fabrials/ui@^<version>`, so check npm before telling anyone to install.
6. If the crate changed, push it as a branch of its own, so that an app that pins it does not download the pictures of the whole repository: `git push origin "$(git subtree split -q -P crates/fabrials-theme)":refs/heads/native-theme`. Apps pin a revision of that branch; older pins go on working.

Upgrading a product is that product's decision and its own change.
