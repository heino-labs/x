# State ownership and session boundaries

This applies to filters, forms, cache, cross-component state, login/logout and namespace switching.

| State | Default owner | Boundary |
|---|---|---|
| Remote data, cache, invalidation | TanStack Query | Do not copy it into Zustand and sync it with an Effect |
| Shareable filter/page that should restore after refresh | Route URL | Parsing, defaults and query parameters agree; check forward/back |
| Form in edit, popover open state | Component or owning feature state | A draft has its own lifecycle; do not let a background refresh overwrite it |
| Local/UI state shared by many components | Existing Zustand or the shared state of the owning feature | State the owner and the reset time; do not create a global store for a temporary single-component value |
| A value derived from the data above | Computed result | Avoid keeping a second copy of state that can drift |

For an existing page that does not use the URL for state, do not change product behavior during a pure documentation migration. For new shareable state, define the route contract first. When server data is copied into a user-editable draft, define how you handle initialization, save, discard and remote-change conflict.

## Identity, permission and resource switch contract

- Partition user-private cache by identity, or clear it on session change. The chosen option must cover in-flight requests and re-subscription after a switch. Never let user B see user A's private results. Client role checks are for display only and cannot replace server authorization.
- When namespace, resource or language affects the response, include it in the cache identity or provide an equivalent invalidation mechanism. A resource switch must clear the old selection, draft and optimistic state. Product contract decides whether to keep a draft. Do not discard user input without notice.
- A disabled query controls only fetching. It does not prove that the cache is cleared. Keeping old data applies only to contexts that may reuse it. It must not cross an identity boundary.
- After a successful mutation, update or invalidate the related data. After a failure, do not show server state that did not succeed. For details, see [Hook contract](./hook-guidelines.md).

## Existing practice and proof scope

[Notification session utility](../../../web/src/features/notification/notification-session.ts) partitions notification keys by user and clears a set of session-related queries. The [test](../../../web/src/features/notification/notification-session.test.ts) verifies the partition and the retention of the public search cache. The [session bootstrap hook](../../../web/src/features/auth/use-session-bootstrap.ts) calls the cleanup before it writes the current user. These anchors do not prove that every endpoint covers identity switch. For a new private query, check whether it enters this mechanism.

The [language cache key](../../../web/src/shared/hooks/query-keys.ts) shows the language dimension. Do not promote one key factory to mean that every response depends on language. Verification should cover the relevant account switch, fast resource switch, browser forward/back, unsaved form and background refresh. For the method, see [Frontend testing](../testing/frontend-testing.md).
