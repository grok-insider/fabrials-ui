# Notes for 0.14: code, and the answers and steps kit

## Migration

### Code: the look

Seen on upgrading, without touching code.

- **One flat surface.** `CodePanel`, `CodeTabs`, `PackageInstall`, `CodeBlock` and `Snippet` are a plate of `--fui-code`, with no edge, no line and no band under the head. In forced colours each has an edge.
- **Code on a plate takes the next tone.** In a `Card`, a `SidePanel`, a `StatePanel` and the plate of an `AuthLayout` it stands on `--fui-surface-inset`. On a plate of your own with the tone of a card, set `--fui-code: var(--fui-surface-inset)`.
- **All of it starts 20 px in, 16 in an answer:** the title, the tabs, the numbers and the code. A line to look at has a neutral fill from edge to edge, and a line of a change its tint and its sign, without the bar both had at the left.
- **The head says one thing:** the file, or the language when there is no file. `CodeBlock` no longer adds the language beside a file's name. A path is in mono; the name of a language, or a title in words, is in the sans.
- **Code tabs that do not fit** fade towards the ones that wait, as every strip of tabs does.
- **The copy key keeps its name.** Its glyph turns into a green tick, or into the red octagon of a failure when the clipboard refuses, and then words beside it say how to copy by hand. `CodeBlock` and `Snippet` said nothing when a copy failed.
- **A copy works on a page without HTTPS.** `useCopy` writes with `copyText` of `@fabrials/ui/export`, so every copy key does.
- **Code that is selected and copied by hand is the code.** A blank line came out with a space in it, and an editor that reads only the text of what is pasted got every line glued to the next.
- **Code has its inks wherever it stands**: in a panel, an answer, a tool call or a `pre` of your own around `CodeLines`. None of them is Stormlight. A plain name is in the ink of the code.
- **TSX is read right.** `<` opens a tag only where a value can start, so `useState<string | null>(null)` is no longer a tag; what stands between two tags is text; a template inside a template, a regular expression and a word after a dot are what they are.
- **A long answer costs less while it is written.** A line that did not change is not drawn again, and a block has less than half the elements it had.
- **The logo of a language that is not highlighted** (Swift, Kotlin, Java, C and twelve more) is fetched the first time one is drawn. Until then, and for good if it cannot be fetched, the glyph of a file stands in its room. `.sql` finds its glyph.

### Code: your own CSS and markup

| 0.13 | 0.14 |
| --- | --- |
| `.fui-code-block-body`, `.fui-code-tabs-panel` | `.fui-code-panel-body`, which is the `pre` |
| `.fui-code-block-title`, `-filename`, `-language` | `.fui-code-panel-title`, with `.fui-code-panel-file` on a name in mono |
| `.fui-code-block-actions`, `.fui-code-block-action` | `.fui-code-panel-keys`; each key is a `Button`, and the one that copies has `.fui-copy-button` |
| `.fui-code-panel-float`, `.fui-snippet-copy` | `.fui-copy-key`, around the key and what it says |
| `.fui-code-panel-status` | `.fui-copy-key-failure` |
| `.fui-code-tabs-language` | `.fui-language-icon` |
| `.fui-token-variable` | none: a plain name has no element of its own |
| `--fui-code-gutter` | none: the room of the numbers and of the signs is worked out |
| `data-line-numbers` and `data-wrap` on the block or the panel | the same, on `.fui-code-panel-body` |

- `.fui-code-block` is a `.fui-code-panel` as well, and `.fui-code-block-header` a `.fui-code-panel-bar`: a rule of yours for the panel reaches the block.
- **A `CodeBlock` outside `.fui-markdown` has no margin of its own.** In an answer every kind of code keeps 16 px over and under it, 8 in a list, and none after the last piece.
- **The code is a region with a name and a tab stop only while it holds more than it shows.** `CodePanel` names it as `CodeBlock` did (`labels.region`). In `CodeTabs` the panel of the tab is the box that scrolls, so there is one stop and not two.
- `CodeLines` gives a `code` of the class `fui-code-lines`. In a `pre` of the class `fui-code-panel-body` it scrolls as in the panel, and `data-wrap` or `data-line-numbers` on that `pre` fold its lines or number them.
- Every line but the last ends in its break, in the markup too, and a blank one holds nothing else (it was a space). The text of a panel is its code: read it with `textContent`, since `innerText` adds a break for the end of each block. Lines of another highlighter keep their blank ones in a selection when each ends in its break.
- New words: `labels.copyFailed` in `CodeBlock`, `labels.region` in `CodePanel`, and `labels` in `Snippet` (`copy`, `copied`, `copyFailed`; the scopes are the same).
- `languageMark` answers for the same 27 languages; `path` is optional, and missing in the 16 whose logo is fetched.

### Marks and differences

- **A mark leads to its note, and the note leads back.** A range with an `id` is a link, reached with Tab, and so is the number of its note. The focus goes to the other end and the address of the page stays as it was. In the markup such a mark is `a.fui-mark` around a `mark`; one without an `id` is still a `mark.fui-mark`.
- **Quieter.** A removal is muted and struck through, an addition is in ink and underlined. A mark of `severity="note"` is neutral.
- The number of a mark stays in its tint on a page with Tailwind, whose reset lifts every `sup`.
- `MarkedText`, `AnnotationList` and `TextDiff` are client components now.

### The answers and steps kit

- **Flat, in the pieces of the set.** An answer is a neutral fill with its letter in muted ink. The one that was picked has an edge, and once the group is judged its verdict is one glyph at the end.
- **`ChoiceFeedback` has no plate.** It stands on the ground of the answers over it, the glyph in the column of their letters, the verdict in ink and your words under it. Only the glyph has a colour. The room around it is yours: 12 px under the answers, and between two of them.
- **`RevealCard` is a `Card`** and its key a `Button`; the answer fades in after a press of the pointer and is there at once after a key. **A `RatingBar` is made of `Button`s**: `tone` is a square before the word, no longer the colour of the word. Without numbers (`shortcuts={false}`, or a finger) the words stand in the middle.
- **`StepControls` never moves its keys.** The play key and the counter keep the room of the longest thing they can say, and the key that goes back to the start is the first. The speeds are a `ToggleGroup`: each keeps `aria-pressed`, a press on the one that is on changes nothing, and they are at the end of the bar, after your `children`. `speed` is 1 when it is not given.
- **`OnScreenKeyboard`** has keys of one size, with no plate behind them, and a row that fits any screen. Its glyphs are 20 px and nothing cuts them, a press between two keys types one of them, and Shift has a glyph and a name. A key without a `name` is said in the language of its `lang`.
- **An answer in another script** reads in its own direction and stands beside its letter, in a `bdi`.
- `ref` works on `ChoiceGroup`, `RevealCard`, `RatingBar`, `StepControls` and `OnScreenKeyboard`, and a callback of yours is cleaned up once.
- Gone: `.fui-choice-feedback-body`, `.fui-step-controls-speed`, `-speeds` and `-speed-label`, the `data-row` on a row of the keyboard, and the custom properties `--fui-choice-gap`, `--fui-choice-edge`, `--fui-choice-surface`, `--fui-choice-ink`, `--fui-reveal-gap` and `--fui-rating-ink`. A group sets `--fui-choice-size`, the height of an option of one line.
- `OnScreenKeyboard` no longer takes `onContextMenu`, `onMouseDown` or `onPointerDown`, which it overwrote.

**What it costs, for the owner to decide.** Nobody uses it: Radiant asked for `ChoiceGroup`, `RevealCard`, `Countdown` and `OnScreenKeyboard`, and has since dropped the screens they were for. It is about 1,860 lines in ten modules, and 7.9 KB of the 255 KB sheet that every product loads (1.3 KB compressed); they were 1,920 and 12.5. `MarkedText` and `TextDiff` are another 430 lines. Its JavaScript costs nothing to a product that does not import it. The transport for steps is the one part somebody still draws by hand (see Requests).

### Countdown and durations

- **`Countdown` shows days while there are any:** "1d 02h" and not "26:00:00". `format="mm:ss"`, `"h:mm:ss"` and a function of yours are as they were.
- **The tone is the ink of the glyph and the figure**, on a neutral fill. It had a tint, an edge and a coloured plate. `--fui-countdown-tone` and `--fui-countdown-figure` are gone; `--fui-countdown-ink` is the one that is left to set.
- `size` takes `default` or `md`, and `sm`. `data-size` says `default` or `sm`.
- **`formatDuration` has days:** from a day up `style: "short"` is "1d 02h" and `style: "spoken"` is "1 day 2 hours", and both stop at the hours. 100 hours were "100h 00m". The clock ("26:00:00") did not change.
- **`formatDuration(ms, { style: "short", tenths: false })`** leaves the tenths out under ten seconds, for a clock that ticks once a second: "8s" and not "8.0s".

### Words

New scopes of `LabelsProvider`: `choiceGroup`, `choiceFeedback` (`correct`, `incorrect`, `partial`), `countdown` (`label`, `left`, `done`), `markedText` (for the marks and their notes), `onScreenKeyboard`, `revealCard` (`reveal`, `key`), `stepControls` and `textDiff`. A prop on the component wins. The digits of markers, numbers, counters and speeds follow the locale of the provider. Two types are new with them: `ChoiceFeedbackLabels` and `RevealCardLabels`.

### Exports that left

- **`backspaceAtCaretWithoutSegmenter`** existed for its test. `backspaceAtCaret` does the same work in an engine without `Intl.Segmenter`.

### Exports to take out with the other helpers

They are in the index and no product imports them. The catalogue and the rows below no longer name them.

| Export | Instead |
| --- | --- |
| `highlightCode`, `packageCommand`, `PACKAGE_MANAGERS`, `highlightedLanguages`, `SyntaxToken`, `SyntaxKind`, `PackageManager` | `CodeLines` draws highlighted code in a frame of your own; `PackageInstall` writes the command of each package manager |
| `useCopyToClipboard`, `codeFilename` (`@fabrials/ai-ui`) | `useCopy({ resetAfter: 2000 })` of `@fabrials/ui`, where `copied` is `status === "copied"`; `CodeBlock download` names its file |
| `segmentText`, `diffWords`, `TextSegment` | `MarkedText` and `TextDiff` do it themselves |
| `insertAtCaret`, `backspaceAtCaret`, `neighbourKey`, `CaretEdit`, `KeyBox`, `KeyDirection` | `OnScreenKeyboard` with a `target` writes at the caret and moves between its keys |
| `COUNTDOWN_MARKS`, `COUNTDOWN_THRESHOLDS`, `deadlineTime`, `remainingMs`, `wholeSeconds`, `crossedMark`, `toneOf` | `useCountdown` |

`formatCountdown` goes in 0.15. `languageMark`, `LanguageIcon`, `CodeLines`, `clockOffset`, `StepPlayerState`, `DiffPart`, `TextRange` and `TextRangeSeverity` stay. When `useCopyToClipboard` goes, the comment of `CopyButton onCopy`, which names it, goes too.

## Design

- `DESIGN.md:30`, the role of `--fui-surface-inset`: "Band inside a plate (a table head), and code on a plate". A code bar is no band.
- `DESIGN.md:47`, at the end: "The logos of the languages that are highlighted come with the panel; any other is fetched when it is drawn, and a file stands in its place until then."
- `DESIGN.md:199` (Answers and steps): "ChoiceGroup with ChoiceOption (a fill, its letter, and an edge on the one that was picked), ChoiceFeedback (a glyph and words under them, with no plate), RevealCard with RatingBar, StepControls, MarkedText with AnnotationList (a mark leads to its note and the note back) and TextDiff", and the rest as it is.
- `DESIGN.md:200` (Docs pieces): "CodePanel, CodeTabs, PackageInstall and Snippet share one flat plate, with the title and the code on one line 20 px in and one key that copies. Syntax uses the muted `--fui-syntax-*` inks, never Stormlight, and a plain name has none."
- `DESIGN.md:202` (Brand and chrome): Snippet goes, since it is named with the docs pieces.
- `DESIGN.md:203` (Patterns): "Countdown (days, then a clock; its tone is the ink of the glyph and the figure)".
- `DESIGN.md:206`: "CodeBlock (CodePanel in an answer) with `.fui-markdown` for the rest of it".

## Catalogue

Rewritten in `ui-catalog.ts`, with a row and a sentence for each prop: code-block, code-panel, code-tabs, snippet, package-install, choice-group, reveal-card, step-controls, on-screen-keyboard, countdown, marked-text and foreign-text. No route is new and none disappears. The drawings of the gallery (`components/specimens`) are as they were, except the one of `Countdown`, which is the component now. They still show the look of 0.13, with signs that none of these pieces has now: a line under the head and words in Stormlight in "Code panel", "Code tabs", "Package install" and "Code block", and a tint of Stormlight in "Choice group", "Reveal card", "Marked text" and "Foreign text". Each can be the piece itself, at rest.

The demos of countdown, choice-group, reveal-card and step-controls are gone from `ui-demos-012.tsx`: a page whose example set has a preview draws that one, and never the demo. Six more are never drawn, for the same reason: alert, attachments, chat-composer, clip-button, inline-confirm and local-time.

## Skill

`references/components.md`:

- `:83`: "A countdown to a deadline | `Countdown deadline={…}` (`offset` corrects this device's clock; days while there are any) | A `setInterval` counting down from a number".
- `:228`: "Commands to run | `Snippet` (`prompt`, `label`), `CopyButton` for a key of your own | A long one folds under its own start; a line that starts with `#` is a comment and is not copied".
- `:231`: "A keyboard for a script the device lacks | `OnScreenKeyboard` (`rows`, `target`, `onKey`, `dir`, `label`), `useOnScreenKeyboard` | The layout is your data. It writes at the caret of `target`, which keeps the focus; the hook remembers whether it is up". The three helpers go.
- `:273`: "A deadline | `Countdown` (`deadline`, `offset`, `onDone`, `format`, `size`), `useCountdown` | Every reading is `deadline - now`, so a tab that slept is right. It speaks at ten, five, two and one minute and at the end. `clockOffset(serverNow, Date.now())` gives `offset`". `formatCountdown` and `remainingMs` go.
- `:325`: "The answers to a question | `ChoiceGroup` (`markers`, `multiple`, `shortcuts`, `columns`, `size`, `result`, `readOnly`) with `ChoiceOption` (`value`, `description`, `ruledOut`, `result`) | Radios, or check boxes with `multiple`. `result` closes the group and marks the pick; give the right option it missed `result=\"missed\"`".
- `:326`: "What became of an answer | `ChoiceFeedback` (`tone` `correct`, `incorrect`, `partial`, `neutral`) | A glyph and words under the group, with no plate: put both in a stack with a `gap` of 12 px. It is a `status`, since a wrong answer is not an emergency".
- `:327`: "A question, then its answer, then how it went | `RevealCard` (`front`, `back`, `label`, `onRevealedChange`), `RatingBar` (`options`, `onRate`, `resetKey`) | Space reveals and the digits rate. One rating for each card: pass its id as `resetKey`. Two bars on a screen answer to the same digits, so turn `shortcuts` off on one".
- `:328`: "Something shown in steps | `StepControls {...player}` with `useStepPlayer({ count })` (`reset`, `speeds`) | It waits while the page is hidden, and a step taken by hand pauses it".
- `:329`: "Corrections, and what changed | `MarkedText` (`text`, `ranges`) with `AnnotationList` (`items`), `TextDiff` (`before`, `after`, `legend`) | Give a range and its note the same `id`: each leads to the other". The five helpers go.
- `:346`: "A sample of code | `CodePanel` (`code`, `language`, `title`, `lineNumbers`, `highlightLines`, `addedLines`, `removedLines`, `highlightWords`, `copyValue`, `bare`) | `title` is the file. Shiki's lines go in as children, in a `code` with one element for each. `CodeLines` is the code alone, for a frame of your own".
- `:347` and `:348` stay. `:351` goes.
- `:352`: "The logo of a language | `LanguageIcon language={…}` | Decorative: the name or the file goes beside it. A plain glyph for SQL, JSON and languages without a logo".
- `:391`: "Code in an answer | `CodeBlock` (`code`, `language`, `filename`, `wrap`, `download`, `actions`, and what marks lines in `CodePanel`), and the class `.fui-markdown` | Map the fenced code of your renderer to it. `.fui-markdown` styles the rest: task lists, keys, tables, footnotes".
- `:317` (the server-safe helpers): `languageMark` stays.

## Third party

`THIRD_PARTY.md:11-17`: Simple Icons is in two files, `packages/ui/src/language-marks.ts` and `packages/ui/src/language-marks-more.ts`. Rust, Git, JavaScript and GNU Bash are still in the first. The NixOS snowflake, OpenJDK's Duke, the Markdown mark and the .NET logo are now in `language-marks-more.ts`. Both files carry the notice in a comment that survives the build. So does `packages/ai-ui/src/code-block.tsx` now, for Vercel AI Elements, whose row does not change.

## Requests

- `docs/requests.md:29` (no timer), `:35` (no answer options), `:36` (no flashcard) and `:51` (no on-screen keyboard): answered in 0.12, and Radiant has since dropped the screens that asked (its commits `8db6bff` and `68e013a`).
- `docs/requests.md:37` (no transport for steps) stays open, with `StepControls` as the answer: Radiant still draws one in `features/algorithm/view.tsx` and `features/simulation/view.tsx`.
- `docs/requests.md:83` (the glyphs of `OnScreenKeyboard` are small): answered. They are 20 px on a line of 32.
- Open, for the copy keys: `CopyButton` still renames itself "Copied" and says nothing when the clipboard refuses. The keys on code keep their name and say both. One of the two should win.

## Tokens

None to add and none to remove.

## For the products

- **Radiant** draws an edge round `.fui-code-block` and `.fui-code-panel` and a line under `.fui-code-block-header` (`src/app/globals.css:174-186`), and their edge in forced colours (`:519-520`). All of it can go.
- **`web`** (`app/globals.css:260-261`, `:375-376`), **Palanaeum** (`src/web/app.css:221-229`) and **AI Relay** (`frontend/src/app/globals.css:220`) draw an edge round `.fui-snippet` or `.fui-code-panel`: those selectors can go.
- **OnlyClerics** can delete its `formatCountdown` (`lib/timers.ts:77`): `formatDuration(ms, { style: "short", tenths: false })` gives the same text, also for a negative or a missing number.

## After the merge

- **With *chat*.** Git stops at `packages/ai-ui/src/styles/markdown.css`, `packages/ai-ui/src/chat-icons.tsx`, `tests/unit/ai-rtl.test.ts` and `tests/unit/ai-chat-content.test.tsx`. The icons are *chat*'s: they have the octagon, the one that mine adds. In the sheet, three places: *chat*'s three rules for a bare `pre` with mine after them; mine; and my rule for `.token.deleted` with *chat*'s comment over the table. In its rule for forced colours, `pre:not(.fui-code-block pre, …)` becomes `pre:not(.fui-code-panel pre, .fui-snippet pre, …)`, or a panel in an answer has two edges: `code-block.spec.ts` says so. Its bare `pre` has lines of 22 px and a panel of 20: `1.25rem`. In `ai-rtl.test.ts`, *chat*'s line for the message of the user, and mine for the code; in `ai-chat-content.test.tsx`, mine.
- **With *media*.** In `code.css` both sides of the one place go. `labels.tsx` and `refs.test.tsx` keep both, without `repoInfo`. The imports of `docs-pieces.stories.tsx` and `code.test.tsx` are mine without `File`, `Files`, `Folder` and `RepoInfo`. `speed-group.tsx` is the same file in both.
- **Pictures.** These references hold a piece of mine: `answers`, `code-markdown`, `docs-pieces`, `parts-display`, `tool-calls`, `surfaces`, `labels`, `ai-rtl`, `shell-012`, `states`, `ai-chat-streamdown-output`, `components`, `public-site` and `instrument`.
- **Generated files.** Two are stale until `bun run registry:build`: `apps/site/lib/demo-code.generated.ts`, and `apps/site/public/r/init.json` since `tokens.css` changed in the base (`9bc7df35`).
