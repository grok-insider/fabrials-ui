# @fabrials/ui

The Fabrials design system for React 19: tokens, IBM Plex, accessible controls, overlays, tables, charts and page layouts, on Base UI. [ui.fabrials.com](https://ui.fabrials.com) shows every piece working, with its code.

```sh
bun add @fabrials/ui
```

Import the style sheets once, in this order:

```css
@import "@fabrials/ui/tokens.css";
@import "@fabrials/ui/fonts.css";
@import "@fabrials/ui/styles.css";
```

```tsx
import { Button } from "@fabrials/ui";

<Button onClick={save}>Save changes</Button>
```

`<html class="dark">` is the dark theme. An app with Tailwind CSS 4 has two more imports, and any shadcn app can take the pieces from the registry: both are in the [installation guide](https://ui.fabrials.com/docs/installation). Chat, agents and accounts are [`@fabrials/ai-ui`](https://www.npmjs.com/package/@fabrials/ai-ui).

[Migration notes](https://github.com/grok-insider/fabrials-ui/tree/master/docs), one for each version. MIT; the notices of what it includes are in `THIRD_PARTY.md`.
