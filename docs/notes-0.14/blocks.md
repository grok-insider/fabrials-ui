# Notes for 0.14: the registry's blocks and the playground

What changes for somebody who installed a block with `shadcn add`, and what the scenarios of the playground show now. An installed block is the product's own file: it stays as it is until it is added again.

## Migration

### Every block

- **Every export and every prop is still there.** What is new is optional, and is said below. One function returns a promise now: `validateArguments`.
- **They are made of the pieces of `@fabrials/ui`**: `Card`, `Table`, `Field`, `Disclosure`, `StatusDot`, `Alert`, `CodePanel`, `ActionBar`. The pieces bring the look, the keyboard, forced colours and right to left, so a product that has a block gets the next repair of a piece by upgrading the package.
- **They need `@fabrials/ui` 0.14** (`StatusDot hollow`, a `Field` that names the control inside it). The CLI installs it. Only `data-explorer` and `date-range` still ask for `lucide-react`.
- **Mono is for what a person copies**: the names of tools, arguments, addresses, code. Labels, prices and counts are in the sans, and nothing is under 12 px.
- Code in them takes the ground of the plate it is on, by itself (`--fui-code`, and the next tone inside a card).

### One by one

- **`Comparison` is one table at every width.** It scrolls where it does not fit, and the names of its rows stay in sight. It drew a second version as cards for a phone. The classes `comparison-view`, `comparison-mobile` and `comparison-table` are gone, and a row that decides has `data-selected` where it had `data-highlighted`. The option to choose is a filled column that says "Best fit", and a value that is missing says "Not stated". The columns are named by the heads of the table and no longer by `h3`.
- **`Wizard` is a card of its own**: take it out of yours. It says "Step 2 of 3" in words where it drew numbered circles. `completeLabel` names the last button ("Create workspace"; it is "Complete" without it). The focus goes to the next step when a person moves, and stays where it is when a tool changes the step.
- **`validateArguments`** (`lib/mcp/schema.ts`) fetches its validator with the first arguments there are to check: it was 40 KB compressed on every page with a tool or the form of one. Write `await` where you call it. A call with wrong arguments is in the log now, as failed and with the reason, where it left no trace.
- **`ArgumentsForm`** takes an `id`, and `submitLabel={null}` draws no button: put a `<Button type="submit" form={id}>` in the footer of a dialog. An argument without a title is labelled with its name, in mono.
- **`DataTable`** no longer says how many rows are picked: put a `BulkActions` under it, which says so and has the actions. `numeric` in a column puts its digits under each other. The first column is the name of each row, and of its checkbox. A record is one line, and the table scrolls where the records do not fit: what the `render` of a column of sentences returns takes `whitespace-normal`. In **`SearchFilter`** the words in the empty field are "Search records", without dots, and the select is called "Category" (it was "Filter records").
- **`DateRangePicker`** opens its calendar on the first day chosen, or on today. It has one button for both fields and hides the icon the browser draws in each, except in Firefox, which has no way to hide it. It uses the `Calendar` of the package, so it no longer brings the shim: a product that got its `components/ui/calendar` this way adds it by name (`npx shadcn@latest add @fabrials/calendar`).
- **`ConfirmationDialog`** is an `alertdialog` that opens on Cancel, so Enter alone confirms nothing. It was a `dialog`, which a test that looks for the role will notice. `ConfirmDialog` of `@fabrials/ui` does the same and has more props: new code should use it.
- **`ConnectionPanel`** is one row once it is connected: the address, the protocol and Disconnect.
- **`SupportBadge`** is neutral in a browser without WebMCP, because there everything still works by hand.
- **`ExecutionLog`** is a list of calls that open, the newest one open. **`ResultView`** shows each piece as what it is (words, code, a picture, a link) and keeps the whole answer under "Raw JSON".
- **`ResourceExplorer` and `PromptCatalog`** have no heading: write yours. A resource is read each time it is opened.
- **`MCPDashboard`** has its log in the Tools tab, beside the form that fills it.
- **`MCPProvider`** loads the SDK of MCP when somebody connects, and not with the page. Nothing changes in its API. While the server asks a person for something, the log says "Waiting for an answer."
- **`WebMCPForm`** says what failed in an `Alert`, so it depends on `@fabrials/ui`, which it did not.
- **`ActionButton`** wears the house `Spinner`.

### The site

- `/playground/settings`, "Workspace settings", takes the place of "Display settings". The old `/playground#instrument-lab` finds it.
- `/api/demo/session`, with `/mcp` and `/owner` under it, is gone. It let an MCP client drive the page of somebody who had shared a token with it. The panel that made those sessions had left before, and nothing called it.

## Design

No sentence of `DESIGN.md` stops being true. One could be added to "The registry and other libraries", after "the WebMCP and MCP blocks": "A block is made of the pieces of the package and has no look of its own: its source ends in a product, where nobody here can repair it."

## Catalogue

- `lib/catalog.ts`: the description, the props and the note of the twenty entries are written again, and what had no row has one (`useWebMCPTool`, `toolField`, `SearchFilter`, `readResource`, `getPrompt`…). No slug, file or export changes, so no page moves. "Resources & prompts" is "Resources and prompts". A note marks code with backticks, as a prop does.
- `lib/ui-catalog.ts` is untouched.
- Two pages have a preview of their own: `elicitation-dialog` asks a question, and `resource-explorer` reads a resource and gets a prompt. Both showed the whole console.

To make again with `bun run registry:build`, when this is merged and once more after the version goes up (the entries ask for `@fabrials/ui@^` and the version of its `package.json`): `public/r/*.json` of the blocks. They are left out of these commits.

In `apps/site/AGENTS.md`, "The playground", a sentence to add at the end: "One with an agent is an `AgentScenario` (`components/playground/agent-scenario.tsx`): it has the requests, the tools by hand and the activity, and the scenario brings only its own application."

## Skill

`references/components.md`, "Registry blocks: WebMCP and MCP": the names, the exports and the paths of the table hold. The sentence over it should read:

> Installed as source by the shadcn CLI (`npx shadcn@latest add @fabrials/<name>`). They are made of the pieces of `@fabrials/ui`, so change the look in the package or with its tokens, and not in the copy. Import from where the CLI writes them. For a confirmation without an agent use `ConfirmDialog`, and for two dates in a `Field` use the `DateRangePicker` of the package.

## Third party

Nothing to add or remove. The picture of the quay in "An agent at work" (`apps/site/public/media/quay.svg`) was drawn for it.

## Requests

No row of `docs/requests.md` is about these pieces. What they would take from the packages, each with the place that needs it:

- **A table with a first column that stays** should fade only at its end. The fade of `.fui-table-scroll` (`fui-more`, `styles/base.css`) is a mask over the whole region, so once `Comparison` is scrolled it takes ink from the first letters of the names that stand still. With reduced motion there is no fade, although it follows the finger and not the clock: at 390 px the second option of `Comparison` ends at the edge, and nothing says that there is a third.
- **A `Toggle` in a table** breaks inside its word where it does not fit. A `Button` there keeps its words whole (`.fui-table .fui-button` in `styles/table.css`).
- **`InputGroupText`** keeps 14 px where the field beside it goes to 16, on a phone: an address in two parts (`fabrials.app/` and the name, in "Workspace settings") has two sizes.
- **`ToggleGroup`** takes Tab on its first key and not on the one that is pressed: with "2–10" chosen in "Workspace setup", the focus lands on "Just me".
- **`DisclosureSummary`** puts `count` after the words. A state that belongs at the end of the row (the calls of `ExecutionLog`) needs `[&>span:first-child]:grow`.
- **`BulkActions`** starts its words 16 px in, and the table over it 20.
- **`CodePanel bare`** draws no logo and still brings the eleven of the languages it highlights: 7.6 KB gzip on every page with an `ExecutionLog`.

To decide: two blocks do what a piece of the package does. `confirmation-dialog` is a `ConfirmDialog` with fewer props, and the `DateRangePicker` of `date-range` has the name of the package's own. They stay in 0.14 because people install them by name.

## Tokens

None to add or to remove.

## What it costs now

JavaScript named in the HTML of a page, KB raw and gzip, before (the base these commits start from) and after:

| Scenario | Before | After |
| --- | ---: | ---: |
| An agent at work | 930 / 311 | 905 / 303 |
| Workspace settings (was Display settings) | 930 / 311 | 893 / 296 |
| Project explorer | 2,311 / 753 | 914 / 305 |
| Reservation | 2,311 / 753 | 934 / 312 |
| MCP workspace | 1,661 / 481 | 921 / 306 |
| Shopping assistant | 1,005 / 320 | 942 / 315 |
| Travel planner | 1,035 / 330 | 933 / 312 |
| Support inbox | 1,035 / 330 | 913 / 304 |
| Workspace setup | 1,035 / 330 | 901 / 300 |

The SDK of MCP comes when somebody connects, and the validator with the first call.

## After the merge

- `site.md` asks that the validator not come with the page. It does not, so its figures for a scenario (294 to 350) and for the pages of the blocks (370) are from before: measure them again.
- `scripts/build-registry.ts` reads `import("…")` too, so what a block loads later is installed with it. `tests/registry.test.ts` holds that an entry installs every package its code names.
