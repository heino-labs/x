# Cross-layer change judgment

This applies to changes at the frontend, API, CLI, domain, persistence and scanning boundaries. Analyze only the affected path.

1. Trace input -> transform -> state change/storage -> response -> consumer, and point out the authoritative source of the contract.
2. Which consumers are affected: Web, CLI, compatible interfaces, background tasks? Do generated types need an update?
3. Distinguish format validation, identity authorization, domain invariants and database structural integrity. Entry validation cannot replace later authorization and state checks, and do not repeat the same rule at every layer.
4. On success, rejection, timeout, cancel, retry and concurrency, which state has already changed? Can an external side effect be rolled back?
5. Are old and new versions compatible in parallel? What is the release order for config, migration, application and consumers?
6. Which assertion finds the most likely error? Does a passing type prove that the state after a failure is correct?

Read as needed: [API](../backend/api-contracts.md), [Transactions and concurrency](../backend/transactions-and-concurrency.md), [Requests](../frontend/hook-guidelines.md), [Testing](../testing/index.md), [Deployment](../deployment/index.md). For business state and permissions, reference the formal docs/OpenSpec.

Write the lesson back into the owning topic. Include the trigger, the reason, the prevention, and a test anchor. Upstream Trellis platform templates, documentation sites and upgrade implementations are not HT PLUS project rules.
