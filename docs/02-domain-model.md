# skillhub Domain Model and Data Model

## 0. User Identifier Constraint

- The user identity primary key is `string` in all layers.
- This constraint applies to `user_id`, `owner_id`, `created_by`, `updated_by`, `published_by`, `reviewed_by`, `actor_user_id`, and all fields with equivalent semantics.
- User-related fields written as `bigint` / `BIGINT` in old documents must be reinterpreted as strings. These old type descriptions are no longer the implementation basis.
- If the database later adds an internal surrogate key for index or storage efficiency, it stays an internal implementation detail. It cannot replace the string `userId` as the primary key for authentication, authorization, audit, and the API contract.

## 3.1 Core Entities

### namespace

| Field | Type | Description |
|------|------|------|
| id | bigint | Primary key |
| slug | varchar(64) | URL-friendly identifier |
| display_name | varchar(128) | Display name |
| type | enum | `GLOBAL` / `CATALOG` / `TEAM` |
| description | text | Description |
| avatar_url | varchar(512) | Avatar |
| status | enum | `ACTIVE` / `FROZEN` / `ARCHIVED` |
| created_by | varchar(128) | Creator |
| created_at | datetime | |
| updated_at | datetime | |

- The `GLOBAL` type is globally unique (there is only one `@global`). Platform administrators manage it.
- `CATALOG` is a system-managed source catalog. The first `@github` is created by migration. Normal users cannot modify or delete it.
- The `@github` migration also creates the non-login system actor `github-sync-publisher`. If the namespace slug or the actor ID is already in use, the migration fails explicitly and does not take over the existing record.
- The `TEAM` type corresponds to a department/team. You can create many of them.
- Full skill addressing: `@{namespace_slug}/{skill_slug}`
- Slug unique constraint: `slug`
- Slug format validation: `[a-z0-9]([a-z0-9-]*[a-z0-9])?`, length 2-64, and it must not contain two or more consecutive hyphens `--` (reserved for compatibility layer coordinate mapping)
- Slug reserved word list (not usable when a user creates a namespace): `admin`, `api`, `dashboard`, `search`, `auth`, `me`, `global`, `github`, `system`, `static`, `assets`, `health`. `github` is reserved only at the namespace creation entry. A Skill with the same name is not forbidden.
- The built-in system namespace (`@global`) is preset by a Flyway script during database initialization, and it bypasses the slug validation rules. Reserved word validation applies only to the user namespace creation interface.
- Status semantics:
  - `ACTIVE`: normal use
  - `FROZEN`: frozen and read-only. New versions cannot be published. Existing skills can still be browsed/downloaded.
  - `ARCHIVED`: archived and not visible externally

### namespace_member

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| namespace_id | bigint | |
| user_id | varchar(128) | |
| role | enum | `OWNER` / `ADMIN` / `MEMBER` |
| created_at | datetime | |
| updated_at | datetime | |

- `OWNER`: the namespace creator. Transferable.
- `ADMIN`: can review skill publishing in the space and manage members.
- `MEMBER`: can publish skills in the space (submit for review).
- Unique constraint: `(namespace_id, user_id)`. A user has only one role in a space.

### skill

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| namespace_id | bigint | Owning namespace |
| slug | varchar(128) | URL-friendly identifier |
| display_name | varchar(256) | |
| summary | varchar(512) | |
| owner_id | varchar(128) | Current skill owner. Not the same as the namespace OWNER. There is currently no separate skill transfer entry. |
| source_skill_id | bigint | Derivation source (records the original skill ID when a team skill is promoted to global), nullable |
| visibility | enum | `PUBLIC` / `NAMESPACE_ONLY` / `PRIVATE` |
| status | enum | `ACTIVE` / `ARCHIVED` |
| latest_version_id | bigint | Internal lifecycle pointer. A PRIVATE upload can point to an unpublished version. The external latest published version is resolved by `publishedVersion`. Do not use this field for authorization directly. |
| download_count | bigint | |
| star_count | int | |
| rating_avg | decimal(3,2) | Average rating |
| rating_count | int | Number of raters |
| created_by | varchar(128) | |
| created_at | datetime | |
| updated_by | varchar(128) | |
| updated_at | datetime | |

- Unique constraint: `(namespace_id, slug, owner_id)`. For public name conflicts, also check different owners against published records, to prevent address resolution ambiguity.
- `status` represents the skill container lifecycle and no longer carries "hidden" semantics. Hidden is a separate governance overlay, expressed by `hidden` / `hidden_at` / `hidden_by`.
- Container visibility is decided by `VisibilityChecker`. When the `SUPER_ADMIN` platform role is passed, the check short-circuits and allows access. This does not mean all callers pass the role, and it does not bypass the caller's other restrictions. Normal call rules:
  - If `hidden=true`: only the skill owner or the namespace `ADMIN` / `OWNER` can read
  - If `latest_version_id is null`: only the skill owner can read. Even with `visibility=PUBLIC`, it is not public.
  - `PUBLIC`: anyone can read the skill container and published versions
  - `NAMESPACE_ONLY`: any member of the namespace can read. After the owner is removed from the TEAM space, the owner can no longer read in the owner capacity.
  - `PRIVATE`: only the skill owner or the namespace `ADMIN` / `OWNER` can read. A normal `MEMBER` cannot read.
- `owner_id` is the current skill owner. The space role and the skill ownership take part in authorization separately:
  - An owner with a normal account who is still a TEAM space member maintains the skill by the existing rules.
  - When the owner is removed from the TEAM space but is still the current owner, the owner can no longer read or write in the owner capacity. PRIVATE / NAMESPACE_ONLY content, unpublished versions, drafts, and protected files are not accessible. Public published content is read as a normal user. The skill or ownership is not transferred automatically.
  - When the account is normal, rejoins, and is still the owner, normal maintenance rights return. A disabled account still obeys the authentication layer limits.
  - The existing independent governance and review rights of namespace ADMIN/OWNER and platform roles stay the same. This rule does not make them content authors and does not add a full-access capability.
  - When a past submitter is not the current owner, access is decided by normal visibility and existing roles. The submitter does not get permanent read access to private content.
- `rating_avg` / `rating_count` are redundant fields, to avoid aggregation on each query.
- `slug`: the user-facing URL identifier. It comes from the `name` field of SKILL.md and cannot change after the first publish. The slug format validation rule is the same as the namespace slug: `[a-z0-9]([a-z0-9-]*[a-z0-9])?`. The reserved word restriction also applies, and the slug must not contain two or more consecutive hyphens `--` (reserved for compatibility layer coordinate mapping). A skill slug in the global space (`@global`) must also not contain `--`, to prevent ambiguity with the compatibility layer canonical slug.
- `source_skill_id`: filled only in the "team skill promoted to global" case. It records the original team space skill ID, for source traceability.
- The only source of truth for the promotion relation is the `promotion_request` table. The current valid global target is set by the first promotion record with `request_kind='INITIAL' AND status='APPROVED' AND target_skill_id IS NOT NULL`. Later update records point to the same target. On revocation, the target reference is cleared and the snapshot is kept.

### skill_version

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| skill_id | bigint | |
| version | varchar(64) | Version identifier. It can come from SKILL.md or be system-generated. Do not decide "latest" by string order. |
| changelog | text | |
| manifest_json | json | File manifest |
| parsed_metadata_json | json | SKILL.md frontmatter parse result |
| status | enum | `DRAFT` / `SCANNING` / `SCAN_FAILED` / `UPLOADED` / `PENDING_REVIEW` / `PUBLISHED` / `REJECTED` / `YANKED` |
| reject_reason | varchar(512) | Rejection reason |
| published_by | varchar(128) | |
| published_at | datetime | |
| created_at | datetime | |

- `status` represents the version publish lifecycle. It is separate from the skill container status and the review task status.
- The complete state definitions, upload/scan/review transitions, and governance operations are defined in the [lifecycle document](./14-skill-lifecycle.md). `DRAFT` is kept for old-data compatibility. The current withdraw-review returns to `UPLOADED`.
- The upload result depends on the request visibility, the scan configuration, and the publish permission. Do not describe it in general as "a normal user goes straight to review" or "a super admin publish means installable".
- Unique constraint: `(skill_id, version)` prevents duplicate version records. A published version cannot be overwritten in place. After a deletable unpublished version is deleted, its version number can be reused. You cannot delete the last version of a skill.
- `YANKED` means withdrawn after publish. The version record and version number are kept, and it cannot be downloaded.
- Version list, detail/file preview, download, and public distribution are different permission paths. A version that a manager can preview is not always downloadable. A restricted download of `UPLOADED` / `PENDING_REVIEW` does not mean public publish. The exact boundaries are in [the external protocol and permission chapter of the lifecycle document](./14-skill-lifecycle.md).
- Review detail uses a separate review read path, which can show the review snapshot. Do not derive review permission from the normal detail access rules.

### skill_file

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| version_id | bigint | |
| file_path | varchar(512) | |
| content_type | varchar(128) | |
| file_size | bigint | |
| sha256 | varchar(64) | |
| storage_key | varchar(512) | |
| is_entry_file | boolean | |
| created_at | datetime | |

### skill_tag

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| skill_id | bigint | |
| tag_name | varchar(64) | |
| target_version_id | bigint | |
| created_by | varchar(128) | |
| created_at | datetime | |
| updated_by | varchar(128) | |
| updated_at | datetime | |

- `latest` is a system-reserved tag and cannot be moved manually through the API. After read authorization, the current tag list is built dynamically from the raw `latest_version_id`, without checking the target version status. So an unpublished pointer from a PRIVATE upload can also appear in the list of an authorized user. A tag does not mean public distribution. Download still needs the authorization, version status, and readiness checks.
- Custom tags (for example `beta`, `stable-2026q1`) can be created and moved manually.
- Unique constraint: `(skill_id, tag_name)`
- `target_version_id` must point to a version with `status = PUBLISHED`. The application layer checks this.

### review_task

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| skill_version_id | bigint | Associated version |
| namespace_id | bigint | Owning space (decides who can review) |
| status | enum | `PENDING` / `APPROVED` / `REJECTED` |
| version | int | Optimistic lock version, default 1 |
| submitted_by | varchar(128) | Submitter |
| reviewed_by | varchar(128) | Reviewer |
| review_comment | text | Review comment |
| submitted_at | datetime | |
| reviewed_at | datetime | |

- Used only for normal publish review. "Promote to global" uses the separate `promotion_request` table.
- The `version` field is used for optimistic locking, to prevent concurrent review on multiple Pods.
- Business constraint: for the same `skill_version_id`, only one record can exist with `status=PENDING`. A duplicate submit returns 409 Conflict. On withdrawal, the `PENDING` review_task is deleted, and `skill_version` goes back to `UPLOADED`.
- PostgreSQL concurrency constraint implementation: use a unique index `(skill_version_id)` + a soft-delete marker. Add a `deleted` field to the `review_task` table (bigint, default 0), and change the unique index to `(skill_version_id, deleted)`. On withdrawal, set `deleted` to `id` (a non-zero value). On a new submit, `deleted=0`. The unique index prevents concurrent duplicate submits. Or use a simpler option: physically delete the review_task record on withdrawal, and rely on the `INSERT` unique constraint `(skill_version_id)` to prevent concurrency. PostgreSQL also supports a partial unique index: `CREATE UNIQUE INDEX ON review_task (skill_version_id) WHERE status = 'PENDING'`, which implements the "PENDING status unique" constraint more cleanly.

### promotion_request

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| source_skill_id | bigint | Source team skill |
| source_version_id | bigint | Version requested for promotion |
| target_namespace_id | bigint | Target global namespace |
| target_skill_id | bigint | Global skill ID created after approval, nullable |
| request_kind | varchar(16) | `INITIAL` / `UPDATE`; existing records migrate to `INITIAL` |
| target_version_id | bigint | Snapshot of the global version ID formed by approval. Kept after target revocation. |
| target_skill_id_snapshot | bigint | Keeps the original global skill ID after revocation |
| target_version_id_snapshot | bigint | Keeps the result version ID after revocation |
| revoked_at / revoked_by | datetime / varchar(128) | Revocation time and operator |
| status | enum | `PENDING` / `APPROVED` / `REJECTED` |
| version | int | Optimistic lock version, default 1 |
| submitted_by | varchar(128) | Submitter |
| reviewed_by | varchar(128) | Reviewer |
| review_comment | text | Review comment |
| submitted_at | datetime | |
| reviewed_at | datetime | |

- Fully expresses "which version of which team skill is requested for promotion to which global space". The first promotion creates the target skill. A later UPDATE adds an immutable version under the same target, and the two publish reviews are done separately.
- After approval, `target_skill_id` is filled and points to the currently linked global skill. After revocation, this foreign key is cleared, and the snapshot and promotion history are kept.
- `promotion_request` is the only source of truth for the promotion relation. The skill table no longer duplicates `promoted_to_skill_id`.
- Business constraint: the same source skill has at most one `PENDING` promotion request at a time, and at most one valid `INITIAL` promotion relation at a time. When the global target has any version with the same number, an UPDATE approval cannot overwrite it. An approval with a different number updates latest by actual publish time.
- PostgreSQL uses two partial unique indexes to prevent concurrency duplicates: `source_skill_id WHERE status='PENDING'` and `source_skill_id WHERE request_kind='INITIAL' AND status='APPROVED' AND target_skill_id IS NOT NULL`.

### promotion_revocation_request

- The source skill owner or a team administrator can submit a revocation, and a platform administrator reviews it. A direct revocation by a platform administrator also keeps the request and the audit.
- On approval, the derived global skill and its versions, statistics, and public entry are deleted. The data is not migrated back to the team skill. The team original and the shared file objects are kept.
- The record keeps the original source/target IDs and coordinates, submitter, reviewer, reason, status, and time. After the target global skill is physically deleted, these fields are still available for administrator audit.
- Revocation releases the old global coordinate. A new promotion must be requested and reviewed again, with a new name conflict check. Client files already downloaded cannot be recalled.

### skill_star

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| skill_id | bigint | |
| user_id | varchar(128) | |
| created_at | datetime | |

Unique constraint: `(skill_id, user_id)`

### skill_rating

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| skill_id | bigint | |
| user_id | varchar(128) | |
| score | tinyint | 1-5 |
| review_text | varchar(2000) | Optional text review. A null value means rating only. |
| review_status | enum | `VISIBLE` / `HIDDEN`. Hiding does not affect rating aggregation. |
| moderated_by | varchar(128) | Last moderation operator, nullable |
| moderated_at | datetime | Last moderation time, nullable |
| moderation_reason | varchar(500) | Hide reason, nullable |
| lock_version | bigint | Optimistic lock version. A concurrent edit or moderation conflict returns 409. |
| created_at | datetime | |
| updated_at | datetime | |

Unique constraint: `(skill_id, user_id)`. There is one record per user per skill, and it can be modified. Deleting a text review only clears
`review_text` and keeps the score and the existing moderation status. When an administrator hides a review, the score is also kept. This prevents an author from bypassing moderation by
clearing and resubmitting, or a moderation action from changing the aggregate score.

### user_account

| Field | Type | Description |
|------|------|------|
| id | varchar(128) | |
| display_name | varchar(128) | |
| email | varchar(256) | |
| avatar_url | varchar(512) | |
| status | enum | `ACTIVE` / `PENDING` / `DISABLED` / `MERGED` |
| merged_to_user_id | varchar(128) | Merge target user ID, set only in MERGED status |
| system_account | boolean | System service account. Interactive Web/OAuth login is forbidden. |
| created_at | datetime | |
| updated_at | datetime | |

- Status semantics:
  - `ACTIVE`: normal use
  - `PENDING`: waiting for administrator approval (created when AccessPolicy returns PENDING_APPROVAL)
  - `DISABLED`: banned by an administrator. After login, all operations are rejected with 403.
  - `MERGED`: merged into another account. The record is kept and not physically deleted. Login is rejected directly, and the merge target is not disclosed to the caller.
- The authorization layer checks the user status on each request. A non-`ACTIVE` user is rejected for all write operations.
- A system account can use non-interactive credentials under a separate Token Policy, but cannot create a normal user Session
  through a local password or external OAuth.

### identity_binding

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| user_id | varchar(128) | |
| provider_code | varchar(64) | For example `github` |
| subject | varchar(256) | Unique user identifier returned by the OAuth Provider |
| login_name | varchar(128) | For example GitHub login |
| extra_json | json | Original extension fields |
| created_at | datetime | |
| updated_at | datetime | |

- Unique constraint: `(provider_code, subject)`
- Phase 1 connects only GitHub OAuth, but the table structure supports adding more OAuth Providers later.

### api_token

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| subject_type | varchar(32) | `USER` (Phase 1) / `SERVICE_ACCOUNT` (reserved) |
| subject_id | varchar(128) | Related subject ID (same as user_id in Phase 1) |
| user_id | varchar(128) | Compatibility field, same as subject_id in Phase 1 |
| name | varchar(128) | Token name (required), for example "CI/CD", "local development" |
| token_prefix | varchar(16) | |
| token_hash | varchar(64) | |
| scope_json | json | |
| expires_at | datetime | |
| last_used_at | datetime | |
| revoked_at | datetime | |
| created_at | datetime | |

### audit_log

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| actor_user_id | varchar(128) | |
| action | varchar(64) | |
| target_type | varchar(64) | |
| target_id | bigint | |
| request_id | varchar(64) | |
| client_ip | varchar(64) | |
| user_agent | varchar(512) | |
| detail_json | json | |
| created_at | datetime | |

## 3.2 RBAC Entities

Phase 1 ships full RBAC. Platform roles are split by least privilege, to avoid putting all governance capability on a single super-admin role.

Platform roles (built in for Phase 1, preset by Flyway):

| Role code | Description | Typical permissions |
|-----------|------|---------|
| `SUPER_ADMIN` | Platform super admin with all permissions | All |
| `SKILL_ADMIN` | Skill governance: global space review, promotion review, hide/restore, withdraw published versions | `review:approve`, `skill:manage`, `promotion:approve` |
| `USER_ADMIN` | User governance: access approval, ban/unban, role assignment (cannot assign SUPER_ADMIN) | `user:manage`, `user:approve` |
| `AUDITOR` | Audit read-only: view audit logs | `audit:read` |

- Namespace permissions are still decided by `namespace_member.role` (OWNER / ADMIN / MEMBER) and do not use the RBAC tables.
- A user can hold multiple platform roles (multiple `user_role_binding` rows).
- `SUPER_ADMIN` implies all permissions, with a hard-coded short-circuit in the code.

### role

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| code | varchar(64) | `SUPER_ADMIN` / `SKILL_ADMIN` / `USER_ADMIN` / `AUDITOR` |
| name | varchar(128) | Display name |
| description | varchar(512) | |
| is_system | boolean | A built-in system role cannot be deleted |
| created_at | datetime | |

### permission

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| code | varchar(128) | For example `skill:publish`, `review:approve`, `user:manage` |
| name | varchar(128) | |
| group_code | varchar(64) | Permission group |

### role_permission

| Field | Type | Description |
|------|------|------|
| role_id | bigint | |
| permission_id | bigint | |

### user_role_binding

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| user_id | varchar(128) | |
| role_id | bigint | |
| created_at | datetime | |

## 3.3 Search Document Table

### skill_search_document

One skill has one search document. The content comes from the "latest published version" represented by `publishedVersion`. The internal `latest_version_id` can point to an unpublished version after a PRIVATE upload, so do not use it for public search without a status check.

| Field | Type | Description |
|------|------|------|
| id | bigint | |
| skill_id | bigint | Unique, one per skill |
| namespace_id | bigint | Used for space filtering |
| owner_id | varchar(128) | Used for PRIVATE visibility checks |
| title | varchar(256) | |
| summary | varchar(512) | |
| keywords | varchar(512) | |
| search_text | text | `displayName`, `slug`, `summary`, and the expanded fields from frontmatter other than `name` / `description` / `version` |
| visibility | enum | Redundant, to avoid a join during search |
| status | enum | |
| updated_at | datetime | |

PostgreSQL Full-Text Index: add a `search_vector tsvector` column to the `skill_search_document` table. Maintain it automatically with a trigger or `GENERATED ALWAYS AS`, and create a GIN index.

## 3.4 Idempotency Record Table

### idempotency_record

| Field | Type | Description |
|------|------|------|
| request_id | varchar(64) | Primary key, the UUID v4 passed by the client |
| resource_type | varchar(64) | For example `skill_version`, `api_token` |
| resource_id | bigint | Resource ID produced by the business operation |
| status | enum | `PROCESSING` / `COMPLETED` / `FAILED` |
| response_status_code | int | Original response status code |
| created_at | datetime | |
| expires_at | datetime | Expiry time (default 24h) |

- Flow: receive request → insert record (PROCESSING) → business processing → update to COMPLETED + resource_id → on a duplicate request, look up the record and return the existing result
- Redis is the fast deduplication cache (SETNX). PostgreSQL is the persistent fallback.
- A scheduled task cleans up expired records.

## 3.5 Key Index Design

| Table | Index | Use |
|------|------|------|
| namespace | `(slug)` UNIQUE | Unique constraint |
| skill | `(namespace_id, status)` | Skill list in the namespace |
| skill | `(namespace_id, slug)` UNIQUE | Unique constraint |
| skill_version | `(skill_id, status)` | Version list |
| skill_version | `(skill_id, version)` UNIQUE | Unique constraint |
| skill_tag | `(skill_id, tag_name)` UNIQUE | Tag unique constraint |
| review_task | `(namespace_id, status)` | Review list |
| review_task | `(submitted_by, status)` | My submissions |
| promotion_request | `(source_skill_id)` | Query by source skill |
| promotion_request | `(status)` | Pending review list |
| idempotency_record | `(expires_at)` | Expiry cleanup |
| audit_log | `(created_at)` | Audit query |
| audit_log | `(actor_user_id, created_at)` | User operation history |
| skill_star | `(user_id)` | My favorites |
| skill_star | `(skill_id)` | Skill favorite count |
| skill_rating | `(skill_id)` | Rating aggregation |
| namespace_member | `(namespace_id, user_id)` UNIQUE | Member unique constraint |
| namespace_member | `(user_id)` | Spaces the user belongs to |
| identity_binding | `(provider_code, subject)` UNIQUE | Identity lookup |
| api_token | `(token_hash)` | Token validation |
