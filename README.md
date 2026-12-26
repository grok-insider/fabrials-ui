# Fabrials UI

The Fabrials design system, 0.14: the interface every Fabrials product shares, and the shadcn registry at [ui.fabrials.com](https://ui.fabrials.com) that lets any React app use it.

Read [DESIGN.md](DESIGN.md) before changing anything visible.

## What is here

| Path | What it is |
| --- | --- |
| `packages/ui` | `@fabrials/ui`: tokens, IBM Plex, controls, overlays, the shell of an app, lists, tables, charts, media and voice |
| `packages/ai-ui` | `@fabrials/ai-ui`: the chat, an agent at work, provider accounts, usage and history |
| `apps/site` | ui.fabrials.com: the documentation, the playground and the registry |
| `apps/site/registry` | Registry sources: Fabrials blocks and shims |
| `stories` | Storybook stories, all with synthetic data |
| `tests` | Unit tests and the visual suite (Playwright in a container, with axe) |
| `skills/fabrials-design-system` | The agent skill that points at this repository |
| `docs` | A migration note per version, the registry, and what products have asked for |

## Three ways to use it

**From npm.** `@fabrials/ui` and `@fabrials/ai-ui` are public packages:

```sh
bun add @fabrials/ui @fabrials/ai-ui
```

**As a verified copy.** A Fabrials product that builds without the registry keeps the same packages in its `vendor/` folder, never edited by hand. The argument is the folder with the product's `package.json`:

```sh
bun run vendor ../../radiant --write   # builds, then writes vendor/fabrials-{ui,ai-ui}-<version> there
bun run vendor ../../radiant --check   # fails if the copy differs from the build
```

**As a registry.** Any shadcn app installs from ui.fabrials.com:

```sh
npx shadcn@latest init https://ui.fabrials.com/r/init.json
npx shadcn@latest add @fabrials/mcp-dashboard @fabrials/button @fabrials/select
```

The registry has Fabrials components and **shims** (shadcn primitives backed by `@fabrials/ui`). It does not republish other libraries: a component a product needs from one is adopted into the packages in the Fabrials style. See [docs/registry.md](docs/registry.md).

## Develop

Bun manages dependencies; Node 26 builds. Container browser tests need Linux and Docker.

```sh
bun install --frozen-lockfile
bun run check                  # types, lint, unit tests, package build, site checks and tests
bun run storybook              # http://127.0.0.1:6041
bun run dev:site               # http://127.0.0.1:3210
bun run test:visual:container  # visual and accessibility suite; a path runs one spec
bun run registry:build         # regenerate the shims and public/r
```

Local browser tests run one worker per suite, with a limit of 1.5 CPUs per container. Run the visual suite and the loading suite separately: they share `test-results`.

`bun run build:site` builds the packages and the site. The site's Docker image builds from the repository root: `docker build -f Dockerfile.site .`.

## Upgrading

Upgrading a product is that product's decision. Read the migration notes from its version up: [0.9](docs/migration-0.9.md), [0.10](docs/migration-0.10.md), [0.11](docs/migration-0.11.md), [0.12](docs/migration-0.12.md), [0.13](docs/migration-0.13.md) and [0.14](docs/migration-0.14.md).

**0.14 changes the look of both packages and removes or moves public exports.** Its note begins with what is gone and what to write instead, and ends with what each product has to touch.

What products have asked of the library, and what they can delete once they upgrade, is in [docs/requests.md](docs/requests.md).

## Licenses

Fabrials UI is MIT. IBM Plex is under the SIL Open Font License. Code and recipes adapted from other projects keep their notices; see [THIRD_PARTY.md](THIRD_PARTY.md).
