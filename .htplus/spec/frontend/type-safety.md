# Type safety and API boundaries

This applies to changes in API consumption, models, generated schemas and type assertions.

- Keep TypeScript strict. Do not add `any` to escape a contract. For unknown external input, use `unknown` and narrow it at the boundary. TypeScript generics or assertions are not runtime validation.
- Take API shapes first from `web/src/api/generated/schema.d.ts`, referenced through the existing API modules. You can define display models, form drafts and necessary adaptation separately, but do not keep a second copy of the server protocol that can drift.
- Use a string for user identity. Do not convert it to number just because the sample is numeric text. Resource ID types follow their own protocols. Do not treat them as the same.
- Do not hide optional server fields with `as`, a non-null assertion or a hand-written Required. When an adapter layer strengthens a constraint, state the actual guarantee and cover the applicable behavior for missing/null/unknown enum. Do not present an assumption as a schema fact.
- After the backend OpenAPI contract changes, generate types with `make generate-api`. Deliver the generated file with the contract change. Do not edit generated results by hand. The command implementation is defined by the [Makefile](../../../Makefile). Before you check, confirm that the services you use come from this code.

## How to apply a change to an interface field

For example, to adjust a current-user field, first look at `User` in the [API type entry](../../../web/src/api/types.ts), then trace it to `AuthMeResponse` in the generated schema. Today `User` uses `Omit` and re-declares some fields. This is an existing adaptation boundary. It is not evidence that the server guarantees all fields are required. A new required assumption should check the response and the handling of missing values.

```ts
// Consume the existing type; do not copy a User protocol inside the component
import type { User } from '@/api/types'
type UserLabelProps = Pick<User, 'userId' | 'displayName'>

// Bad: user identity may contain non-numeric characters, and the conversion breaks identity
// const userId = Number(user.userId)
// Bad: an assertion changes only the compiler's view; it cannot verify the response
// const user = response as User
```

For new test data, see `{ ... } satisfies PromotionTask` in the [promotion list fixture](../../../web/src/features/promotion/use-promotion-list.test.ts). When a field is missing, fix the fixture or check the contract. Do not bypass the check with `as PromotionTask`. `Partial<T>` can express real partial edit state, but do not use it to hide the fields that the final submit protocol needs.

After a field change, check in this order: check the backend response/schema -> update the existing type or adaptation -> check consumers and fixtures -> run `pnpm -C web typecheck` and the related tests. A type-only change does not need a new runtime validation library. If the requirement involves untrusted input, add explicit validation and failure behavior at the matching boundary.

## Existing boundaries

The [client](../../../web/src/api/client.ts) contains both openapi-fetch and hand-written convenience wrappers. [API types](../../../web/src/api/types.ts) contain both generated type mappings and hand-written interfaces. New consumers should reuse these entries and prefer generated types. Do not claim that all requests already have generated type coverage. Do not rewrite all wrappers without scope during spec cleanup.

The [compile config](../../../web/tsconfig.json) enables strict. The [client test](../../../web/src/api/client.test.ts) provides request boundary cases. During review, check that response fields, request parameters, optionality and identity types agree with consumers, and add boundary tests where needed.

The entry for the generation consistency check is `scripts/check-openapi-generated.sh`. This script starts local dependencies and runs Compose down during cleanup. It is not a pure static check. Run it in an isolated environment as described in the [testing entry](../testing/index.md). A passing type check is not the same as a passing check of the real interface, authorization or runtime response.
