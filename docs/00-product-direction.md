# skillhub Product Positioning and MVP Scope

## 1. Positioning

A single-instance shared skill registry (Skills Hub / Registry). It is not a multi-tenant platform.

- The platform has only one shared registry instance.
- The isolation boundary is the namespace, not the tenant.
- `@global` is the platform-level public space. Platform administrators manage it.
- `@team-*` is a collaboration and governance boundary (department/team). It is not a tenant boundary.
- Public skills (visibility=PUBLIC) are browsable and downloadable anonymously.

ClawHub is the product blueprint. skillhub inherits the product model from ClawHub, but does not copy its technical implementation. skillhub takes the SKILL.md format and the directory structure conventions from OpenSkills, but is not compatible with the OpenSkills client runtime behavior.

Phase 1 must also provide a ClawHub CLI protocol compatibility layer. The server must expose a set of registry APIs that are compatible with the ClawHub CLI. The existing ClawHub CLI can then do the core registry operations (query, resolve, download, publish, verify) with no changes or with minimal configuration changes.

## 1.2 Identity Primary Key Constraint (Frozen)

- The user identity primary key is `string` in all layers. Do not use `int`, `long`, or `bigint` as the official contract type for a platform user identifier.
- This constraint applies to all user-related fields: authentication subject, API input and output, permission checks, audit, and resource owner, creator, updater, reviewer, actor, submittedBy.
- Reason: the platform must be compatible with external identity sources such as SSO, OAuth, OIDC, and SCIM. An external UID is usually a stable string. Do not first compress it into a local auto-increment integer and then propagate that integer as the main system contract.
- Any "integer user identifier" wording in old drafts is no longer valid. The only valid constraint is "the platform user identifier uses a string primary key in all layers".

### 1.1 Skill Coordinate System (Frozen)

skillhub uses a namespace coordinate model internally. The CLI and installation use `@{namespace_slug}/{skill_slug}`. Web page routing uses `/space/{namespace_slug}/{skill_slug}`.

The ClawHub CLI uses a single-slug model. The slug validation rule is `[a-z0-9]([a-z0-9-]*[a-z0-9])?`, and `/` is not permitted.

To satisfy both models, skillhub defines the following two-way mapping rules:

**Mapping rules:**

| skillhub coordinate | Compatibility layer canonical slug | Description |
|---|---|---|
| `@global/my-skill` | `my-skill` | The global space omits the prefix and uses the skill slug directly |
| `@team-name/my-skill` | `team-name--my-skill` | The team space uses the `{namespace_slug}--{skill_slug}` format |

**Constraint rules:**
- The separator is the double hyphen `--`.
- A skill slug and a namespace slug must not contain `--`. This restriction is added to the validation rule.
- The slug format validation is updated to `[a-z0-9]([a-z0-9-]*[a-z0-9])?`, and the slug must not contain two or more consecutive hyphens `--`.
- When the compatibility layer parses a canonical slug: if the slug contains `--`, split it into `namespace_slug` + `skill_slug`. If it does not contain `--`, treat it as `@global/{slug}`.
- Conflict rule: if `@global/team-name--my-skill` conflicts with `@team-name/my-skill`, the `--` split has priority. That is, the resolver first treats it as a team space skill. A skill slug in the global space must not contain `--`, to prevent ambiguity.
- Reserved word rule: the namespace slug reserved word list also applies to the namespace part of a canonical slug.

**Display rules:**
- The Web UI always shows the full coordinate: `@global/my-skill`, `@team-name/my-skill`.
- The ClawHub CLI compatibility layer returns the canonical slug: `my-skill`, `team-name--my-skill`.
- The skillhub CLI accepts both formats as input and converts them internally to the namespace coordinate.

**Well-known discovery:**
- The skillhub server provides `/.well-known/clawhub.json`. It returns `{ "apiBase": "/api/v1", "capabilities": ["skill-suite-v1"] }`.
- The ClawHub CLI uses this mechanism to find the compatibility layer API base address automatically.

## 2. Reference Project Decisions

### 2.1 Parts Inherited from ClawHub

- The overall product boundary of the Skill Registry
- The business model for skill versions, tags, and downloads
- The post-publish governance mechanisms (report, flag, hide, withdraw)
- The functional split between Web browsing, the detail page, upload and publish, and the admin console
- The two-channel design of the public query API and the CLI API
- The registry API protocol surface that the ClawHub CLI depends on
- The approach to skill metadata extraction and server-side validation
- Extension points for audit, favorites, ratings, statistics, and operational tags

Not inherited directly:
- The Convex data model and runtime
- The Phase 1 implementation of vector search

### 2.2 Parts Taken from OpenSkills

- `SKILL.md` format compatibility (frontmatter + markdown body)
- The skill package directory structure convention (SKILL.md + references/ + scripts/ + assets/)
- The four-level directory priority (`.agents/skills` → `~/.agents/skills` → `.claude/skills` → `~/.claude/skills`)
- The directory name as the lookup key (after installation, the directory name = skill slug)
- AGENTS.md `<skill>` description block format compatibility
- Goal: skills installed by the skillhub CLI can be found and used by OpenSkills/Claude-compatible clients

Not inherited directly:
- The CLI-centric product positioning
- The "no server" premise

## 3. Product Principles

- Hub first: the server is the core. The CLI and agent integrations are entry points.
- Compatibility first: compatible with `SKILL.md` and common directory conventions.
- CLI compatibility first: in addition to the skillhub CLI, Phase 1 explicitly requires the ClawHub CLI protocol compatibility layer.
- Layering first: search and object storage must both have replaceable boundaries.
- Open authentication: based on the standard OAuth2 protocol. Phase 1 uses GitHub login. The architecture supports more providers later.
- Audit first: an enterprise distribution platform must keep audit trails for publish, download, delete, and authorization.

## 4. Phase 1 MVP Features

Core capabilities:
- Skill publishing (the current version uses "submit → review → publish". `SUPER_ADMIN` keeps the direct-publish capability)
- Skill version management (semver + tags)
- Skill browsing, detail, and download (public skills are accessible anonymously)
- Tag management (`latest` is system-reserved and read-only + custom tags are maintained manually)
- Skill package file validation and SKILL.md metadata extraction
- Search based on the PostgreSQL full-text index

Namespaces and organization:
- A single global namespace (`@global/skill-name`), managed by platform administrators. Multiple platform-level namespaces are not supported.
- Team/department namespace (`@team-slug/skill-name`)
- Namespace member management
- Select the owning space when you create a skill

Review flow:
- Current version: when a normal user publishes, the skill enters review. It goes live after the review passes.
- A `SUPER_ADMIN` publish can go directly to `PUBLISHED`.
- Tiered review: team administrators review the team space. Platform administrators review the global space.
- A team skill that is promoted to global needs a second review by a platform administrator.
- Platform administrators only do global space review and promotion review. They do not take part in team space review.
- The current version does not use automatic review. `PrePublishValidator` is kept only as a future extension point. The default implementation is `NoOp`.
- The withdraw-review semantics are unified as `PENDING_REVIEW → DRAFT`. It no longer deletes the version record.
- The skill lifecycle read model is unified as `headlineVersion / publishedVersion / ownerPreviewVersion / resolutionMode`.
- `hidden` is a separate governance overlay. It is not part of the skill container state machine.

Authentication and permissions:
- Standard OAuth2 login (Phase 1: GitHub OAuth)
- CLI authentication uses the OAuth Device Flow. The Web authorizes it and then issues a CLI-usable credential.
- The API Token is kept as a general platform credential. It is used for automation, the compatibility layer, and future extensions.
- ClawHub CLI protocol compatibility layer (Phase 1 focuses on the core interfaces: search, resolve, download, publish, whoami)
- RBAC role permission system (platform roles: SUPER_ADMIN / SKILL_ADMIN / USER_ADMIN / AUDITOR + namespace roles)
- Admin console: user role management and publish review

Social features:
- Favorites (star)
- Ratings (1-5)

Audit:
- Audit of key operations such as publish, review, download, and delete

## 5. Explicitly Out of Scope for Phase 1 (with Future Plans)

- Comments → planned for Phase 5, with a report mechanism
- Automatic security scan → planned for Phase 5. It connects to the `PrePublishValidator` extension point.
- Report/flag mechanism → planned for Phase 5. It works with comments and the governance loop.
- Vector search → now in the first-stage plan. It only enhances search and does not add a recommendation system.
- Online editor → not planned for now
- Webhook/event notification → Phase 5 (extension point reserved)
- Skill dependency/compatibility declaration → not planned for now (the `parsed_metadata_json` field is reserved)

### latest Semantics

This is a deliberate product decision. It does not inherit the ClawHub rollback model:

- `latest` automatically follows the newest published version. It is read-only and cannot be moved manually.
- Rollback/stable channel management uses custom tags (for example `stable`, `beta`, `stable-2026q1`).
- The ClawHub ability to "roll back by moving latest" is replaced by "channel management with custom tags".

## 6. Phase 1 Core Constraints

- A skill package is a "text resource package". Binary large files are not accepted.
- The main entry file of a skill package is fixed as `SKILL.md`.
- Metadata is based mainly on the `SKILL.md` frontmatter. The database persists the parse result.
- The original file content is stored in object storage. Search targets the derived fields and indexable text in the database.
- Web authentication, the CLI Device Flow, and API Token credentials all merge into the platform user system.
- Public skills (visibility=PUBLIC) are browsable and downloadable anonymously, with no login.
