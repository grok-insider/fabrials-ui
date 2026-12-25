# Notes for 0.14: accounts and usage

What changes for a product in the pieces that show accounts, limits, usage, history and migrations. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### The words

- **A product says the family's words once.** `LabelsProvider` has a scope `accounts`, with a key for each piece: `apiKeyFields`, `apiKeyForm`, `balanceCard`, `consumptionView`, `hostedMigration`, `linkedAccountUsage`, `migrationReview`, `observationStatus`, `privateHistory`, `providerCard`, `resetInventory`, `routingExplanation`, `routingPolicyForm`, `synchronizedAccounts` and `synchronizedConsumption`. A piece inside another reads its own key, and what a piece is given in `labels` wins. The type of the whole is `AccountsLabels`, so `const es = { … } satisfies AccountsLabels` checks that a translation is complete.

  ```tsx
  const labels: FabrialsLabels = {
    accounts: {
      balanceCard: { title: "Saldo", available: "Disponible" },
      providerCard: { resets: (day, time) => (day ? `Se reinicia el ${day}, ${time}` : `Se reinicia hoy, ${time}`) },
    },
  };

  <LabelsProvider labels={labels} locale="es">…</LabelsProvider>;
  ```

- **A group of words can be given in part**: `expiry`, `status`, `reset`, `provider`, `groupOptions`, `groupHeadings`, `states`, `kinds`, `directions`, `sessionDirections`, `reviewLabels` and `phases`. `labels={{ kinds: { request: "Petición" } }}` leaves the other two in English; before, some groups had to be written whole or lost the rest. A `LabelsProvider` inside another one replaces all the words of each piece it names.
- **`ProviderCardLabels.resets` is a function** of the day and the time, and the day is `null` when it is today. A language in which a word depends on the hour ("a la 1:00", "a las 2:00") writes the sentence so that it does not.
- **Words that carried a separator do not any more**: `stale` ("Last known reading"), `partial` in `SynchronizedAccountsLabels` and `ConsumptionViewLabels`, and `sessionLabel`, `localInstallation` and `statusLabel`, which ended in a colon. No default has an arrow, a dash or a middle dot.
- New words, each with an English default: `next` (`ResetInventoryLabels`); `remainingOf` (`BalanceCardLabels`); `usedOf`, `noLimit` and `notReported` (`ProviderCardLabels`); `status` (`SynchronizedAccountsLabels`); `emptyDescription` (`SynchronizedConsumptionLabels`); `retry` (`PrivateHistoryLabels`); `accountHint` and `showSecret` (`ApiKeyFieldsLabels`); `loading`, `copyOrigin`, `copySessionId`, `showSecret` and `forgetNote` (`HostedMigrationLabels`); `transfer` (`MigrationReviewLabels`).

### Dates, numbers and the clock

- **Every moment is a `LocalTime`.** It is written in the reader's zone when the page has reached the browser, and the server leaves its room empty, so the two never differ. A `timeZone="UTC"` that was there only to make them agree can go. A day of a log or of a consumption is a date of the calendar: "Mar 10, 2026", the same in every zone.
- A moment of today is its hour alone ("8:58 AM"), and any other has its date. A limit comes back "Saturday at 9:00 AM" in the week ahead, and "Apr 1 at 12:00 AM" beyond it.
- Counts are whole and in the language of the page ("12,480", not "12.5k"), and a percentage has the sign where the language puts it.
- **`now` on every piece that has a moment**: new on `ProviderCard`, `BalanceCard`, `ObservationStatus`, `PrivateHistoryView` and `LinkedAccountUsage`. A test or a picture fixes it; `null` is a page without a clock.
- `useClock` of `@fabrials/ai-ui` is the one of `@fabrials/ui`, and it stays exported because ai-relay and Spanreed import it from here.

### `ProviderCard` and its parts

- **Each limit is one `Meter`**, which changes its tone at 75 and at 90 %, with the amounts in words under it ("460 of 500 requests", "$18.50 of $120.00") and when it comes back at the start of that line. It was a `Progress` in one colour, with a date to the second.
- **An amount without a known limit has no bar**: "48,200 tokens" and "Limit not reported". The bar was drawn, and full.
- A failure stands first, one line in plain ink with its glyph. Then the limits, the facts, and the reset credits.
- The plan is muted text under the name, and a provider without a plan has no line there. The mark is 20 px at the end of the title.
- **`children` go under the readings**: a `CardContent`, a `CardFooter` or a `CardCaption` of yours.
- `ResetInventory` says when the next credit expires, in a line of its own, and opens the dates of all of them. The clock with up to three countdowns is gone.
- `BalanceCard` writes what is left of a subscription as "$7.50 of $20.00".
- `ObservationStatus` says what went wrong before how old the reading is, marks an old reading with a `StatusDot`, and takes any object with `freshness`, `observedAtMs` and `error`. With none of the three it draws nothing.

### `ConsumptionView` and `SynchronizedConsumption`

- **The three figures are one `StatGroup`**, and the breakdown is a `Table` with its title and the choice of the group on one line. `headingLevel` is the level of that title; it was also the level of the three figures, which are no headings now.
- The first column is headed "Day", "Model" or "Account" (it was the key of the group), and "partial" stands before a cost, so the figures of the column share their edge.
- The state of each source is a row with a `StatusDot`, in a disclosure that is only there when there are sources.
- When another device does not have the group that was chosen, the breakdown goes back to the days.
- **`SynchronizedConsumption` reads again every minute without a word.** Only the first load and the refresh key are busy. What the clock reads changes nothing until there is an answer, a failure that stays is announced once, and the failure goes with the next answer. Before, each minute turned the key off, announced "Loading consumption…" and took the failure away to say it again.
- Keep `load` out of the render, or in a `useCallback`: a new function reads everything again.
- `SynchronizedConsumption headingLevel` is 1 by default, the title of a page. In a page that has its title already, as in a tab, give it 2: its title is a section's then, and its key is small.
- Each of the two has one root element always, `div.fb-stack`, which takes `className` and the rest. Without props they were fragments, so a grid or a gap of yours round them sees one child, where it saw several.

### `SynchronizedAccounts` and `LinkedAccountUsage`

- **An account is one plate**: its limits, the log of its client, and a last line with the client, the installation and the time of the reading. It was a line of text, a card and a second card.
- **Inside a card of yours there is no plate.** `LinkedAccountUsage` opens rows that take the line of your text, with a hairline between two accounts, and whose the account is.
- The section has no margin of its own (it had 24 px above and below): your gap is the space.

### `PrivateHistoryView`

- A list of rows without a frame. A row says the name and the time, the reading, and in small what kind it is and which installation it comes from.
- A first page that does not come has a "Try again". While a page is on its way the key keeps the focus; when the key goes with the last page, the focus goes to the first row that came.
- `description` can be left out: a `description=""` can go.

### `HostedMigration` and `MigrationReviewDetails`

- The address, the session and the secret are fields to read, each with its copy key; the secret is hidden until it is shown.
- **The phase of a session is said in words** in the review too, with `phases`.
- A failure is said beside what was asked for, and not at the end of the page.
- **The focus goes where there is something new to read**: to the title of a session that opens or changes its phase, back to the title of the list when a session goes, and to the key that made an invitation when it is hidden. A key that waits keeps it.
- What is approved is one revision of the review: another one empties the check box.
- The clock is asked once a second while a deadline is on screen, and never with a `now`.
- The question before a receipt is forgotten is an `InlineConfirm`: `forgetQuestion` is its title and `forgetNote` what follows from it.
- `MigrationReviewDetails` says "openai/work to openai/ada-work", through `transfer`. The type of its `review`, `MigrationReview`, is exported.

### `ApiKeyFields`

- **`error`** is what is wrong with the key: it goes under the field, marks it, and is announced as it appears. A notice of your own for the same thing can go.
- **`pending` no longer turns the fields off.** They keep what is written and the focus; the list of providers is the only one that is off.
- The key is a `PasswordInput` in Plex Mono: it can be shown, and it hides again when the form is sent.
- A `secret` without `onSecretChange` is shown and cannot be written. Without either, the field keeps what is written and your form reads it as `api_key`, as before.
- **The name of the account is checked now.** Its pattern was not a regular expression for a browser of today (a hyphen has to be escaped under the `v` flag), so the browser accepted any name. A line under the field says what a name can be made of.

### `ProviderIcon`

- Without a `size` the mark is as large as your own CSS says, and 24 px when it says nothing. The 24 px were written on the element, so a rule of yours for `.fb-provider-icon` never won.
- It is one element with the mark in it, and it takes `style` and every other prop of a `span`.
- A mark of one ink takes the ink of the text and the others keep their owner's colours: no rule of ours paints one.

### `StatePanel`

- `size="sm"` starts its words 20 px in (it was 16), on the line of a card, a table and a `Stat`. It is still 16 px over and under them.

### Classes

- `.fb-form`, `.fb-muted`, `.fb-error` and `.fb-provider-icon` are still for your own markup. `.fb-muted` and `.fb-error` are 13 px on a line of 20 and have no margin (they were 12 and 14 px, with the margin of the browser). `.fb-form` still puts 16 px between its children, in one column of 40rem at most. It no longer lays out the `<label>`s in it: a box with its words is a `NativeCheckbox`, and a field with its name is a `Field`.
- Gone, because nothing here draws them and no product names them: `.fb-card-layout`, `.fb-content-layout`, `.fb-heading`, `.fb-grid`, `.fb-metric`, `.fb-label`, `.fb-log`, `.fb-log-button`, `.fb-log-item`, `.fb-consumption-device`, `.fb-consumption-filters`, `.fb-linked-account-usage`, `.fb-observation-status`, `.fb-reset-preview`, `.fb-reset-warning`, `.fb-reset-details`, `.fb-synchronized-account`, `.fb-synchronized-accounts`, `.fb-synchronized-grid`, `.fb-synchronized-linked`, `.fb-table-layout` and `.fb-table-wrap`. Searched in web, ai-relay, palanaeum, radiant, glyphward, spanreed, admin, subsidized, onlyclerics, x-tracker and x-wrapped.

### Gone

- The fifteen objects of English words are no longer exported: `routingExplanationLabels`, `routingPolicyFormLabels`, `resetInventoryLabels`, `observationStatusLabels`, `balanceCardLabels`, `providerCardLabels`, `synchronizedAccountsLabels`, `linkedAccountUsageLabels`, `consumptionViewLabels`, `synchronizedConsumptionLabels`, `privateHistoryLabels`, `apiKeyFormLabels`, `apiKeyFieldsLabels`, `hostedMigrationLabels` and `migrationReviewLabels`. They were there to be spread and translated, which nobody has to do now. Every type stays.
- `ProviderCardLabels` loses `connectedProvider` and `percent`. "Connected provider" stood where the plan stands and read as the name of one, and the percentage is written by the language ("42%", "42 %").
- `ResetInventoryLabels` loses `expiries`, `stale` and `expiryUnavailable`, and its `expiry` group loses `pending`. The next expiry has a line with a name (`next`), an old reading is said once by its status line, and `expiry.unavailable` is the one word for a credit without a date.
- `SynchronizedAccountsLabels` loses `stale` and `estimate`. An old reading is said in the words of `ObservationStatus` (the group `status`), and the total and the cost of a log are two lines named by `tokens` and `estimatedCost`.
- `PrivateHistoryLabels` loses `quotaPercent` and `zero`. A percentage is a value of `quotaLine`, and a count that is not a number is `quotaNotReported`.

### Deprecated

- `ApiKeyForm`, `RoutingPolicyForm` and `RoutingExplanation` still work, and leave in 0.15. No product uses them: ai-relay and Spanreed write these forms themselves. For a key, put `ApiKeyFields` in your own `<form>`, with `pending` while it is sent and `error` for what came back. For a routing rule, a `NativeCheckbox` and an `Input` in a `Field`; for what the rule means, a sentence of your own.

### What each product can do on upgrading

- **ai-relay.** `accounts/page.tsx:209`: pass what came back as `error` of `ApiKeyFields` and drop the alert over it. `history/page.tsx:19`: `description=""` can go. Five forms have the pattern `[A-Za-z0-9_-]+`, which a browser of today cannot read, so they accept any name (`subscription-import.tsx:84`, `claude-authorization.tsx:212`, `google-authorization.tsx:212`, `grok-link-dialog.tsx:146`, and `accounts/page.tsx:366` with a `*`): write `[A-Za-z0-9_\-]+`.
- **Spanreed.** `remote-workspace.tsx:128`: `headingLevel={2}` on `SynchronizedConsumption`, which stands in a tab. `accounts.tsx:79` and `remote-workspace.tsx:255`: the same `error`. The rules of `desktop.css:90` and `:122` for `.fb-provider-icon` begin to work, at 20 and 18 px. `overview.tsx:77-105` draws by hand what `ProviderCard` draws now.

## Design

- Components, `@fabrials/ai-ui`: "provider, quota, history and migration presentation" can say what they answer: "ProviderCard (how much is left of each limit and when it comes back), ConsumptionView (three figures and one breakdown), PrivateHistoryView, HostedMigration".
- Figures and technical drawings, after "A scale needs a meaningful maximum": "What is not known is said, not drawn: an amount without a limit has no bar, and a count that is missing is not a zero."
- Loading states, after "Keep the control that starts a refresh outside `Loading`": "A reading that nobody asked for changes nothing until it has an answer. Only what a person waits for is busy, and a failure that stays is announced once."
- "Other people's marks are theirs": still true, and a test holds it for `ProviderIcon`.

## Catalogue

- Rewritten, with a row and a sentence for each prop, under the name of its component where a page has several: Provider icon, Provider card, Routing policy and explanation, Synchronized accounts, Consumption view, Private history, API key form and Hosted migration. No route is new and none goes.
- Their demos (`ui-demos-012c.tsx`) and examples (`examples/accounts-012.tsx`) have one clock, one zone and one language, so the server, the browser and a picture write the same.
- The entry of `StatePanel` is not of this family and still says that "sm is 16 px of padding": it is 16 over and under, and 20 at the sides.

## Skill

`references/components.md`:

- `:34`, the row of a quota: "`Meter` (`variant="ruler"` under a figure), or `ProviderCard` for the limits of an account".
- `:268`, the row of `StatePanel`: "`size="sm"` (16 px over and under and 20 at the sides, for embedded regions)".
- `:406`: "`ProviderIcon` (`size`, or as large as your CSS says), `providerBrand` | Marks of AI providers and coding agents, in the ink of the text or in their owner's colours; hidden from a screen reader, so write the name beside it".
- `:407`: "`ProviderCard` (`provider`, `children`), `ResetInventory`, `BalanceCard`, `ObservationStatus` | How much is left of each limit and when it comes back; the reset credits, the balance and the age of a reading on their own, without a plate, for a card of yours". `RoutingExplanation` and `RoutingPolicyForm` leave the row: they are deprecated.
- `:408`: "`SynchronizedAccounts`, `LinkedAccountUsage` (the same as rows, inside the card of an account), `ConsumptionView`, `SynchronizedConsumption` (`load`, read again every minute), `PrivateHistoryView` (`fetchPage`) | What other machines report, what was used, and the readings one by one".
- `:409`: "`ApiKeyFields` (in a form of yours: `pending`, `error`), `HostedMigration`, `MigrationReviewDetails` | A key for an account, and moving accounts between a relay and an installation". `ApiKeyForm` leaves the row.
- `:411`, the paragraph under them: "The pieces of accounts and usage (the last three rows) take `labels`, `className` and rest props, `locale` wherever a number or a date is written, and `now` wherever there is a moment, for a test or a picture. The ones with a title take `headingLevel`. A product in another language says their words once, in the scope `accounts` of `LabelsProvider`, with a key for each piece; what is left out stays in English. Times are the reader's and are written in the browser: pass `timeZone` only when the zone is part of what is said."

## Third party

Nothing new. The eighteen marks are the ones that were there: fourteen of LobeHub Icons 1.95.0 (MIT), OpenCode's from its favicon (MIT), and three drawn here for Factory, Synthetic and JetBrains, which are not their logos.

## Requests

### Answered in `docs/requests.md`

- `:72` (the raw key over the first column), `:74` (the raw phase), `:89` (a `secret` without a handler), `:90` (the interval with a `now`), `:91` (the empty cell and the tall band) and `:92` (the arrow): done.
- `:88` (the zone of the dates): answered by `LocalTime`, which writes in the reader's zone in the browser and leaves its room empty on the server. A zone set once for a whole product is still a request for `LabelsProvider`.
- `:73` (the lines that start with "Reset"): still open, and it is the next one.

### For `fabrials-libs` and Spanreed: a kind for the reset credits

`ProviderCard` leaves out the text lines about reset credits when the provider also sends its inventory, and it knows them by their English words: a label that starts with "Reset", or "Limit reset credits". They come from `append_lines` in Spanreed's `crates/spanreed-adapters/src/resets.rs`, as `MetricKind::Plan`, with the texts "Limit reset credits" and "Reset 1 expires". The same rule is copied in Spanreed (`overview.tsx`, `remote-workspace.tsx`) and in ai-relay (`lib/reset-redemption.ts`, `lib/synced-account-card.ts`).

- `MetricKind` (`crates/fabrials-types/src/metric.rs` of `fabrials-libs`) gains `Reset`, `"reset"` in JSON, and `append_lines` uses it.
- `fabrials-model` writes `contracts.ts` again, and the rule here becomes `line.kind === "reset"`. It stays beside the old one until no producer sends `Plan` for these lines.

### For Spanreed: the key of a period total

`period_totals` is keyed `"{client} · {session}"` or `"{client} · Account period"` (`crates/spanreed-adapters/src/usage/mod.rs`). It is a sentence in English with a middle dot, and the table shows it as it comes. Two fields, the client and the session or `null`, would let `ConsumptionView` write it.

### For ai-relay and Spanreed to delete their own cards

Compared side by side with ai-relay's `AccountUsageSummary` and its shapes of data. `ProviderCard` says more (amounts in words, no full bar where the limit is unknown, the day of a reset, the two thresholds). What is still missing for each:

- **The readings without a plate.** ai-relay's summary and Spanreed's `HostedQuota` stand inside a card with actions of its own. The content of `ProviderCard` is already one piece in `providers.tsx` (`ProviderReadings`), without words of its own; with a public name it is what both need.
- An account with only a percentage and a note (`used_pct`, `quota_detail`), without lines: ai-relay can write one `progress` line of kind `percent` and a text line.
- "Resets by type" (`reset_kinds`) and the note of an account that only has free models: they are ai-relay's, and go in as `children`.
- `SynchronizedAccounts` groups by nothing. ai-relay's own (`synced-accounts.tsx`) groups by the name of the machine, which our contract does not have, and has a "Re-authorize" key for each account. That is a `hostname` in `SynchronizedAccount`, and a place for an action.

### Others

- The mark of Nous Research alone is 20 of the 34 kB of the marks, which every piece that draws one carries. A simpler path of the same mark is worth asking LobeHub for.
- **ai-relay** draws a limit that is not known as a full red bar, at 100 % (`components/account-usage.tsx`).

## Tokens

None needed and none freed.

## After the merge

- **Pictures.** `accounts.spec.ts-snapshots/*` and `foundation.spec.ts-snapshots/enterprise-*` change. So does every picture with a small `StatePanel`: it starts 20 px in (it was 16), on the line of a card, a table and a `Stat`.
- **The bench is four pages now**, `tests-accounts-and-usage--accounts`, `--consumption`, `--keys` and `--languages`; it was `--pieces`. `accounts-*.png` is of the first, and `accounts-consumption-*`, `accounts-keys-*` and `accounts-languages-*` are new. On a phone the one page was 26610 px tall, and the Chromium of the suite left its picture empty from 16384 px down, without a word.
- **`StatePanel`** (`notice.css`). At its default size its words still start 24 px in, 4 px from the line of what stands round it. Its error has a circle, and every other failure the octagon.
- **The failure of a question** (`.fui-confirm-error`) is red ink. The notices here, the alerts and the toasts are plain ink with a red glyph.
- **`SectionHeader` on touch.** An action of 44 px stands 2 px over what follows. Here it is put right with one rule (`.fb-consumption .fui-section-header, .fb-sessions > .fui-section-header`), which can go when the header does it.
- **A `NativeCheckbox` that starts a form in a plate** stands 12 px lower than the first line of a plate beside it, because of the room it has for a finger. `.fb-form` takes the 12 px back; any other form does not.
- **`StatGroup` with three figures in two columns** leaves a cell empty. `ConsumptionView` gives the row to the last one and keeps its figure as large as the two over it, with two rules that know how `Stat` measures a figure. `StatGroup` could do it for everybody.
- **site.** The name column of an API table is a fifth of its width (`.docs-props` in `docs.css`) and breaks anywhere, so `ProviderCard.provider` reads "ProviderCard.provi" and "der". Six in ten of the names with a prefix are longer than the 18 characters that fit. A `<wbr>` after the dot and a column that fits "SynchronizedAccounts." are enough. The note of a page prints the backticks of its text, which six entries have (not these). The miniatures of the family (`provider-card`, `routing-policy`, `synchronized-accounts`, `consumption-view`, `private-history`, `api-key-form` and `hosted-migration` in `components/specimens/foundations-ai-registry.tsx`) are drawn by hand in the look of 0.13: a badge for the plan, mono text, an arrow, and bars that these pieces do not have.
- **`apps/site/lib/demo-code.generated.ts`** is written again with `bun run registry:build`: the demos of these pages have changed.
