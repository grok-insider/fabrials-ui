# Notes for 0.14: chat

The conversation, the message and its keys, the composer, files, sources, callouts and the words of an answer. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

Nearly all of it arrives with the upgrade. What asks a host for something is Enter on a phone, the fade of new words, and the two exports that left.

### The composer

- **It is quieter than the conversation over it.** One plate and one edge: with the focus the edge turns to Stormlight, and there is no ring and no halo, because a composer has the focus nearly all the time. In forced colours the focus is an outline. A key that is on has the fill of a pressed key, with no edge and no blue; it keeps `data-state="on"` and its classes.
- **Enter writes a line where the first pointer is a finger**, as the keyboard of a phone expects, and sends everywhere else. Shift with Enter always writes a line, and Ctrl or ⌘ with Enter always sends. `submitOnEnter` decides for a host. A composer that is a field of one line (a title, a search) passes it, or Enter writes a line there on a phone.
- With `queueWhileBusy` and a finger, a composer with nothing written shows only the stop key while an answer arrives: the send key, which had nothing to send, took the row's last place and pushed the others to a second one.
- **The working light is on only while the message is being sent** (`status="submitting"`), and so is `aria-busy`. While an answer arrives, the stop key says so here, and the answer shows that it works. `working` turns the light on by itself, as before.
- **A composer without a `value` is empty once it sends.** Its words stayed in the field, and nothing could take them out. With `value` the field is the host's to empty, as before.
- Whoever presses Send or Stop from the keyboard is back in the field, because the key turns off or goes away under them.
- Backspace in an empty field takes the last file away once; held down, it empties the field and stops there.
- What is written runs its own way, so an English sentence has its full stop at its end in an Arabic page too, and an empty field runs as the page does, with its placeholder. A `dir` in `textareaProps` wins.
- `ChatComposer` passes the props of a form, `ComposerButton`, `ComposerToggle` and `ComposerMenu` those of a button, `ComposerSelect` those of its trigger. New types: `ComposerButtonProps` and `ComposerToggleProps`. `ComposerSelectLabels` requires its `name` now, and the prop `labels` takes a part of it, as every other.
- `<SelectTrigger render={<Button variant="ghost" />}>`, of `@fabrials/ui`, is drawn as that button. It was drawn as a field too.

### How words arrive

The library does not render Markdown. With Streamdown they arrive as in the live pill: a word that is on screen never moves, a new one fades in for 130 ms, and none waits longer than 220.

```tsx
import { Streamdown } from "streamdown";
import { ChatMessage } from "@fabrials/ai-ui";
import { useMediaQuery } from "@fabrials/ui";
import "streamdown/styles.css";

const WORDS = { animation: "fadeIn", duration: 130, stagger: 24, maxBacklogMs: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" } as const;

export function Answer({ text, done }: { text: string; done: boolean }) {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  return (
    <ChatMessage caret={still} from="assistant" streaming={!done}>
      <Streamdown animated={still ? false : WORDS} className="fui-markdown" isAnimating={!done}>
        {text}
      </Streamdown>
    </ChatMessage>
  );
}
```

- `maxBacklogMs` exists since Streamdown 2.6.0, where its default is 320. Before it the words fall behind a fast answer, so upgrade first. No version stops the fade under reduced motion, which is why the recipe does.
- **`caret={false}` is new**, for a renderer that fades: the caret would stand after words that cannot be seen yet. It is on by default, because without the fade it is the only thing that says that the answer goes on.
- The caret finds its place from the end of the answer. It used to walk all of it: each word of an answer with 5,600 pieces of text cost between 2.4 and 4 ms of script, and costs between 0.1 and 0.16.

### The conversation

- **`Conversation` fills any parent that has a height**: a plain one, a flex one or a cell of a grid, also when it puts what it holds in its middle. A wrapper that was a flex column only for it can go.
- **A question is nearer to its answer than two turns are to each other**: 30 and 62 px with a mouse, where both were 54, and 46 and 62 with a finger, where both were 66. The keys of a question stand in the gap under it.
- **Under an answer there is room for its keys from its first word**, so nothing moves when they come at the end. A host that passes `actions` only then had a jump of 30 px, and 46 with a finger. The room is there for a `ChatMessage` that is a direct child of `ConversationContent`.
- **Earlier turns that load above the reader move nothing**, at the very top of the log too, and they are not counted as new messages by the key that goes to the end.
- **The composer is as wide as the words over it**, in the middle under a centred log, and the scrollbar stands in the gutter. The first message moves nothing of it. The gutter is 24 px with a mouse and 16 with a finger. Beside a rail of markers it is at least 48, and with `measure`, from 48rem on, it is `--fui-page-padding`.
- `turnAnchor="start"` is new and off by default. The question that `stickKey` announces goes near the top and its answer fills the screen under it: nothing moves while it is read, and the key to the end comes when the answer goes past it. The question keeps that place when it is drawn again, under the id its server gave it or in its editor.
- **`ConversationEmpty` goes inside `ConversationContent`**, so the composer already has the edges it will keep. Beside it, in the place of the whole log, it works as before. `children` go under the words, for `SuggestionChips`, and with children there is no "No messages yet" unless a `title` says it.
- A host sets `--fui-conversation-gap` and `--fui-chat-measure` on the conversation, and `--fui-conversation-gutter` where there is neither a rail nor a `measure`. `--fui-conversation-scrollbar` is gone: nothing has to be kept clear of the scrollbar.

### A message

- The answer is in ink on the page, and what a person wrote is a neutral fill with no edge, as wide as its words up to `min(85%, 36rem)`.
- **A failure is one line**: `error` on a `ChatMessage`, in plain ink under the danger mark, read out when it appears. An editor and a file say theirs the same way: no plate and no "Error". The card of a link whose preview could not be read says nothing of it, and shows the title and the address it had.
- The keys are 28 px with a mouse and 44 with a finger. The first mark stands under the first letter and the last one under the edge of the bubble, so the row reaches 7 px out of the words, and 14 with a finger: a log of your own needs that much gutter. Under a question the time comes first, then the keys.
- `MessageTimestamp` passes the props of a `<time>`, and its figures are in the sans.
- **`EditableMessage`** is the composer's own field, in the place of the bubble, with its first word where the first word was. The keys and the hint are inside. While there is nothing to send its key is off, but still a stop of the Tab key, and the hint says why. A refused send keeps the draft, and the reason appears under it. A host that returns nothing from `onSubmit` and answers through `pending` or `error` can be sent the same words again: a second try did nothing.
- **`ReadAloudAction`** has one name at a time, "Read aloud" and then "Stop reading", and no `aria-pressed`, which said it a second way. `data-reading` is on it while it reads. It takes the props of a `MessageAction`, and `text` can be a function.
- **`SuggestionChips`** are plain buttons in the tab order: three or four of them, and nothing on the screen said that the arrows worked. A test that pressed the arrows presses Tab.

### Files

- A file is a fill with no edge: the mark of its kind, its name, and one line that says what it is ("PDF 1.5 MB") or what happens to it. While it goes up the spinner stands in the place of the mark, and a tile whose amount is known has it along its edge and in figures.
- `attachmentDetail` has a space between the type and the size, where it had a dot. The type comes from the extension first (`fileTypeLabel`).
- A tile whose file failed is a chip, because a tile has no room to say why.

### Sources

- **Pointing at a number draws again only that chip and its source.** With 40 numbers and their list, all 80 were.
- **A preview that failed is asked for again** the next time. A loader that returns `null` says that the page has no preview, and that is remembered; one that could not ask has to throw. The answers are kept for each loader, the last 200, so keep the loader in a constant.
- The number touches the full stop after it. A site is a square of 16 px with its icon or its first letter; there is no ring and no overlap. The list is never wider than its column, and an address is cut only when its title is cut too.
- `Sources` passes the props of a `Collapsible`.
- In a right-to-left page the title of a source, the name of a file and the value on a key of the composer run their own way (`dir="auto"`), so a long one in English is cut at its end and not at its beginning.
- `meta` of a `LinkPreviewCard` stands after the site, which the card always names now. It took the place of the site, so a host that wrote both in it ("Source 2 · docs.example.org") writes "Source 2".

### The words of an answer

- `--fui-markdown-ink`, set on whatever holds an answer, is the ink of its words, for a place where it is a detail: `--fui-markdown-ink: var(--muted-foreground)`.
- A fence without a renderer, a table, a `details` and a key are flat plates, and a plain fence is in Plex Mono. A `figure` has no margin at its sides, and an answer has no air of its own over its first block or under its last.
- **A callout is a neutral plate**, and only its mark has a colour. Its own title reads its own way in a right-to-left page; the word of a kind ("Note") reads as the page does.

### Words

Every word of the chat can come from `LabelsProvider`, and a prop of a piece wins over it. What is new:

| Scope | It was | It is |
| --- | --- | --- |
| `conversation` | A default of `label` and `title` | `log`, "Conversation", and `empty`, "No messages yet" |
| `messageActions` | Defaults of the keys | `copy`, `copied`, `copyFailed` and `edit` |
| `editableMessage` | `label`, `submitLabel` and `cancelLabel` were only props | `label`, `submit` and `cancel` too |
| `suggestionChips` | `label` was only a prop | `label` too |

New types: `ConversationLabels` and `MessageActionsLabels`.

### What was taken out

| Out | In its place | Commit |
| --- | --- | --- |
| `SCROLL_BUTTON_LABELS` | The scope `conversationScrollButton`, or `labels` of `ConversationScrollButton`. Only what changes has to be given | "SCROLL_BUTTON_LABELS is not exported any more" |
| `CHECKPOINT_LABELS` | The scope `conversationCheckpoints`, or `labels` of `ConversationCheckpoints` | "CHECKPOINT_LABELS is not exported any more" |

Classes that are gone: `fui-attachment-busy`, `-percent`, `-ring-track`, `-ring-fill`; `fui-citation-card-text`, `-meta`; `fui-source-text`; `fui-sources-preview-item`; `fui-conversation-empty-icon`; `fui-editable-message-error`, `-field`; `fui-suggestion-chip-label`. Properties: `--fui-callout-edge`, `-tint` and `-tone`. Attributes: `data-icon-only` on a key of the composer (its `data-size` says it), `data-category` on the preview of a file and `data-done` on its percent. No product selects any of them. `fui-composer-send`, `-stop` and `-menu` stay on their keys, with no rule of their own.

## Design

- Surface and finish, the row "Focus": "A 2 px Stormlight outline; a field takes a Stormlight edge and its halo" becomes "A 2 px Stormlight outline; a field takes a Stormlight edge and its halo, and the composer and the editor of a message only the edge, because they have the focus nearly all the time".
- Motion, the vocabulary, "An answer is written": "A caret in the filament ends the text and blinks only while the stream waits" becomes "A caret in the filament stands after the last word and blinks only while the stream waits; where the host fades each new word in, in 130 ms, the words say it and there is no caret".
- Motion, the vocabulary, "An answer grows": add "With `turnAnchor="start"` the question goes near the top once, and nothing moves while the answer fills the screen".
- Components, after the list of `@fabrials/ai-ui`, a sentence to add: "A conversation is what is read, and its frame is quieter than its words: the answer in ink on the page, the reader's words on a neutral fill, their keys in the room between two turns, one plate and one edge for the composer. A question is nearer to its answer than to the turn before it, and what has been read never moves: not when earlier turns load, not when an answer ends and its keys come."

## Catalogue

Written again in this branch, each prop in a row of its own: `conversation`, `chat-message`, `editable-message`, `chat-composer`, `composer-select`, `attachments`, `use-attachments`, `citations`, `markdown-callout`, `suggestion-chips` and `read-aloud`. Their demos, examples and miniatures too. No route appears or disappears.

Stale in this branch, and made again by `bun run registry:build`: `apps/site/lib/demo-code.generated.ts`.

The row of `CodeBlock` that names the `.fui-markdown` class is *code*'s. It should say that `--fui-markdown-ink` sets the ink of an answer.

## Skill

`references/layout.md`, Chat, three lines to add to the list:

- "An empty conversation is a `ConversationEmpty` in the `ConversationContent`, with its suggestions as children: the composer does not move when the first message comes."
- "`actions` can wait until an answer is done: the room for its keys is there from its first word."
- "`turnAnchor="start"` puts each new question near the top, for answers that are read from their beginning."

`references/components.md`, the rows as they should read:

| Component | Use for |
| --- | --- |
| `Conversation` (`anchor` `end` or `start`, `stickKey`, `turnAnchor`, `threshold`, `actionsRef`), `ConversationContent` (`measure`, `align`, `label`, `live`, `columnClassName`), `ConversationFooter`, `ConversationEmpty`, `ConversationScrollButton`, `ConversationCheckpoints`, `ConversationCheckpoint`, `useConversation`, `useConversationCheckpoint` | The log a chat fills, in any parent with a height: it opens at the latest message without animating there, follows an answer as it grows, and lets go the moment the reader scrolls or selects. Earlier turns that load above move nothing. `stickKey` (the message count) pulls it back when they send, and `turnAnchor="start"` puts that question near the top and lets its answer fill the screen. `measure` gives an answer the width of its text up to 52rem and the whole column for a table or code. `ConversationEmpty` goes inside `ConversationContent`, with its suggestions as children. The jump key names what arrived ("Jump to latest, 3 new messages"), and the rail is the reader's own messages. Nothing is announced by default; say the finished answer through `useAnnounce` |
| `ChatMessage` (`from` `user`, `assistant`, `system`; `actions`, `pinActions`, `streaming`, `caret`, `error`), `MessageActions`, `MessageAction`, `CopyMessageAction`, `EditMessageAction`, `MessageTimestamp` (`date`, `locale`, `timeZone`, `format`) | A turn with its keys. While an answer arrives, `streaming` makes it `aria-busy` and ends it in a caret; `caret={false}` for a renderer that fades each new word in. `error` is what went wrong, in one sentence: never a red plate and never "Error". `MessageTimestamp date` writes the instant in the reader's zone through `LocalTime`, with a hidden stand-in before hydration |
| `EditableMessage` (`value`, `onSubmit`, `onCancel`, `label`, `hint`, `maxLength`, `error`, `returnFocusRef`, `labels`) | A sent message edited where it stands, in the composer's own field: Enter is a new line and Ctrl or ⌘ with Enter sends, an empty or unchanged draft cannot be sent and the hint says why, and Escape stops there so a sheet around it does not close |
| `ChatComposer` (`onSubmit`, `status` `ready`, `submitting`, `streaming`, `onStop`, `queueWhileBusy`, `submitOnEnter`, `tools`, `attachments`, `working`), `ComposerToggle`, `ComposerButton`, `ComposerSelect`, `ComposerMenu` | Where a message is written. Enter sends with a mouse and writes a line on a phone; `submitOnEnter` decides otherwise. The working light runs along its edge only while the message is being sent. `ComposerSelect` picks a value in a key (its name is "Reasoning effort: High", and the key is filled when the value is not the usual one) and `ComposerMenu` opens a menu of your items; both are the library's `Select` and `DropdownMenu`, so the keyboard comes with them, and in a narrow composer the select keeps its mark and drops its words. A `VoiceInputButton` goes last in `tools` |
| `useAttachments({ upload, accept, maxSize, maxFiles, concurrency, pageDrop, onReject, onError })`, `DropOverlay`, `Attachments` (`variant` `inline`, `list`, `grid`; `size`), `AttachmentChip` | The files of a composer and their way up: the host's `upload` receives a `signal` and an `onProgress`, three go at once, `waitForUploads()` resolves the snapshot that was there when it was called (and rejects with one `AttachmentsError` naming every file that failed), and `items` is the shape `<Attachments items>` takes (a queued file looks busy there; `entries` knows the difference). `DropOverlay` is the panel over the area that takes a drop: give its `onDrop` or the hook's `pageDrop`, never both, or a drop is added twice |
| `MarkdownCallout` (`kind`, `title`, `icon`, `labels`) and `.fui-callout` | A note, a tip or a warning in an answer: nine kinds on one neutral plate, where only the mark has the ink of its tone. Never a coloured plate or a side bar. A host's own renderer writes the same classes with `data-kind`, with no React at all |
| `SuggestionChips` (`items`, `onSelect`, `disabled`, `label`, `icon`) | Follow-ups under an answer, or the first questions of an empty conversation: three or four short buttons in the tab order, `lang` for a label in another language, and one that arrives after the first paint rises in |
| `ReadAloudAction` (`text`, `lang`, `loadClip`, `speech`, `labels`) | The message key that reads an answer aloud: "Read aloud", then "Stop reading", one reader at a time, and nothing at all in a browser that cannot speak and with no loader |
| `CitationProvider` (`sources`, `faviconUrl`, `previewLoader`), `CitationChip`, `Sources`, `SourceCard`, `SourceFavicon`, `LinkWithPreview`, `LinkPreviewCard` | Numbered citations and their sources. Pointing at a number marks its source and the other way round. `previewLoader` returns `null` for a page without a preview and throws when it could not ask; keep it in a constant, because its answers are remembered with it |

In the row of `CodeBlock`, after "details": "`--fui-markdown-ink` sets the ink of an answer, for a place that mutes it". In the row of `Toggle`, "(`ComposerToggle` is built on it)" goes: that key is a `ComposerButton`.

## Third party

- `THIRD_PARTY.md`, the row "Lucide icon paths": the licence is ISC, and MIT for the paths that come from Feather. The notice in `chat-icons.tsx` says both.
- `docs/provenance.md` stays as it is. The modules adapted from Vercel AI Elements (message, prompt input, attachments, sources) carry their notice as `/*! … */`, which the build keeps.

## Requests

- "`Attachments` draws its own upload ring and file preview instead of `Progress variant="ring"` and `FileThumb`": closed. A chip and a row have the `Spinner` in the place of the mark, and only a tile whose amount is known draws a line along its square edge, which no `Progress` does. The type of a file is `fileTypeLabel`, as in `FileThumb`.
- "`@fabrials/ai-ui` copies its icons from Lucide instead of importing `lucide-react`": still the owner's. There is one module of them now (`chat-icons.tsx`), with the notices, and none that nobody draws.
- From Radiant, "Answers have no reading measure" and "No chat scroll container" (`0.12 C1`): still answered, and `turnAnchor` is what was left of the second.

## Tokens

None to add and none to remove.

## For the products

Two of the eleven use the chat, and neither imports what left.

**Radiant**

- `src/components/chat/citation-link.tsx:26`: `loadLinkPreview` returns `null` when the answer is not `ok`, and `null` is remembered now, as "this page has no preview". Throw there.
- In `src/app/globals.css` these rules say what the library says, or undo it, and can go: the reader's bubble (420 to 425), the composer with its hover and its focus, which brings the halo back (451 to 469), the 14 px of its words (470 to 472; at 16 they stand over the mark of the first key), and the key that is on (476 to 483). In forced colours the composer and the bubble have an edge of their own (521 and 523).
- `COMPOSER_TEXTAREA_PROPS` (`chat-thread.tsx:89`) can go: its `dir: "auto"` puts the placeholder of an empty field at the left of an Arabic page.
- `.fui-sources-trigger` with an edge (224 to 236) starts 9 px before the words, because its first icon stands under the first letter: no edge, or `margin-inline-start: 0`.
- An answer gets its `actions` when it ends (`chat-thread.tsx:662`). With `Conversation`, which `docs/fabrials-integration-plan.md:125` wants, that moves nothing any more.

**Palanaeum**

- In `src/web/app.css` the plate of `.pal-assistant .fui-composer`, its hover and its focus, which brings the halo back, can go (1988 to 1993 and 1999 to 2009).
- An answer gets its `actions` when it is done (`src/web/assistant/assistant-panel.tsx:125`), in a log of its own, and what is under it moves by 30 px. In a `Conversation` it does not.

On a phone Enter writes a line in both from now on, and the arrow sends. `submitOnEnter` brings the other back.

`web`, `ai-relay`, `glyphward`, `spanreed`, `admin`, `subsidized`, `onlyclerics`, `x-tracker` and `x-wrapped` draw none of these pieces.

## After the merge

- **Helpers that could leave the index in 0.15.** None of the eleven products imports one of them:

  | Of | Names | Who uses them |
  | --- | --- | --- |
  | Files | `attachmentCategory`, `attachmentDetail`, `formatPercent`, `hasPreview`, `clampProgress`, `reduceAttachments`, `EMPTY_ATTACHMENTS`, `toAttachmentItems`, `isUploading`, `DEFAULT_ATTACHMENT_LABELS`, `uploadErrorText`, `failureMessage`, `createLimiter` | Unit tests (`composer-012`, `ai-chat-interaction`, `labels`, `server-safe`, `client-boundaries`, `default-locale-probe`), `stories/composer-012.stories.tsx`, and the catalogue, which names seven |
  | The conversation | `END_THRESHOLD`, `scrollButtonName`, the type `ConversationMetrics` | `tests/unit/conversation.test.tsx`, and the catalogue, for a jump key of a host's own |
  | Sources | `sourcePath`, `sourcesLabel` | Unit tests (`ai-chat-content`, `labels`, `server-safe`, `client-boundaries`, `default-locale-probe`), `stories/ai-rtl.stories.tsx` |
  | Sources | `useCitation`, the type `CitationHandlers` | Nobody outside `citations.tsx` |
  | Code | `codeFilename`, which is *code*'s | Unit tests (`ai-chat-content`, `server-safe`, `client-boundaries`) |

  Only the index would lose them. The package itself reads them from their own modules, `formatPercent` for the context meter and the history of an account too, and `sourcePath` for the steps of a search.

  These stay: `AttachmentsError`, `hostnameFromUrl`, `sourceLabel`, `SourceFavicon`, `useLinkPreview`, `insertDictation`, `searchPhase` and every type of labels.
- **`Toggle variant="plain"`** has no user left in the library: `ComposerToggle` was the one. An example (`apps/site/components/examples/controls-012.tsx`) and a line of `tests/unit/controls-012.test.tsx` draw it.
