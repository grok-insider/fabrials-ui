# Notes for 0.14: an agent at work

The rows of what an agent does, the tool call that can ask, the plan, the context window and a picture being made. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### The rows

- **Everything an agent does is one row.** `ReasoningDisclosure`, `SearchStepsDisclosure`, `ActivityDisclosure`, `ToolCall` and `AgentThinking` have the same box, and a step of a `TaskList` the same sizes: 32 px high (44 under a finger), a 16 px sign on the first line, the words, the time at the end, and what the row holds under its words. The rail of a search, the badges round its icons, the box round its count and the dot on a live icon are gone.
- **The ink says where it stands.** What waits, works, asks or failed is in full ink, and what is over is muted. A failure has its colour in the cross alone. `TaskList` did the opposite.
- **The mark is what moves.** It takes the place of the icon while the row works, and the words stand still; they were in the working light. When the words change, the new ones fade in.
- **Rows that follow one another in a `ChatMessage` touch**, so four steps read as one list. They do when they are straight inside it: a host that wraps each one in an element of its own keeps the gap.
- **The time** is in whole seconds, from the first one on (`3s`, `1m 04s`), at the end of the row. A step that arrives finished with a `startedAt` and no `endedAt` has no time; it counted up to now ("23h 10m").
- **Nothing undoes what the reader did.** A row is open as `open` says, else as the reader left it, else as it opens by itself. Reasoning that a reader closed while it streamed was opened again by the next word, and one opened after it had closed was closed; both stay now.
- **What opens by itself.** Reasoning, while it streams and for one second after. A `ToolCall` that asks, fails or is not allowed, whenever that comes and not only at its first render; a call that a reader closed stays closed.
- `defaultOpen={false}` keeps a `ReasoningDisclosure` closed while it streams, and only then, so `defaultOpen={streaming}` goes on working.
- `onOpenChange` is called for the reader, never for what a row does by itself. `ToolCall` and `SearchStepsDisclosure` take `open` and `onOpenChange` too, and every row passes `ref`, `id`, `style` and `data-*` to its root.
- **A screen reader hears the words of a row** when they change while it works, and once as the work ends. The rows were live regions, so each word that arrived in a body had the whole of it read again: an answer with its reasoning, a search, a call and a picture was 20 sentences and 132 words, and is 9 and 25. When two rows change at the same moment only the last one is said. The rows have no `role="status"` any more, except `AgentThinking`, which has no body. A test that looked for that role in a row looks for its words instead.
- A row at work takes 2 to 6 ms of the main thread in every second, where it took 33 to 61, and no frame is drawn when nothing works.

What a translation or a test changes:

| It was | It is |
| --- | --- |
| "Searched the web · 2 searches · 5 sources" | "Searched the web, 5 sources", or "Searched the web" |
| `SearchLabels.searches` and `sources` after `searched` | `searchedSources(count, locale)`, the whole sentence. A translation adds it, or that sentence stays in English. `sources` is the count at the end of a step |
| `searchDoneLabel(sources, searches, labels, locale)`, `searchLabel(phase, sources, searches, labels, locale)` | The same without `searches` |
| `ReasoningLabels.thoughtFor(seconds)`, "Thought for 64s" | `thoughtFor(seconds, locale)`, "Thought for 1m 04s" |
| `reasoningLabel(false, 0)`, "Thinking…" | "Thought for a few seconds" |
| `ToolCallLabels.done(name)`, with " in 1.2s" after it | `done(name, duration)`, which puts the time where the language wants it. A translation that takes only the name shows no time |
| `ToolCallLabels.errorTitle` | Gone |
| `TaskListLabels`: the word of a state, a colon and the title | `announce(title, state)` |
| `ContextMeterLabels.of(used, limit)`, with the unit and the share after it | `of(used, limit, unit, percent)`. With two parameters a screen reader hears neither the unit nor the share |

Classes. `fui-activity`, `-row`, `-trigger` with its `data-panel-open`, `-icon`, `-label`, `-time`, `-chevron` and `-body` stay. A row says its state in `data-status` (`pending`, `running`, `approval`, `done`, `failed`, `denied`), which was `data-live`. `fui-tool-call` is on the row itself and no longer round it. `fui-agent-thinking-label` and `-time` are `fui-activity-label` and `-time`. Every other part of a search step, of the mark of a step and of a tool call's failure is gone.

### Tool calls

- **A call can ask before it runs.** `state="approval"` opens the row on what would run, and `actions` holds the answers, outside the key of the row, so they are there while it is closed:

  ```tsx
  <ToolCall
    name="run_command"
    state="approval"
    input="bun run migrate --table invoices --batch 4018"
    actions={
      <>
        <Button size="sm" onClick={() => answer("once")}>Allow once</Button>
        <Button size="sm" variant="outline" onClick={() => answer("always")}>Always allow</Button>
        <Button size="sm" variant="ghost" onClick={() => answer("no")}>Don't allow</Button>
      </>
    }
  />
  ```

  The question is `labels.approval(name)`, "Allow run_command to run?", and is said once. The focus stays where it is when a call asks. When an answer takes its key away the focus goes to the row, not to the top of the page.
- `actions` is drawn in every state, so a failed call can offer "Try again" there.
- **Pass a command as a string.** A string is shown as it was given, wrapped between its words, and a flag is never cut in two. An object is shown as JSON.
- **A failure is a sentence** in plain ink under "read_file failed", over what the call was given. It was a red plate with the title "Error". `denied` opens by itself as `error` does, and `error` is its reason too.
- What a call was given and what it answered are written out only while the row is open: a closed call that answered 93 KB cost 2 ms at each render.
- The states of a tool part in the AI SDK:

  | AI SDK 7 | `state` |
  | --- | --- |
  | `input-streaming` | `pending` |
  | `approval-requested` | `approval` |
  | `approval-responded` | `running`, or `denied` when `approval.approved` is false |
  | `input-available` | `running` |
  | `output-available` | `done` |
  | `output-error` | `error` |
  | `output-denied` | `denied` |

### The mark, the plan and the context window

- **`AgentMark` has two drawings**, `wave` and `orbit`, and both are new: one light walks a still grid, across it while the agent thinks or writes and round it while it uses a tool. `dither`, `scan`, `lines`, `type`, `raster` and `fill` are gone, from `AgentThinking variant` too. `agentActivities` has the same keys and words. The mark is a `<span>` and no longer an `<svg>`, so a `ref` is an `HTMLSpanElement`.
- `AgentThinking shimmer` does nothing and goes in 0.15: the words are always still. `useWorkTime` reads the clock once a second; it read it ten times.
- **`TaskList`** has no bar over its steps. The header counts the ones that are over, "3 of 5".
- **`ContextMeter` writes its numbers in the language of the page**, through `formatCount`: "12.8K" where it was "12.8k", and "42.1K" where it was "42.1k". `formatTokens` still works and goes in 0.15: it is `formatCount(value, { compact: true, locale })`.
- The parts of the window have the colours a chart gives its series, in the same order, so the fourth and the fifth change. In forced colours each keeps its own, with an edge.

### A picture being made

- **`GenerationFrame` is a flat plate** in the shape of the result: the words at its foot, one thin line when the progress is known, and the working light on its edge. A failure is on the same plate, with its reason and what to do under it; it was a red one.
- `effect` is gone: delete the prop. A frame without it was plain already.
- `kind="document"` is gone, with `children` and the labels `document`, `documentFailed` and `documentReady`. A document that is being written is text: a `ChatMessage streaming`, or `<AgentThinking activity="writing" />` until there is something to read.
- A known progress is one `progressbar` with a name and a value. A screen reader hears that the picture is being made and that it is ready, and no longer each percentage.
- `onOpen`: the finished picture is a button named "Open" and its text alternative; the alternative was not said.
- Classes: `fui-generation`, `-frame`, `-status`, `-prompt`, `-error`, `-caption`, `-actions` and `-open` stay. The picture and the video are `fui-generation-picture`. The other parts are gone, and so are `data-kind` and `data-effect`.

### What was taken out, and what a person loses

On 8 November the owner asked for varieties of animation (`a01b49a`), and on 25 December for less ornament and nothing surplus. Each of these is one commit that reverts alone; its title is in the last column.

| Out | What a person loses | In its place | Commit |
| --- | --- | --- | --- |
| Six marks of `AgentMark` | A drawing for each kind of work, so who had learnt them could tell a search from an upload without the words | The two that stay, and the words | "an agent at work has two marks, not eight" |
| `GenerationFrame effect`: `ripple`, `refine`, `scan` | A picture that seemed to resolve in front of them | The words, the line and the light | "a picture being made has no field behind its words" |
| `GenerationFrame kind="document"` | A page that filled with rows and held the place of the document | The text itself, as it arrives | "a frame holds a picture or a video, and a document is text" |
| The bar over a `TaskList` | The shape of a long plan at a glance, with a segment for each step | The count and the mark of each step | "a plan is counted once, without a bar over its steps" |
| `SourceTally`, `SourceTallyProps` and `SearchLabels.reviewing` | The sources counted one by one while a search runs, with a tile for each site | `steps` and `sourceCount` of `SearchStepsDisclosure`, and `Sources` under the answer | "what a search found is in the search, not in a tally of its own" |
| `SearchLabels.searches` | How many searches there were, without opening the row | The row opens onto them | "a finished search is one sentence" |
| `ToolCallLabels.errorTitle` | Nothing: the row says that it failed | The reason | "a failed tool call has no \"Error\" title" |

## Design

- Motion, the vocabulary, "Something works": "The filament turns along the edge of the one thing that works, or walks the mark at the head of its row, or the words that name the work breathe", in `WorkingLight`, `AgentMark`, `ShimmerText`.
- Components, `@fabrials/ai-ui`, from "the answer's steps" on: "the answer's steps and follow-ups (ToolCall, which can ask before it runs, SuggestionChips), and the agent at work: AgentThinking and AgentMark (a light that crosses a still grid while the agent thinks or writes, goes round it while it uses a tool, and settles on a tick or a cross), TaskList, GenerationFrame (pictures and videos), ContextMeter, and the streaming caret of ChatMessage. These carry the working light only while they work, say their state in words, never read out what grows under them, and hold still under reduced motion."
- Components, a sentence to add after it: "What an agent does is a row: 32 px, a 16 px sign on the first line, the words, the time at the end, and what the row holds at the indent of the words. What waits, works, asks or failed is in ink and what is over is muted; no rail, badge or plate. What the reader opened or closed stays so."
- Accessibility, right to left: "the marks of a search" becomes "the rows of an agent's work".

## Catalogue

Done in this branch: `agent-thinking`, `activity-disclosure`, `tool-call`, `task-list`, `generation-frame` and `context-meter`, each prop in a row of its own. `tool-call` has a set of examples now (`apps/site/components/examples/tool-call.tsx`), one of them a command that asks, and a page in Storybook, Agents/Tool call. It said that a call closes with Escape; it never did, and the sentence is gone.

`/docs/source-tally` disappears. The site has no redirects for the routes that go (`apps/site/next.config.ts`).

Stale in this branch, and made again by `bun run registry:build`: `apps/site/lib/demo-code.generated.ts`, which loses the code of `activity-disclosure` and `tool-call`: the pages of both show their examples, and the demos are gone.

## Skill

`references/components.md`, the rows as they should read:

| Component | Use for |
| --- | --- |
| `ToolCall` (`name`, `state` `pending`, `approval`, `running`, `done`, `error`, `denied`, `input`, `output`, `error`, `duration`, `icon`, `actions`, `open`, `onOpenChange`), `toolCallLabel`, `toolPayload` | A tool call in an answer, as one row. `state="approval"` asks: the row opens on the exact command (pass it as a string) and `actions` holds "Allow once", "Always allow" and "Don't allow". It opens by itself when it asks, fails or is not allowed, and the reader's choice stands after that |
| `ActivityDisclosure`, `ReasoningDisclosure`, `SearchStepsDisclosure`, `SearchStepList`, `ActivityIcon` | Reasoning, searches and any other work inside an answer, as rows that open: straight inside the `ChatMessage`, one after the other, so they read as one list. While one is live the agent's mark stands in the place of its icon and the time counts at the end (`timer`, `startedAt`) |
| `AgentThinking` (`activity` `thinking`, `searching`, `reading`, `writing`, `running`, `rendering`, `uploading`; `label`, `status` `working`, `done`, `failed`, `tone`, `timer`, `startedAt`, `endedAt`), `AgentMark` (`variant` `wave`, `orbit`; `outcome`) | The line that says an agent is working on a reply before there is anything to show. The words say what it does; the light crosses the mark while it thinks or writes and goes round it while it uses a tool, and the mark settles on a tick or a cross. The mark alone is for a dense row, beside words |
| `TaskList` (`tasks` with `status` `pending`, `running`, `done`, `failed`, `skipped`, `detail`, `meta`, `activity`; `title`, `labels`) | The steps of an agent's plan as they are worked through; with a `title`, a count of the ones that are over |
| `GenerationFrame` (`status` `queued`, `generating`, `done`, `failed`; `kind` `image`, `video`; `progress`, `startedAt`, `src`, `poster`, `alt`, `aspectRatio`, `error`, `actions`, `downloadName`, `onOpen`, `prompt`, `showPrompt`) | A picture or a video being made, in the shape of the result from the start, and what arrives. `actions` (`["download", "copy"]` or your own keys) shows over the finished picture, and `onOpen` makes it a button that opens a viewer. A document being written is a `ChatMessage`, not a frame |
| `ContextMeter` (`parts`, `limit`, `warnAt`, `dangerAt`, `legend`, `format`, `unit`) | How full an agent's context window (or any budget) is |

The row of `SourceTally` goes.

`references/style-rules.md`, the bullet on `SeriesChart` and dither: delete "`GenerationFrame` keeps the field plain unless an effect is requested."

## Third party

- `THIRD_PARTY.md`, Vercel AI Elements: add "tool" to the list in brackets, after "reasoning". `tool-call.tsx` was rewritten from it. That module and `activity.tsx` carry the notice of the licence now.
- `docs/provenance.md`: a row for `ai-ui/tool-call.tsx`, "Vercel AI Elements tool (Apache-2.0) and Radiant's `features/core/tool-part.tsx`", used by "Radiant tool rows".

## Requests

None of the open rows is about these pieces.

## Tokens

None to add and none to remove. Two things to know:

- The well of a tool call is `--fui-fill`. `--fui-code` is the tone of a card, so on a card or in a `SidePanel`, where Palanaeum has its assistant, a well of it has no surface.
- The registered properties `--fui-agent-t`, `--fui-generation-ripple`, `--fui-refine-pass`, `--fui-refine-band`, `--fui-scan-band` and `--fui-page-t` are gone, with the drawings that used them.

## For the products

- Radiant draws an edge round `.fui-activity-trigger` (`src/app/globals.css:223-236`). The rows of an answer touch now, so the edges would too: take that selector out of both rules and leave `.fui-sources-trigger`.
- Radiant's own `thoughtFor` (`chat-transcript.tsx:175`) and its `defaultOpen` that follows the stream (`chat-metadata.ts:128`) go on working as they are.
- `web` draws its approvals by hand (`components/urithiru/approval-actions.tsx`, in `thread-view.tsx`): that is a `ToolCall state="approval"` with two `actions`.
- A product with a row of its own beside these gives it the same columns: `ActivityDisclosure`, with `icon`, `label` and what it holds as children.

## After the merge

- **The inks of JSON.** What a tool was given is coloured by `.fui-token-*`, which only have a colour inside `.fui-code-panel` in this branch. *code* defines them anywhere. Then add this to `tests/visual/tool-calls.spec.ts`; it fails before:

  ```ts
  test("the JSON of a call has the inks of code", async ({ page }) => {
    for (const theme of ["dark", "light"]) {
      await open(page, theme);
      const inks = await frame(page, "tool-error")
        .locator('.fui-tool-call-code [class^="fui-token-"]')
        .evaluateAll((tokens) => [...new Set(tokens.map((token) => getComputedStyle(token).color))]);
      expect(inks.length, theme).toBeGreaterThan(2);
    }
  });
  ```

- **Lines that wrap.** *code* gives `.fui-code-panel-body[data-wrap]` its own rules. With them, `ToolPart` passes `data-wrap={part === "input"}` and `activity.css` loses the two rules that start with `.fui-tool-call-part[data-part="input"]`, and `.fui-tool-call-code:focus-visible`, which the panel's body has too.
- **The gap of a message.** `.fui-chat-message-body > .fui-activity + .fui-activity` takes back the 12 px that the body puts between its parts. A unit test in `tests/unit/agents.test.tsx` holds the two together; if *chat* changes that gap, it says so.
- **Rules of mine in the sheets of *chat*.** `sources.css` names `.fui-activity-trigger` in the two rules of its chevron, which `activity.css` has for itself, and `.fui-search-result-host` and `-path`, which nothing draws. *chat*'s copy also has the rules of `.fui-source-tally`. All of them go. The one rule for `Loading` left at the end of `activity.css` is for `.fui-attachment-ring` and `.fui-stream-caret`, which are *chat*'s.
- Two sentences of other notes no longer hold: in `foundation.md`, "`AgentThinking`: `shimmer` keeps its meaning", and in `data.md`, "The count of `SourceTally` is plain text now".
- **Helpers that may leave the index**, which no product uses: `ActivityIcon`, `reasoningLabel`, `searchDoneLabel`, `searchLabel`, `countSearches` (nothing in the package uses it either), `searchStepLabel`, `searchStepKindLabel`, `agentActivities`, `useWorkTime`, `formatTokens`, `toolCallLabel`, `toolPayload` and the type `ToolPayload`. Radiant uses `searchPhase`; `useArrivals` and `SearchStepList` are worth keeping for a host that draws rows of its own.
