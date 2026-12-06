# API and Behavior Contract Maintenance

This applies to public interface changes in the backend, frontend and CLI. A consumer can read this page directly and does not need to load the whole backend directory.
[API design](../../../docs/06-api-design.md), [domain model](../../../docs/02-domain-model.md), [lifecycle](../../../docs/14-skill-lifecycle.md) and the related OpenSpec are the formal sources for endpoints, coordinates, RBAC, version labels and compatibility semantics.
Do not copy endpoint, role or state tables into Trellis.

For an identity, session, device authorization or API token change, also read [authentication design](../../../docs/03-authentication-design.md) and the related implementation tests.
Token persistence keeps the existing secure hash mechanism. Do not degrade it to plaintext storage. Do not treat the display prefix as the credential itself.
For a publish, upload, unpack or package validation change, also read [package protocol](../../../docs/07-skill-protocol.md) and check the real validation policy.
Do not copy the easily outdated extension and size limit tables here. The reject paths and boundary values must have tests.

## Engineering conventions

- Put DTOs in the app dto package. The Controller owns parameter binding, the authentication context and response wrapping. The domain service or application service owns the business rules.
- User identity is String. An owner or user field from the client is not an authenticated actor. Authorization must use the trusted identity context.
- A normal JSON interface uses ApiResponse/ApiResponseFactory. The existing localization mechanism generates the text. A streamed file and a compatibility interface follow the existing protocol. Do not force a wrapper on them.
- Check the paging fields, page-number base, sort, null value, default value and optional fields item by item against the endpoint and the consumer. Do not derive the public protocol from framework defaults.
- Validate the parameter format, the permission and the domain precondition state separately. For HTTP error handling, see [Error handling](./error-handling.md).
- For one change, describe the state after success, the state after failure, the retry conditions and the side effects. A cancelled HTTP wait does not automatically mean the server transaction is cancelled.

## Identity and compatibility boundaries

Check Session/CSRF behavior against [SecurityConfig](../../../server/skillhub-auth/src/main/java/com/iflytek/skillhub/auth/config/SecurityConfig.java) and the related authentication chain.
The XSRF-TOKEN/X-XSRF-TOKEN used by a browser session and the exceptions of the token/compatibility interface are different. Do not merge them into one rule that "all write requests carry CSRF".
Use the Mock identity only with the existing development profile. It does not replace real authentication acceptance.
For a change of a namespace slug, the resolution of a two-axis coordinate to a ClawHub single slug, the conflict priority or well-known discovery, also check the compat and CLI consumers.
Do not guess the type or the permission from a namespace name prefix.

## Contract change acceptance

1. State the affected consumers, the field optionality, the error structure and the compatibility policy. A type that still compiles does not prove behavior compatibility.
2. Keep the Controller/OpenAPI annotations and the DTO consistent. Run `make generate-api` against the correct running backend. Check the generated diff and commit it with the contract. Do not hand-edit generated types.
3. Select HTTP or consumer tests to verify the real response and the failure paths. Cover at least the identity and permission boundaries that this change touches.
4. The [generated-drift script](../../../scripts/check-openapi-generated.sh) starts dependencies and runs Compose down on exit. Run it only in an isolated local environment that you can clean up. It is not a side-effect-free documentation check.

## Lifecycle alignment and remaining exceptions

On 2026-10-15, the withdrawal target of the [lifecycle document](../../../docs/14-skill-lifecycle.md) was aligned to `UPLOADED`. Scanning, PRIVATE confirmation, deletion and access constraints were added. Use the formal semantics, the implementation and the tests. Do not use the old engineering Skill state table.
The [Latest section](../../../docs/14-skill-lifecycle.md#31-latest) still records the exception that the original `latestVersionId` is an unpublished pointer during a PRIVATE upload. Whether to unify the persistence invariant needs a separate design. Do not weaken the constraint that public distribution uses only published versions.
For publish-review bypass, visibility, the latest pointer, warning confirmation and deletion constraints, check the current service and tests. Do not copy rules from a historical snapshot.
