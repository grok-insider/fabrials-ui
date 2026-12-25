# Notes for 0.14: accounts and usage

What changes for a product in the pieces that show accounts, limits, usage, history and migrations. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### Gone

- The fifteen objects of English words are no longer exported: `routingExplanationLabels`, `routingPolicyFormLabels`, `resetInventoryLabels`, `observationStatusLabels`, `balanceCardLabels`, `providerCardLabels`, `synchronizedAccountsLabels`, `linkedAccountUsageLabels`, `consumptionViewLabels`, `synchronizedConsumptionLabels`, `privateHistoryLabels`, `apiKeyFormLabels`, `apiKeyFieldsLabels`, `hostedMigrationLabels` and `migrationReviewLabels`. They were there to be spread and translated, which nobody has to do now: `labels` takes the words you change, and a whole product says them once (below). Every type stays, so `const es = { … } satisfies ProviderCardLabels` still checks that a translation is complete.
- `ProviderCardLabels` loses `connectedProvider` and `percent`. A provider without a plan has no line under its name, where "Connected provider" read as the name of a plan; and the percentage is written by the language ("42%", "42 %").
- `ResetInventoryLabels` loses `expiries`, `stale` and `expiryUnavailable`, and its `expiry` group loses `pending`. The next expiry has a line with a name (`next`), an old reading is said once by its status line, and `expiry.unavailable` is the one word for a credit without a date.
- `SynchronizedAccountsLabels` loses `stale` and `estimate`. An old reading is said in the words of `ObservationStatus` (the group `status`), and the total and the cost of a log are two lines named by `tokens` and `estimatedCost`.
- `PrivateHistoryLabels` loses `quotaPercent` and `zero`. A percentage is a value of `quotaLine`, written by the language, and a count that is not a number is `quotaNotReported`.

### Deprecated

- `ApiKeyForm`, `RoutingPolicyForm` and `RoutingExplanation` still work, and go in a later version. No product uses them: ai-relay and Spanreed write these forms themselves. For a key, put `ApiKeyFields` in your own `<form>`, with `pending` while it is sent and `error` for what came back. For a routing rule, a `NativeCheckbox` and an `Input` in a `Field`; for what the rule means, a sentence of your own.
