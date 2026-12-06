# Frontend test design

Applies to components, hooks, page state, and request behavior. Use the existing Vitest, Testing Library, and Playwright. For tool configuration, rely on [package.json](../../../web/package.json) and [Vite configuration](../../../web/vite.config.ts).

## Select the boundary

- For pure conversion, validation, and formatting, cover the input boundaries with unit tests. Do not write a mirror-implementation test for a simple constant or text.
- For component tests, assert from user actions and visible results, including error messages, disabled/repeated clicks, keyboard, and focus. Configure jsdom for cases that need the DOM, as the adjacent tests do. Do not assume that all tests have a browser environment.
- For hooks, you can verify parameter mapping, query keys, and invalidation scope in isolation. If the problem is request races, caching, or re-render, keep the related mechanism and test the behavior. Fully mocking React Query cannot prove that cache isolation is correct.
- Browser layout, real navigation, and authentication integration go to [E2E](./e2e.md). A screenshot proves only the captured state, not that the flow is complete.

## Async, fixtures, and isolation

1. Establish the minimal state that each case needs. Clean the DOM, global stubs, storage, timers, listeners, and the QueryClient cache. Do not make a test pass only because another test ran first. Use distinguishable data for different users/namespaces.
2. Use controlled promises to complete requests A and B out of order, and assert that B is finally shown. When cancellation is involved, verify that a cancelled request does not overwrite the state. Do not only assert that abort was called. Add unmount, filter change, and logout as the change scope requires.
3. For optimistic updates, verify the success confirmation and the failure recovery. In particular, do not roll back another successful change made in the meantime. Do not add an optimistic update to a flow that does not have one.
4. When you need a test clock, fake only the needed timers and restore them. Wait for an observable condition. Do not mask a race with a fixed sleep.
5. Keep real types and required fields in fixtures. Reuse existing helpers. A test mock should not become the source of production types.

Run the related cases first, then run type check, lint, unit test, and build by the [entry matrix](./index.md). For visible changes, also check long content, small screens, keyboard, and reduced-motion. For the specific requirements, see [Frontend acceptance](../frontend/quality-guidelines.md).

## Sources and experience boundary

[use-promotion-list.test.ts](../../../web/src/features/promotion/use-promotion-list.test.ts) can show parameter and cache-key assertions. It does not currently assert cache invalidation for mutations, and its mock approach does not prove the real race behavior of React Query. This is an example of selecting a test boundary. It does not require all hooks to use the same template.

## Three directly runnable verification slices

Run these commands from the repository root. Dependencies must be installed by the lock file. Select only the slices related to this change. Do not run all of them just because they are listed here.

| Change | Command | What a pass proves specifically |
|---|---|---|
| Promotion list pagination/sort/key | `pnpm -C web test src/features/promotion/use-promotion-list.test.ts` | PENDING default parameters, history sort parameters, and ASC/DESC key distinction |
| Session cache cleanup | `pnpm -C web test src/features/notification/notification-session.test.ts` | User-key partitioning, removal of the specified private cache, and retention of the public search cache |
| Client path/runtime configuration | `pnpm -C web test src/api/client.test.ts` | The base URL path prefix, endpoints, and runtime configuration behavior that the current tests cover; it does not prove cancellation or the authorization loop |

### Session switch: why asserting only "cleanup function called" is not enough

The actual path is `useSessionBootstrap.onSuccess` → `clearSessionScopedQueries` → `QueryClient.removeQueries`, and only then `['auth', 'me']` is written. If a new private query is added but is not included in the cleanup/partition mechanism, the cleanup function is still called, and the previous user's data can remain.

The [existing cache test](../../../web/src/features/notification/notification-session.test.ts) uses a real QueryClient: it first puts A's notification, label, and personal skill caches in, then cleans up, and asserts that they do not exist while the public search cache still exists. When you change this mechanism, keep this positive-and-negative assertion pattern ("data exists before cleanup → private data disappears and public data remains after cleanup"). Add an item for a new cache prefix. Do not only check the mock call count.

The current test uses completed cache data. It does not include in-flight requests or the real login flow. If the change switches from A to B while A's request is not complete, use a controlled Promise and a real QueryClient to verify that the late A data does not become B's result. Do not write that the three existing tests passing mean "account switching, cancellation, and races are all verified".
