# Notes for 0.14: accounts and usage

What changes for a product in the pieces that show accounts, limits, usage, history and migrations. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### Gone

- The fifteen objects of English words are no longer exported: `routingExplanationLabels`, `routingPolicyFormLabels`, `resetInventoryLabels`, `observationStatusLabels`, `balanceCardLabels`, `providerCardLabels`, `synchronizedAccountsLabels`, `linkedAccountUsageLabels`, `consumptionViewLabels`, `synchronizedConsumptionLabels`, `privateHistoryLabels`, `apiKeyFormLabels`, `apiKeyFieldsLabels`, `hostedMigrationLabels` and `migrationReviewLabels`. They were there to be spread and translated, which nobody has to do now: `labels` takes the words you change, and a whole product says them once (below). Every type stays, so `const es = { … } satisfies ProviderCardLabels` still checks that a translation is complete.
