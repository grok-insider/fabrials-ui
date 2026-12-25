# What products ask of the library

One list of what a product needed and the library did not have: a missing piece, a rule a host had to override, a component a product built better than ours. Add a row when you find one, with where in the product it shows. When a version answers it, the row goes: its migration note says how to adopt the answer, and git keeps the question. A product's override that is taste (its own look, recorded in its `DESIGN.md`) is not a request.

## Open

Who has to move is in the last column: `owner` when it needs a decision, `second product` when one product is not enough to know the shape.

| Request | Where it shows | Waiting for |
| --- | --- | --- |
| A list of conversations: pinned, by recency, searched, renamed, shared | Radiant `src/components/app/app-sidebar.tsx` | second product |
| A prompt to install the app | Radiant `src/components/settings/install-app.tsx`, `src/lib/pwa.ts` | second product |
| Filters kept in the URL | Radiant `src/components/admin/url-filter-toolbar.tsx` | A recipe: the router is the product's |
| A frame for a rendered thing (a diagram, a chart, a drawing): title, source, copy, download, full screen, an error that keeps the source | Radiant `src/features/core/feature-frame.tsx` | owner: it draws nothing by itself, and generative UI from our own catalogue is studied in its place (`docs/research-generative-ui.md`) |
| A table that sorts, selects and resizes its columns | The audit of 0.11 | owner |
| Form validation on Base UI's `Form` | The audit of 0.11 | owner |
| A tree view, a time picker, a menubar | The audit of 0.11 | second product |
| A player for a series of slides, each with its own time | X Wrapped's story | second product |
| `NumberField` in the language of the page when nobody gives one: it is the reader's today, which a server cannot know | `packages/ui/src/number-field.tsx` | owner |
| A `SidePanel` that is open from the start appears after the page: its width is not known on a server | `packages/ui/src/side-panel.tsx` | A width the host may give |
| `ProviderCard` leaves out the lines whose label starts with "Reset" when it has an inventory of resets: a rule on an English word, copied in Spanreed and in ai-relay | `packages/ai-ui/src/providers.tsx`; Spanreed `crates/spanreed-adapters/src/resets.rs` | A kind `Reset` in `MetricKind` (`fabrials-libs`, `crates/fabrials-types/src/metric.rs`), and `fabrials-model` with it |
| The key of a period's total is an English sentence, "client · Account period", and the table shows it as it comes | Spanreed `crates/spanreed-adapters/src/usage/mod.rs` | Two fields, the client and the session or `null` |
| `SynchronizedAccounts` groups by machine, with an action for each account ("Re-authorize") | ai-relay `frontend/src/components/synced-accounts.tsx` | A `hostname` in the contract, and a place for the action |
| One time zone for a whole product | ai-relay | A `timeZone` beside `locale` in `LabelsProvider` |
| A date picker that is read only, as a `Select` and a `Combobox` can be | `stories/control-rows.stories.tsx` | second product |
| A row that a workbook hides is shown: all the rows of a sheet are of one height | `packages/ui/src/spreadsheet-read.ts` | second product |
| A tip with more than about eight series is taller than a short plot, and a card that clips cuts it | `packages/ui/src/styles/chart.css` | A product that draws that many |
| More kinds of chart | The audit of 0.11 | second product: a new kind is a function that places its values (`packages/ui/src/chart-logic.ts`) and one path |
| `@fabrials/ai-ui` has copies of the icons it uses instead of `lucide-react` | `packages/ai-ui/src/chat-icons.tsx` | owner: a dependency of the package |
| `SelectValue` shows the raw value unless the root is given `items` | Base UI | It is how the primitive works; every example gives `items` |

What each product can delete when it takes a version is in that version's migration note: [*The products*](migration-0.14.md#the-products) of 0.14.
