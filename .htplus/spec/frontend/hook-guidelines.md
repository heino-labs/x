# Request hooks, caching and concurrency behavior

This applies to changes to requests, mutations, cache keys, invalidation, cancellation and retry. Use TanStack Query for server state. Do not build a second fetch and cache chain in `useEffect`. An Effect can handle a side effect that truly needs an external subscription, but it must clean up its resources. For imperative operations such as upload and download, reuse the existing API boundary. Do not rewrite their business meaning for consistency of form.

## Engineering conventions

- Reuse the typed request boundary in `web/src/api/client.ts`. Do not bypass the existing CSRF, base path, language header and error handling. For the boundary between generated types and existing wrappers, see [Type safety](./type-safety.md).
- Keep business hooks in their owning feature. Put only stable cross-feature capabilities in shared. Make the return value clearly separate loading, failure, data and operation state.
- Include in the cache key every filter, sort, page, resource and necessary identity/language dimension that affects the response. Reuse existing key factories so that reads, writes and invalidation target the same identity. Do not clear the whole application cache without a condition.
- After a successful mutation, update the detail, list, count or permission cache according to the impact. Check that the current filter/page still holds. For error handling, follow the current local and global boundaries and avoid duplicate toasts.

## Concrete example: list sorting and linked refresh

[usePromotionList](../../../web/src/features/promotion/use-promotion-list.ts) first normalizes the default page, status and sort into `normalizedParams`. The same object is used for `['promotions', normalizedParams]` and for the API call. Therefore the results for `sortDirection: 'ASC'` and `'DESC'` do not share one cache identity.

```ts
// Good: the request condition and the cache identity use the same normalized parameters
queryKey: ['promotions', normalizedParams],
queryFn: () => promotionApi.list(normalizedParams),

// Bad: the request changed the sort, but the key does not distinguish it and can reuse the result of another sort
queryKey: ['promotions'],
queryFn: () => promotionApi.list(normalizedParams),
```

The approve/reject success callbacks in the same file also invalidate `['promotions']` and `['governance']`, because the governance panel also consumes that result. When you add a new consumer, find its query key first. Refreshing only the list that holds the button can leave another page with stale state. This does not require every mutation to refresh these two prefixes. It requires you to write the actual mapping "affected consumer -> cache key".

When you change sorting, assert separately that the API parameters include ASC/DESC and that the two query keys differ. When you change a mutation, assert the actual affected cache invalidation. Do not assert only that the mutation request succeeded. The existing [list test](../../../web/src/features/promotion/use-promotion-list.test.ts) covers the parameters/keys among the first three, but not mutation refresh or real QueryClient races. Add the matching boundary for your change.

## Interface and behavior contract

1. After a fast A->B switch, the late result of A must not be shown as B or written to B's cache. Beyond the correct query key, check hand-written callbacks, extra local state and concurrent mutations on the same resource. Business meaning decides the latest acceptable result.
2. A request that supports cancellation should pass the query signal to the request boundary and clear listeners/timers. Distinguish active cancellation, timeout and business failure. Hiding a component or stopping the wait is not the same as undoing a server write. When you need to undo a business action, use a formal interface contract.
3. Keeping old results must be an explicit transitional experience. Do not mislabel them as the final result for the new condition. Do not carry old data across an identity or sensitive-resource boundary.
4. Use optimistic updates only when failure is recoverable and conflicts are manageable. Record the affected snapshot, restore on failure, and reconcile with later successful results. Do not let a failed old request roll back a successful new request. A complex write can wait for success and then refresh. Optimistic update is not the default.
5. Do not retry write operations without thought. Confirm the business meaning of a repeated execution first. For read retries, also distinguish authorization failure, cancellation and temporary failure. Do not wrap every error into a retryable exception.

## Current anchors and unverified differences

- In the [query implementation](../../../web/src/shared/hooks/use-skill-queries.ts), the search key carries parameters and uses `keepPreviousData`. A source comment records the purpose of reducing unmount jitter during search. This is not a basis to keep old results on every page.
- The [cache key test](../../../web/src/shared/hooks/query-keys.test.ts) and the [query test](../../../web/src/shared/hooks/use-skill-queries.test.ts) are useful anchors. Do not claim from them that races are fully covered.
- The query functions above do not generally pass the Query signal today. The [request client](../../../web/src/api/client.ts) supports signal/timeout, but still converts `AbortError` into a timeout error. New cancellation capability must check this mapping and its callers at the same time. This document does not claim that the cancellation loop is implemented.
- The [Provider](../../../web/src/app/providers.tsx) centralizes the default retry and global error handling. An endpoint exception must state its reason. Do not copy a second set of default policy.

## Verification

For your change, cover out-of-order responses, an old request that completes after a switch, mutation failure recovery, identity isolation and affected cache refresh. If cancellation is involved, assert the behavior of active cancellation and timeout. Trigger these with controllable Promise/network fixtures. Do not replace behavior proof with the existence of a re-export or a query config string. For the test method, see [Frontend testing](../testing/frontend-testing.md).
