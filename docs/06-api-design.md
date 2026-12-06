# skillhub API Design

## 0. Identifier Type Constraints

- All user identifiers that appear in APIs are always `string`.
- This constraint covers path parameters, query parameters, request body fields, response DTO fields, and the business data content in the unified response structure.
- Any integer user identifier notation in old drafts is no longer valid. The official frontend and backend contract allows only string user identifiers.

## 1. Response Structure Specification

Except for binary stream endpoints such as file download and file content read, all JSON APIs must use the following success response structure:

```json
{
  "code": 0,
  "msg": "Success",
  "data": {},
  "timestamp": "2026-03-12T06:00:00Z",
  "requestId": "req-123"
}
```

Constraints:

- `code`: fixed to `0` on success; on failure fixed to the HTTP status code, for example `400`, `401`, `403`, `500`.
- `msg`: user-readable message text returned to the caller. It must be generated through Spring Boot `MessageSource` + i18n. Do not hard-code it in a controller.
- The locale of `msg` must be obtained automatically from the request context through `LocaleContextHolder` in the response wrapper layer or the global exception handler layer. Do not pass `Locale` explicitly in a controller or service.
- `data` carries the actual business data. Lists, pagination objects, detail objects and operation result objects must all go under `data`.
- Pagination responses always use `{ items, total, page, size }`. Do not expose the internal Spring `Page` structure such as `content/pageable/sort/first/last` directly.
- `timestamp`: response creation timestamp, generated automatically by the backend.
- `requestId`: request trace ID, injected by the backend for log tracing.
- The controller layer must not return `Map`, a bare DTO, a bare `Page` or a bare `List` as a JSON success response.
- Normal JSON endpoints should return the unified response DTO directly. Only binary endpoints that need a custom status code or header, such as file download and file preview, keep `ResponseEntity`.
- Operations such as delete, revoke and move tag must also return the unified JSON structure. If there is no entity data, return `data.message` or `data=null`, but the outer structure must not change.
- Error responses and success responses use the same outer structure. Do not use a separate exception JSON structure.
- `msg` in the exception path must also be generated through the standard Spring Boot i18n mechanism. Parameter validation exceptions, domain exceptions and authentication/authorization exceptions must all go through the unified `@RestControllerAdvice` exit.
- Binary stream endpoints keep the original HTTP semantics and do not wrap `code/data`:
  - `/download`
  - `/file`
  - Other endpoints that return content types such as `application/octet-stream` or `application/zip`

Success response example:

```json
{
  "code": 0,
  "msg": "Published successfully",
  "data": {
    "skillId": 123,
    "version": "1.0.0"
  },
  "timestamp": "2026-03-12T06:00:00Z",
  "requestId": "req-123"
}
```

Error response example:

```json
{
  "code": 403,
  "msg": "Namespace administrator or owner permission required",
  "data": null,
  "timestamp": "2026-03-12T06:00:00Z",
  "requestId": "req-123"
}
```

## 7.1 Public API (anonymous access)

### API Token capability requirements

A Token shares the resource/governance permission checks with a session, but an account or space role cannot expand Token capability.
These requirements also apply to the equivalent `/api/web` routes and internal composite operations. The old `skill:publish` expands by the [compatibility rules](./03-authentication-design.md#51-token-capability-limits-and-compatibility), without rewriting stored scopes.

| Entry | Token capability |
|---|---|
| Upload, package-preview, CLI publish/validate, compatible publish, submit review, rerelease | `skill:submit` |
| `POST .../confirm-publish` | `skill:publish-private` |
| Visibility write, archive/restore, yank, withdraw review, tag write/delete, scan retry | `skill:manage` |
| Delete skill or content version | `skill:delete` |
| `PUT/DELETE .../subscription`, my spaces and roles | `skill:read` |
| `/api/v1/tokens` create/list, revoke and renew | `token:manage` |
| Suite/Bundle routes that originally required publish (including Suite tags and Bundle operation GET) | compatible publish expansion |
| Suite delete | `skill:delete`, does not change existing authorization |

Normal skill reads keep the old route authorization. Do not add a read requirement to all of them. Resource visibility still applies.
read + submit can upload a PRIVATE candidate, submit it for review and query status. Confirm/manage/delete return 403 and the state does not change.
An upload that changes the visibility of an existing skill also needs manage, and must be rejected before the version is written. A Token super-admin upload no longer publishes automatically.

Token errors keep the original envelope and add `errorCode` and `errorArgs`. A missing capability is `error.apiToken.scope.missing` (for example `['skill:publish-private']`). An unsupported route is `error.apiToken.endpoint.unsupported`. A scope escalation at issue time is `error.apiToken.scope.escalation` (403). An unknown scope is `error.apiToken.scope.unknown` (400). Clients should not parse the localized `msg`.

| Method | Path | Description |
|------|------|------|
| GET | `/api/v1/skills` | Search/list (anonymous returns only PUBLIC skills) |
| GET | `/api/v1/skills/{namespace}/{slug}` | Skill detail (PUBLIC is accessible anonymously) |
| GET | `/api/v1/skills/{namespace}/{slug}/versions` | Version list |
| GET | `/api/v1/skills/{namespace}/{slug}/versions/{version}` | Version detail |
| GET | `/api/v1/skills/{namespace}/{slug}/versions/{version}/files` | File list |
| GET | `/api/v1/skills/{namespace}/{slug}/versions/{version}/file?path=...` | Read a single file (query param avoids the problem of parsing / in the path) |
| GET | `/api/v1/skills/{namespace}/{slug}/download` | Select a version by the original latest pointer, then check download permission; public distribution must be published, see the [lifecycle read model](./14-skill-lifecycle.md#32-lifecycle-projection) for the management preview exception |
| GET | `/api/v1/skills/{namespace}/{slug}/versions/{version}/download` | Download the specified version package |
| GET | `/api/v1/skills/{namespace}/{slug}/resolve` | Resolve a skill version (supports query param: `version`, `tag`, `hash`) |
| GET | `/api/v1/skills/{namespace}/{slug}/tags/{tagName}/download` | Download by tag (resolve the version the tag points to, then download) |
| GET | `/api/v1/skills/{namespace}/{slug}/tags/{tagName}/files` | View the file list by tag |
| GET | `/api/v1/skills/{namespace}/{slug}/tags/{tagName}/file?path=...` | Read a single file by tag |
| GET | `/api/v1/skills/{skillId}/reviews` | Public review pagination list; returns only visible reviews, and an administrator can see hidden items |
| GET | `/api/v1/namespaces` | Public namespace list |
| GET | `/api/v1/namespaces/{slug}` | Namespace detail |

The version list supports `page` (starts at 0), `size` and the optional `downloadableOnly` (default `false`). `true` returns only published, download-ready and non-withdrawn versions. It filters and sorts first, then paginates, and `total` is the count after filtering. The public list sorts by publish time in descending order with empty times last, then by creation time and ID in descending order for a stable order. The manager default read keeps lifecycle groups and unpublished history. The filter does not probe object storage, and an actual download can still fail because of a missing file or a network error.

Public API visibility rules:
- `PUBLIC` skill: if a published version exists, a logged-in user can access it; anonymous access is still limited by the namespace type of the download/resolve endpoints
- `NAMESPACE_ONLY` skill: only members of that namespace can access it (login required)
- `PRIVATE` skill: the owner + ADMIN and above in that namespace can access it (login required)
- If `latest_version_id = null`, the skill is not public even if `visibility=PUBLIC`, and only the owner can access it
- If `hidden=true`, a normal visitor cannot access it; only the owner or `ADMIN` / `OWNER` in that namespace can access it

### Public page address of the skill detail

`data.webUrl` of `GET /api/v1/skills/{namespace}/{slug}` is a nullable URI string. It points to the HT PLUS web detail page of the skill. It is not an author-defined external site address, and it is not a CLI `resolve` response field.
It comes only from the deployment configuration `skillhub.public.base-url` (environment variable `SKILLHUB_PUBLIC_BASE_URL`). It does not guess the address from the request Host or forwarding headers, and it does not change the original access permission of the skill.

- A valid configuration must be an HTTP(S) address with a host. It must not contain user credentials, query parameters or a fragment.
- If the configuration is missing, blank or does not pass this validation, return `null`. The client should hide the jump entry and must not build a link.
- Keep the sub-path of the public address, remove the trailing slash, then append `/space/{namespace}/{slug}`. Encode the two path segments as UTF-8 URL. A space is `%20`, and a slash inside a segment is `%2F`.
- For example, for the public address `https://skills.example.com/portal/` and the skill `team/demo`, return `https://skills.example.com/portal/space/team/demo`.

Implementation and boundary tests: [SkillWebUrls](../server/skillhub-app/src/main/java/com/iflytek/skillhub/service/SkillWebUrls.java),
[SkillWebUrlsTest](../server/skillhub-app/src/test/java/com/iflytek/skillhub/service/SkillWebUrlsTest.java).

`data` of `GET /api/v1/skills/{namespace}/{slug}/versions/{version}` must also contain, in addition to the basic version information:

- `parsedMetadataJson`: the full JSON serialization of the `SKILL.md` frontmatter
- `manifestJson`: the version file list summary JSON

### Open-source skill repository catalog

The "Open-source skills" page can switch to browsing by repository. The repository list and detail use browser endpoints:

| Method | Path | Returns |
|---|---|---|
| GET | `/api/web/github-repositories` | Repository summary, visible member count and total repository count |
| GET | `/api/web/github-repositories/{repositoryId}` | Repository summary and the skill list of that repository |

Both endpoints use `page` starting at 0, with `size` default 12 and maximum 100. The optional parameter `q` matches the repository owner or name in the catalog, and matches the skill name, identifier or summary in the repository detail. `total` in the detail is the filtered member count. The member count in the repository summary is not affected by this search. The repository ID is returned as a string, and the repository stays accessible through this ID after a rename. Members include only published skills that have an explicit source binding under `@github`, are accessible to the current user and are downloadable. A repository detail with no visible members returns 404. The member list is for browsing. A full installation needs an additional fixed-version manifest.

## 7.2 Auth API (login and session related)

| Method | Path | Description |
|------|------|------|
| GET | `/oauth2/authorization/github` | Start GitHub OAuth login (built into Spring Security) |
| GET | `/login/oauth2/code/github` | GitHub OAuth callback (built into Spring Security) |
| GET | `/api/v1/auth/me` | Current user information (returns 401 when not logged in) |
| GET | `/api/v1/auth/providers` | List of available OAuth Providers (used by the frontend to render login buttons) |
| GET | `/api/v1/auth/methods` | Unified login method catalog (password/OAuth/direct/bootstrap metadata) |
| POST | `/api/v1/auth/direct/login` | Compatible login entry that explicitly uses a direct authentication provider (disabled by default) |
| POST | `/api/v1/auth/session/bootstrap` | Explicitly tries to exchange an external passive session for a skillhub Session (disabled by default) |

`/api/v1/auth/providers` response example:

```json
{
  "code": 0,
  "msg": "Fetched successfully",
  "data": [
    { "id": "github", "name": "GitHub", "authorizationUrl": "/oauth2/authorization/github" }
  ],
  "timestamp": "2026-03-12T06:00:00Z",
  "requestId": "req-123"
}
```

The frontend renders the login buttons dynamically from this endpoint. A new Provider needs no frontend code change.

`/api/v1/auth/methods` returns the unified login method catalog. Typical items include:

- `PASSWORD`: existing local account password login
- `OAUTH_REDIRECT`: OAuth redirect login
- `DIRECT_PASSWORD`: direct authentication compatible entry, disabled by default
- `SESSION_BOOTSTRAP`: passive session bootstrap entry, disabled by default

Example:

```json
{
  "code": 0,
  "msg": "Fetched successfully",
  "data": [
    {
      "id": "local-password",
      "methodType": "PASSWORD",
      "provider": "local",
      "displayName": "Local Account",
      "actionUrl": "/api/v1/auth/local/login"
    },
    {
      "id": "oauth-github",
      "methodType": "OAUTH_REDIRECT",
      "provider": "github",
      "displayName": "GitHub",
      "actionUrl": "/oauth2/authorization/github"
    }
  ],
  "timestamp": "2026-03-12T06:00:00Z",
  "requestId": "req-123"
}
```

`/api/v1/auth/session/bootstrap` request example:

```json
{
  "provider": "private-sso"
}
```

`/api/v1/auth/session/bootstrap` protocol constraints:

- Disabled by default in the open-source edition. Enable explicitly with `skillhub.auth.session-bootstrap.enabled=true`
- Returns `403` when disabled
- Returns `400` when the provider does not exist
- Returns `401` when the external session does not exist or validation fails
- On success, returns the same user structure as `/api/v1/auth/me` and creates a standard Session

`/api/v1/auth/direct/login` request example:

```json
{
  "provider": "private-sso",
  "username": "alice",
  "password": "secret"
}
```

`/api/v1/auth/direct/login` protocol constraints:

- Disabled by default in the open-source edition. Enable explicitly with `skillhub.auth.direct.enabled=true`
- Returns `403` when disabled
- Returns `400` when the provider does not exist
- On success, returns the same user structure as `/api/v1/auth/me` and creates a standard Session
- `/api/v1/auth/local/login` is kept as the existing local account entry

## 7.3 Authenticated API (login required)

| Method | Path | Description |
|------|------|------|
| PUT | `/api/v1/skills/{skillId}/star` | Star |
| GET | `/api/v1/skills/{skillId}/star` | Current user star status |
| DELETE | `/api/v1/skills/{skillId}/star` | Remove own star (idempotent) |
| PUT | `/api/v1/skills/{skillId}/rating` | Rate |
| GET | `/api/v1/skills/{skillId}/rating` | Current user rating status |
| GET | `/api/v1/skills/{skillId}/reviews/me` | Current user's rating and text review |
| PUT | `/api/v1/skills/{skillId}/reviews/me` | Create or update the current user review (`score` 1-5, `reviewText` max 2000) |
| DELETE | `/api/v1/skills/{skillId}/reviews/me` | Delete the text review and keep the star rating |
| GET | `/api/v1/me/stars` | My star list |
| GET | `/api/v1/me/skills` | Skills I published |

Star and rating also support `/api/web` routes. The `GET` / `PUT star` and `GET` / `PUT rating` above check the current user, space role and platform role by the object visibility policy of the skill detail before they read the status or write.
A skill that exists but is not accessible returns `403`. A skill that does not exist returns `404`. A rejection does not add a star, rating or statistics event.
Valid owners, space administrators and super administrators are still handled by the existing access policy. Private skill interaction is not uniformly forbidden.

`GET /me/stars` filters skills that the current user cannot access before the database count, sort and pagination.
After a skill becomes private, is hidden or the user loses a space role, an old star cannot keep returning the skill name, summary or other information.
The star relation is kept and is shown again after access is restored. A historical star or rating is not deleted automatically because the target is currently inaccessible.
`DELETE star` operates only on the current user's own star. It can still do idempotent cleanup after access is lost, and it does not return target skill information.
This change does not change the existing visibility rules for archived and unpublished skills, and does not add database business constraints.

### Uploaded versions and review submission

| Method | Path | Description |
|------|------|------|
| POST | `/api/v1/skills/{namespace}/{slug}/versions/{version}/withdraw-review` | Withdraw the review submission (PENDING_REVIEW → UPLOADED, and delete the associated PENDING review_task) |
| POST | `/api/v1/reviews` | Submit the specified `skillVersionId` into the review queue |
| POST | `/api/v1/skills/{namespace}/{slug}/submit-review` | Submit an `UPLOADED` or compatible `DRAFT` version; body is `version`, `targetVisibility` (`PUBLIC` / `NAMESPACE_ONLY`) |
| POST | `/api/v1/skills/{namespace}/{slug}/confirm-publish` | Confirm publication of an `UPLOADED` or compatible `DRAFT` version of a PRIVATE skill; body is `version` |

### Tag management

| Method | Path | Description |
|------|------|------|
| GET | `/api/v1/skills/{namespace}/{slug}/tags` | List tags |
| PUT | `/api/v1/skills/{namespace}/{slug}/tags/{tagName}` | Create/move a custom tag (`latest` is a system reserved tag and cannot be operated through this endpoint) |
| DELETE | `/api/v1/skills/{namespace}/{slug}/tags/{tagName}` | Delete a custom tag (`latest` cannot be deleted) |

### Skill visibility

A published skill can change its scope independently, without uploading a new ZIP and without creating a content version.
`GET/POST /api/v1/skills/{namespace}/{slug}/visibility` (Web also supports `/api/web`) provides the current scope and application submission.
A Token write needs `skill:manage` and still needs maintenance permission. Expanding the scope goes through unified review, and shrinking takes effect immediately.
See the [visibility user guide](./skill-visibility.md) for the request, response, scan and conflict details.

### Skill lifecycle management

| Method | Path | Description |
|------|------|------|
| POST | `/api/v1/skills/{namespace}/{slug}/archive` | Archive skill (namespace ADMIN or owner) |
| POST | `/api/v1/skills/{namespace}/{slug}/unarchive` | Restore from archive (namespace ADMIN or owner) |
| DELETE | `/api/v1/skills/{namespace}/{slug}/versions/{version}` | Delete a DRAFT/UPLOADED/REJECTED/SCAN_FAILED version; the last version cannot be deleted |
| POST | `/api/v1/skills/{namespace}/{slug}/versions/{version}/yank` | Withdraw a published version; Token needs `skill:manage` and still needs maintenance permission |
| POST | `/api/v1/skills/{namespace}/{slug}/versions/{version}/rerelease` | Rerelease a new version from a published version (namespace ADMIN or owner) |

The skill lifecycle read model in the current code no longer depends on assembled fields such as `latestVersionStatus` / `viewingVersionStatus`. It uses the following projection uniformly:

- `headlineVersion`: the default main display candidate of the projection; the frontend can choose the display content by selected version or management preview, and each page is not guaranteed to show this field directly
- `publishedVersion`: the current latest published version; installability still needs the visibility and security gates
- `ownerPreviewVersion`: an unpublished version visible to the owner / namespace manager that is newer than the current published version (excludes `YANKED`); when there is no published version, take the latest candidate
- `resolutionMode`: `PUBLISHED` / `OWNER_PREVIEW` / `NONE`

Where:

- Default public version display, installation and search use the latest published version as the candidate. An explicit version or a custom tag can select another `PUBLISHED` version, and it must still pass the authorization and readiness checks of the corresponding entry.
- The owner detail page allows `headlineVersion` to fall to `ownerPreviewVersion` only when there is no displayable published version.
- A promotion to global can select any `PUBLISHED` version of the source skill, including a historical version. It does not need to equal `publishedVersion.id`.
- `hidden` is an independent governance overlay and is not part of the lifecycle state machine.
- After the skill visibility check, the normal version detail and file preview allow the owner / namespace `ADMIN` / `OWNER` to view a non-published version. This does not grant install or download permission. An explicit download additionally allows a user with management permission for `UPLOADED` / `PENDING_REVIEW`, and does not allow other unpublished states. See the [lifecycle document](./14-skill-lifecycle.md) for the full boundary.

`data` in the publish success response contains at least the following fields:

- `skillId`
- `namespace`
- `slug`
- `version`
- `status`
- `fileCount`
- `totalSize`

Publish status constraints:

- Normal user uploads a PRIVATE skill: when scanning is enabled, it enters `SCANNING` first and enters `UPLOADED` after the scan completes; when scanning is disabled, it enters `UPLOADED` directly.
- A normal user upload of a PUBLIC / NAMESPACE_ONLY skill must have scanning enabled. It enters `SCANNING` first and enters `PENDING_REVIEW` after the scan completes. A scan execution failure and a risk found by the scan are different results. Entering review is not the same as passing the security acceptance.
- A `SUPER_ADMIN` session keeps the direct-publish behavior without manual review. It does not bypass the scan and installation gates.
  A Token upload of PRIVATE does not publish directly. It needs explicit confirmation and `skill:publish-private`.
- Withdraw review keeps the version record and changes `PENDING_REVIEW → UPLOADED`; `DRAFT` is a compatible state, not the current withdraw target.
- See the [lifecycle document](./14-skill-lifecycle.md) for private publish confirmation, review submission, scan retry and installation gates. Do not judge installability from the `status` of the publish response alone.

## 7.4 Token API (login required)

| Method | Path | Description |
|------|------|------|
| POST | `/api/v1/tokens` | Create an API Token |
| GET | `/api/v1/tokens` | List my Tokens |
| DELETE | `/api/v1/tokens/{id}` | Revoke a Token |
| PUT | `/api/v1/tokens/{id}/expiration` | Change the expiration time; still limited by the calling Token capability and the maximum expiration time |

The list returns only the non-revoked credentials of the current user (including expired credentials), and uses `page` starting at 0 and `size`, default 0 and 10.
The optional `query` does a case-insensitive literal contains search on the name, ignores leading and trailing whitespace, and does not treat `%` or `_` as wildcards.
The optional `status=ALL|ACTIVE|EXPIRED` defaults to `ALL`. `ACTIVE` includes credentials that never expire or have not expired yet.
`EXPIRED` means the expiration time is less than or equal to the server current time. The filter runs before pagination, `total` is the count after filtering, and an invalid status returns 400.

The create request can pass an explicit `scopes` array. A create with an existing name rotates the old Token, and a rejection does not revoke the old credential.
Capabilities are compared after compatible alias expansion. Create/rotate/renew cannot exceed the capability or expiration time of the calling Token.
If scopes are omitted, the default issued scopes are read + publish + delete + namespace:manage (implied namespace:read), and the response has `deprecatedDefault=false`. token:manage is not granted by default, and operations are still limited by the account and space role.
An explicit empty array grants no capability. The create/list response provides `capabilities` and `legacyCompat`.

`GET /api/cli/v1/auth/whoami` returns the current identity and `capabilities` (a sorted array, session is null), `legacyCompat` and `expiresAt`. It does not need token:manage, and it does not return other Tokens.
`GET /api/{v1,web}/me/namespaces` and `/page` need read, and can query the `currentUserRole` of an empty space.
Device code and browser CLI login always issue read + submit, and do not accept implicit delete authorization.

## 7.5 CLI API (Bearer Token authentication; the CLI main flow gets credentials through Device Flow)

| Method | Path | Description |
|------|------|------|
| GET | `/api/cli/v1/auth/whoami` | User information for the current Bearer Token |
| POST | `/api/cli/v1/skills/{namespace}/publish` | Upload a skill package (the result depends on visibility, scan and publish permission, see the publish status constraints) |
| POST | `/api/cli/v1/skills/{namespace}/publish/validate` | Validate the skill package only (multipart), create no version; returns `valid`, errors/warnings and the parsed slug/version |
| GET | `/api/cli/v1/skills/{namespace}/{slug}/resolve` | Resolve a version |
| GET | `/api/cli/v1/skills/{namespace}/{slug}/download` | Download the skill package |
| DELETE | `/api/cli/v1/skills/{namespace}/{slug}` | Delete a skill that the caller has permission to delete; returns the actual scope and action performed |

### ClawHub CLI protocol compatibility layer

Phase one must not only provide the skillhub native CLI API, but also expose a set of registry APIs compatible with the ClawHub CLI.

- Goal: let the existing ClawHub CLI connect directly to skillhub by configuring the registry base URL
- Scope: phase one focuses on the core interfaces that the ClawHub CLI depends on: query, version resolution, download, publish, whoami
- Requirement: the compatibility layer should first keep the existing ClawHub CLI request/response semantics. If the internal domain model differs, do the protocol conversion in an adapter layer instead of asking the client to adapt to a skillhub private protocol
- Requirement: the compatibility layer is included in OpenAPI or a separate compatibility protocol document, and is maintained as an official external contract
- Requirement: the compatibility layer coexists with the skillhub native `/api/v1/**`, and both share the same permission, audit, rate limiting and domain services
- Non-goal: frontend pages do not depend directly on the compatibility layer; the compatibility layer serves the existing ClawHub CLI and related automation scripts

The compatibility layer needs at least the following capability categories:

- Registry metadata: skill query, skill detail, version list, tag/default version resolution
- Artifact resolution: resolve the download address/download stream by skill coordinate or version
- Publish workflow: package upload and publish result return
- Integrity check: version existence check, digest/hash comparison, whoami/token context confirmation

If the existing ClawHub CLI protocol differs from the skillhub native API, the document takes "compatible with the ClawHub CLI protocol" as the source of truth, and the skillhub internal API can keep its current style.

## 7.6 Admin API (needs the corresponding platform role)

Admin API is split by least privilege and no longer uniformly requires SUPER_ADMIN:

### Platform governance endpoints

| Method | Path | Description |
|------|------|------|
| GET | `/api/v1/promotions` | Pending promotion request list (needs `SKILL_ADMIN` / `SUPER_ADMIN`; the route is not under `/admin/*`) |
| GET | `/api/v1/promotions/{id}` | Promotion request detail (readable by the submitter or `SKILL_ADMIN` / `SUPER_ADMIN`) |
| GET | `/api/v1/promotions/source/{sourceSkillId}/state` | Promotion state of the source team skill and the associated global version (the server checks source management permission) |
| POST | `/api/v1/promotions/{id}/approve` | Approve the promotion request (needs `SKILL_ADMIN` / `SUPER_ADMIN`) |
| POST | `/api/v1/promotions/{id}/reject` | Reject the promotion request (needs `SKILL_ADMIN` / `SUPER_ADMIN`) |
| GET | `/api/v1/promotion-revocations/pending` | Pending revocation request (needs platform skill administrator) |
| GET | `/api/v1/promotion-revocations/history?page=0&size=20` | Reviewed revocation request history, server-side pagination (needs platform skill administrator) |
| GET | `/api/v1/promotion-revocations/{id}` | Revocation request detail (submitter or platform skill administrator) |
| GET | `/api/v1/promotion-revocations/source/{sourceSkillId}/history` | Revocation request history of the source skill (read by source permission) |
| POST | `/api/v1/promotion-revocations/{id}/approve` | Approve the revocation and delete the global derived skill |
| POST | `/api/v1/promotion-revocations/{id}/reject` | Reject the revocation request |
| POST | `/api/v1/promotion-revocations/source/{sourceSkillId}/direct` | Direct revocation by the platform skill administrator; still writes a request and audit |
| POST | `/api/v1/admin/skills/{id}/hide` | Hide skill (only `SUPER_ADMIN`) |
| POST | `/api/v1/admin/skills/{id}/unhide` | Restore skill (only `SUPER_ADMIN`) |
| POST | `/api/v1/admin/skills/versions/{versionId}/yank` | Withdraw a published version (`SKILL_ADMIN` / `SUPER_ADMIN`) |
| POST | `/api/v1/admin/skill-reviews/{reviewId}/hide` | Hide a user review (`SKILL_ADMIN` / `SUPER_ADMIN`) |
| POST | `/api/v1/admin/skill-reviews/{reviewId}/restore` | Restore a user review (`SKILL_ADMIN` / `SUPER_ADMIN`) |

### User governance (needs USER_ADMIN / SUPER_ADMIN)

| Method | Path | Description |
|------|------|------|
| GET | `/api/v1/admin/users` | User list |
| GET | `/api/v1/admin/users/{id}` | User detail |
| PUT | `/api/v1/admin/users/{id}/role` | Change user role (USER_ADMIN cannot assign SUPER_ADMIN, and cannot change the role state of an existing SUPER_ADMIN) |
| POST | `/api/v1/admin/users/{id}/approve` | Approve a pending user |
| POST | `/api/v1/admin/users/{id}/disable` | Ban user |
| POST | `/api/v1/admin/users/{id}/enable` | Unban user |

### Audit (needs AUDITOR / SUPER_ADMIN)

| Method | Path | Description |
|------|------|------|
| GET | `/api/v1/admin/audit-logs` | Audit log query |

## 7.7 Namespace Management API (needs namespace OWNER or ADMIN)

| Method | Path | Description |
|------|------|------|
| POST | `/api/v1/namespaces` | Create namespace |
| PUT | `/api/v1/namespaces/{slug}` | Update namespace information |
| GET | `/api/v1/namespaces/{slug}/members` | Member list |
| POST | `/api/v1/namespaces/{slug}/members` | Add member |
| PUT | `/api/v1/namespaces/{slug}/members/{userId}/role` | Change member role |
| PUT | `/api/v1/namespaces/{slug}/members/{userId}/team-auto-publication` | Grant or revoke in-team automatic publication for a normal member, `{"granted":true\|false}`; web session + CSRF only, any API Token is rejected |
| DELETE | `/api/v1/namespaces/{slug}/members/{userId}` | Remove member |
| GET | `/api/v1/reviews?namespaceId={id}` | Pending review list of the space; entries contain `decisionMethod` (`HUMAN` / `SYSTEM_AUTOMATIC`), `decisionScanTaskId`, `autoPublicationGrantId` |
| POST | `/api/v1/reviews/{id}/approve` | Space administrator approves |
| POST | `/api/v1/reviews/{id}/reject` | Space administrator rejects |
| POST | `/api/v1/promotions` | First promotion or resubmit an already published team version; the latter automatically links to the original global skill, and both need platform review |
| POST | `/api/v1/promotion-revocations` | Source owner or namespace administrator applies to revoke a promotion |

## 7.8 `latest` semantics

`latest` follows the latest published version automatically and cannot be moved manually.

- The external `latest` is the latest published version represented by `publishedVersion`. `skill.latest_version_id` is an internal pointer, and the PRIVATE upload flow can point it to an unpublished version. Do not use this pointer alone to judge whether a version is published or installable.
- When `yank` removes the current latest published version, recompute `latest_version_id` to point to the next latest `PUBLISHED` version. If none exists, `null` is allowed.
- The `latest` tag is a system reserved tag that the API cannot move manually. Currently, after the read authorization, `SkillTagService.listTags` synthesizes this tag directly from the raw `latest_version_id` without checking the target version state. A PRIVATE unpublished pointer can also appear in the tag list of an authorized user. This is the current list behavior, and it does not mean the version can be downloaded publicly. Resolve and download still run their own gates.
- Custom tags (such as `beta`, `stable-2026q1`): manual creation and movement are allowed, for fixed installation channels

| Scenario | Field used | Description |
|------|---------|------|
| Search index content | `publishedVersion` | The external protocol is still called latest, but the internal semantics must be equivalent to the latest published version |
| `/download` (without a version number) | `latest_version_id`, then the download permission and version check | Public distribution allows only an installable published version; manager-restricted download and public distribution are judged separately |
| CLI `install @team/skill` | `publishedVersion` | Same as `@latest` |
| CLI `install @team/skill@beta` | `skill_tag` query | The version the custom tag points to |

## 7.9 Resolve endpoint

`GET /api/v1/skills/{namespace}/{slug}/resolve` resolves a skill version and supports the following query params:

| Parameter | Type | Description |
|------|------|------|
| `version` | string | Exact version number (such as `1.2.0`) |
| `tag` | string | Tag name (such as `beta`, `latest`) |
| `hash` | string | fingerprint hash, used to judge whether the local version is in sync with the registry |

Resolution priority:
1. `version` and `tag` cannot be passed together; passing both returns `400 Bad Request`
2. Only `version`: exact match of the version number
3. Only `tag`: query the `skill_tag` table to get `target_version_id`
4. Only `hash`: iterate the published versions and compare the fingerprint
5. None: return the latest published version; the implementation can resolve it from `latest_version_id` or an equivalent published projection

Response:

```json
{
  "code": 0,
  "msg": "Fetched successfully",
  "data": {
    "skillId": 456,
    "namespace": "team-name",
    "slug": "my-skill",
    "version": "1.2.0",
    "versionId": 123,
    "fingerprint": "sha256:abc123...",
    "downloadUrl": "/api/v1/skills/team-name/my-skill/versions/1.2.0/download"
  },
  "timestamp": "2026-03-12T06:00:00Z",
  "requestId": "req-123"
}
```

On a `hash` match, it also returns `"matched": true`. On a mismatch, it returns the latest version information + `"matched": false`.

## 7.10 ClawHub CLI compatibility layer API

The compatibility layer API base address is `/api/v1`, discovered through `/.well-known/clawhub.json`. This set of `/api/v1/*` serves only old clients of the ClawHub protocol, and is not the main flow of the HT PLUS CLI. The canonical CLI endpoints are `/api/cli/v1/*` in 7.5. The compatibility layer uses the canonical slug (double-hyphen mapping rule, see section 1.1 of `00-product-direction.md`).

Authentication: `Authorization: Bearer <token>`. The Bearer Token can come from the CLI Device Flow or a platform API Token.

### Well-known discovery

```
GET /.well-known/clawhub.json

Response:
{
  "apiBase": "/api/v1"
}
```

### Compatibility layer endpoints

| Method | Path | Description |
|------|------|------|
| GET | `/api/v1/whoami` | Current user information |
| GET | `/api/v1/search` | Search skills |
| GET | `/api/v1/resolve` | Resolve a version by slug + version |
| GET | `/api/v1/download/{slug}/{version}` | Download the skill zip package |
| POST | `/api/v1/publish` | Upload a skill (multipart/form-data; see the publish status constraints for status and installation gates) |

### Compatibility layer request/response formats

**GET `/api/v1/whoami`**

```json
{
  "handle": "username",
  "displayName": "User Name",
  "role": "user"
}
```

**GET `/api/v1/search?q={keyword}&page={page}&limit={limit}`**

```json
{
  "results": [
    {
      "slug": "my-skill",
      "name": "My Skill",
      "description": "...",
      "author": { "handle": "username", "displayName": "User Name" },
      "version": "1.2.0",
      "downloadCount": 100,
      "starCount": 50,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-03-01T00:00:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

Note: the `slug` returned by the compatibility layer is in canonical slug format (the global space returns the skill slug directly, and the team space returns `namespace--skill`).

**GET `/api/v1/resolve?slug={slug}&version={version}`**

```json
{
  "slug": "my-skill",
  "version": "1.2.0",
  "downloadUrl": "/api/v1/download/my-skill/1.2.0"
}
```

**GET `/api/v1/download/{slug}/{version}`**

Returns the zip file stream of the specified version. The default version resolution is handled by the `resolve` endpoint.

**POST `/api/v1/publish`**

```
Content-Type: multipart/form-data
Parts:
  - file: zip package
```

Phase one is a synchronous response that returns the publish result:

```json
{
  "slug": "my-skill",
  "version": "1.0.0",
  "status": "published"
}
```

### Compatibility layer adapter notes

- The compatibility layer is an independent Controller layer. Internally it calls the same domain services as the native API.
- On request entry, it converts the canonical slug to the `(namespace_id, skill_slug)` coordinate.
- On response return, it converts the internal coordinate back to the canonical slug.
- The compatibility layer does not expose the namespace concept, and is transparent to the ClawHub CLI.
- At publish time, if the canonical slug contains `--`, it resolves to a team space publish; otherwise it publishes to the global space.
- The compatibility layer authentication reuses the skillhub Bearer Token system. The ClawHub CLI can use it after login or token configuration.

## 7.11 Rate Limiting

Implemented in two phases:

### Phase 1: basic ingress rate limiting

Use Nginx Ingress `limit-req` for global rate limiting by IP. It covers anonymously accessible endpoints such as authentication, search and download, and prevents basic abuse and crawlers.

### Phase 2: fine-grained application-layer rate limiting

Fine-grained rate limiting based on a Redis sliding window, classified by user/endpoint.

| Endpoint category | Rate limit policy |
|---------|---------|
| Search API | 60/min logged in, 20/min anonymous (by IP) |
| Download API | 120/min logged in, 30/min anonymous (by IP) |
| Publish API | 10/hour (by user) |
| Auth API | 30/min (by IP) |

When the rate limit is triggered, return `429 Too Many Requests` + a `Retry-After` Header.

## 7.12 API design principles

### Native API (`/api/v1/*`)

- Unified response wrapper: `{ code, message, data, timestamp }`
- Pagination format: `{ items, total, page, size }`
- Error code system: business error code + HTTP status code
- Version strategy: URL path version `/api/v1/`
- Idempotency: write operations deduplicated through `X-Request-Id` + Redis (TTL 24h)

### Compatibility API (`/api/v1/*`)

- The response format fully follows the ClawHub protocol and does not use the unified response wrapper
- Error responses follow the ClawHub format: `{ error: string, message: string }`
- Pagination follows the ClawHub format: `{ results, total, page, limit }`

### OpenAPI document separation

Generate two independent OpenAPI specs:
- `openapi-native.json`: skillhub Native API, used for frontend SDK generation
- `openapi-compat-clawhub.json`: ClawHub compatibility layer API, used for compatibility tests and documentation


### GitHub repository current-version installation plan

`GET /api/cli/v1/github-repositories/{repositoryId}/install-plan` and its Web equivalent `GET /api/web/github-repositories/{repositoryId}/install-plan` return `{repositoryId, owner, name, members}` inside `ApiResponse`. Each member contains `skillId`, `namespace`, `slug`, `displayName`, `version`, `versionId`, `fingerprint` and an application-relative exact-version `downloadUrl`.

The read-only plan selects the current eligible published pointers for the complete repository, independently of catalog pagination, filters or historical snapshots. A repeatable-read transaction fixes membership, version IDs and file hashes for this response. At most 1000 members are supported; an oversized plan is rejected with HTTP 400 rather than truncated. No eligible accessible members yields HTTP 404, without exposing inaccessible or unpublished names/counts. Public content allows anonymous reads; a supplied API Token explicitly requires `skill:read`. Namespace/source visibility, hidden/archived state and published/download-ready/non-yanked version checks still apply. Downloads recheck current authorization and version availability. This endpoint creates no installation task, Suite, installation ledger or database state.
