# @fabrials/ai-ui

The pieces of an AI product in the Fabrials design system: a conversation, its composer and messages, agents at work, accounts, quotas and usage. [ui.fabrials.com](https://ui.fabrials.com) shows every piece working, with its code. The app brings the network, the data and the words.

```sh
bun add @fabrials/ui @fabrials/ai-ui
```

The two packages go together, at the same version. Import the style sheets once, in this order:

```css
@import "@fabrials/ui/tokens.css";
@import "@fabrials/ui/fonts.css";
@import "@fabrials/ui/styles.css";
@import "@fabrials/ai-ui/styles.css";
```

```tsx
import { ChatMessage } from "@fabrials/ai-ui";

<ChatMessage role="assistant">The build is green.</ChatMessage>
```

An app with Tailwind CSS 4 has two more imports: see the [installation guide](https://ui.fabrials.com/docs/installation).

[Migration notes](https://github.com/grok-insider/fabrials-ui/tree/master/docs), one for each version. MIT; the notices of what it includes are in `THIRD_PARTY.md` and `LOBE-ICONS-LICENSE`.
