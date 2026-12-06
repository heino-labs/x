# skillhub Core Business Flows

## 1 Publish Flow

Upload, package validation, object storage writes and database persistence complete synchronously in one request. A successful receipt does not mean the security scan and manual review are complete. When scanning is enabled, an upload triggers the follow-up scan, including a direct-publish version; `PUBLIC` / `NAMESPACE_ONLY` uploads require the scanner to be enabled. See the [lifecycle document](./14-skill-lifecycle.md) for the specific states and distribution conditions.

### 1.1 Current Publish Flow Baseline

```
User submits a publish
    │
    ▼
① Identity and permission check (is the user a MEMBER or above of the namespace)
    │
    ▼
② Skill package validation
   - SKILL.md presence, frontmatter format
   - file type allowlist, single file size limit, total package size limit
   - semver validity of the version number, no conflict with an existing version
   - [extension point] PrePublishValidator chain (empty implementation in phase one)
    │
    ▼
③ Synchronously write object storage
   - upload files one by one to the formal path `skills/{skillId}/{versionId}/{filePath}`, record SHA-256
   - generate the pre-packaged zip at `packages/{skillId}/{versionId}/bundle.zip`
    │
    ▼
④ Persist data
   - create or associate the skill record (create the skill on first publish)
   - create skill_version (normal PRIVATE is `UPLOADED`; normal PUBLIC/NAMESPACE_ONLY is `PENDING_REVIEW`; direct publish is `PUBLISHED`)
   - create skill_file records
   - parse SKILL.md frontmatter → parsed_metadata_json
   - generate manifest_json
   - direct publish and PRIVATE upload update skill.latest_version_id (a non-empty pointer does not mean public distribution)
    │
    ▼
⑤ Synchronously write the audit log
    │
    ▼
⑥ Trigger follow-up processing by publish branch: trigger a security scan when scanning is enabled; direct publish emits a publish event, a pending-review version waits for review
```

The following are the initial branches at version creation. When scanning is enabled, the scan triggered before the response sets a non-published version to `SCANNING`, and it returns to the corresponding `UPLOADED` or `PENDING_REVIEW` only after the scan completes. The initial state is not the response state:

- A normal `PRIVATE` upload creates an `UPLOADED` version and no review task; saving a private version is not a public publish.
- A normal `PUBLIC` / `NAMESPACE_ONLY` upload creates a `PENDING_REVIEW` version and a `PENDING` review task.
- Review approval changes it to `PUBLISHED`, review rejection changes it to `REJECTED`; the scan and distribution conditions are still checked separately.
- Withdraw review changes a `PENDING_REVIEW` version to `UPLOADED` and deletes the associated pending review task.
- When the submitter holds `SUPER_ADMIN`, the upload creates `PUBLISHED` directly and skips the review task and the target namespace membership check; the internal `forceAutoPublish` path can also publish directly. Direct publish does not mean skipping all security scan and download readiness checks.
- The Web and CLI publish entries share the publish semantics above.
- When a normal re-upload meets an old `PENDING_REVIEW` version, it first withdraws the old review and changes it to `UPLOADED`, then creates a version by the visibility and direct-publish conditions of the new request.

### 1.2 Lifecycle Read Model

The skill lifecycle display and operation decisions in the current code no longer depend on old assembled fields such as `latestVersionStatus` and `viewingVersionStatus`. They are based uniformly on the following projection:

- `headlineVersion`: the default main display candidate of the projection; the frontend can choose the display content by selected version or management preview, and each page is not guaranteed to show this field directly
- `publishedVersion`: the current published version projection; the detail projection and the readiness filter of the public list differ, so a non-empty field alone does not prove the skill is downloadable
- `ownerPreviewVersion`: a new unpublished version exposed to the owner / namespace manager in the detail projection; it excludes `PUBLISHED` and `YANKED`, is the newest by creation time and ID, and must be newer than the existing published version
- `resolutionMode`: `PUBLISHED` / `OWNER_PREVIEW` / `NONE`

Business rules:

- Public entries use the published version as the distribution candidate; `publishedVersion` does not replace the authorization and readiness checks of each entry
- When the owner opens the detail page, `headlineVersion = ownerPreviewVersion` is allowed only when no usable `publishedVersion` exists
- Promotion, installation and public distribution cannot use an unpublished preview version; see the [lifecycle document](./14-skill-lifecycle.md) for the candidate version and download readiness conditions
- `hidden` is an independent governance overlay and is not part of the skill lifecycle state machine

### 1.3 Read and Operation Boundaries

The [lifecycle document](./14-skill-lifecycle.md) is authoritative for the full state, role and endpoint differences. Do not merge detail, file preview, download, review and public resolve into one generic permission matrix:

| Scenario | Boundaries that must be checked separately |
|------|--------------------|
| Skill container read | Visibility, hidden, container state and read-entry authorization. The restriction when `latest_version_id` is empty is not the same as "no publishedVersion"; a PRIVATE upload can also set the pointer to `UPLOADED` |
| Version list and detail preview | Pass container authorization first; the management view can access non-public versions, not only `PENDING_REVIEW`; readable detail does not mean downloadable |
| Normal download | Requires the container to be ACTIVE and to pass the visibility and namespace checks; `PUBLISHED` also requires downloadReady and no yank; `UPLOADED` / `PENDING_REVIEW` can be downloaded only by the owner or namespace ADMIN/OWNER |
| Public resolve and install | Use a published version that meets the distribution conditions; do not treat ownerPreviewVersion as a public candidate |
| Review detail and review package | A separate review-permission entry; review-bound downloads do not count as public downloads, and the permission conclusions of normal detail or normal download do not apply |
| Governance and review submission | Submit review, withdraw review, archive, hide, yank and delete are different actions; whether a platform role passes through must be judged per actual entry and must not be generalized from one entry to all read paths |

`YANKED` can remain in the management version list but is not allowed for normal download. When a yank hits the current pointer, recompute the other published versions; set it to null when none exists.

### Object Storage Write Policy

Objects are written directly to the formal single-file path `skills/{skillId}/{versionId}/{filePath}` and the whole-package path `packages/{skillId}/{versionId}/bundle.zip`. A database transaction cannot roll back object storage automatically:

- The publish transaction registers a completion callback; when the transaction does not commit, it tries to delete the object keys registered in this request. When cleanup fails, it records compensation through a separate transaction entry; a failure of the compensation record itself can still leave objects behind.
- Version deletion allows `DRAFT`, `REJECTED`, `SCAN_FAILED` and `UPLOADED`, but the last version cannot be deleted through this interface. The normal transaction path deletes objects after the database commit; a hard delete of the whole skill also cleans up after commit and protects shared objects.
- When object deletion fails, call the compensation record entry. The current normal compensation record in the post-commit callback uses the default transaction propagation; persistence under a real transaction still needs separate verification, and you cannot claim the compensation is reliably persisted from a callback or a mock test alone.
- The compensation task handles recorded failures, retries every 5 minutes after each round, and processes at most 100 items per round; success is marked complete, and failure records the attempt.
- No general GC that scans the whole formal object storage daily and reconciles it with `skill_file` has been found. Cases such as a process crash or a failed compensation record can still leave objects behind, and automatic recovery of all orphans cannot be promised.

Implementation basis: `SkillPublishService`, `SkillGovernanceService`, `SkillHardDeleteService`, `SkillStorageDeletionCompensationService` and `SkillStorageDeletionCompensationTask`. See [transactions and external side effects](../.htplus/spec/backend/transactions-and-concurrency.md) for the transaction verification requirements.

### CLI publish Request Specification

```
POST /api/cli/v1/skills/{namespace}/publish
Content-Type: multipart/form-data
Parts:
  - file: zip package (required)
  - namespace: target namespace slug (required)
```

Phase-one synchronous response: the server completes upload, validation, storage and persistence synchronously, and returns `200 OK` plus skill_version information.

For a normal CLI upload with scanning enabled, the response status is `SCANNING`; after the scan completes, PUBLIC/NAMESPACE_ONLY enters `PENDING_REVIEW` and PRIVATE enters `UPLOADED`. With scanning disabled for PRIVATE, it returns `UPLOADED` directly.
If the caller holds `SUPER_ADMIN`, it creates a `PUBLISHED` version directly, and distribution is still subject to readiness checks.
The web side keeps the same publish semantics as the CLI, and only the interaction can provide clearer review prompts.

Example direct-publish response of `/api/cli/v1/skills/{namespace}/publish` (the status of a normal upload is returned by the scan and visibility branches above):

```json
{
  "data": {
    "skillId": 456,
    "skillVersionId": 123,
    "version": "1.2.0",
    "status": "PUBLISHED",
    "namespace": "team-name",
    "slug": "my-skill"
  }
}
```

## 2 Promote a Team Skill to the Global Space (Derived Publish)

The original skill's `namespace_id` is not modified directly. Instead, a new skill is created in the global space, with source traceability preserved. The original team skill continues to exist, and the install coordinate `@team/skill` is unaffected.

```
Team space skill (published)
    │
    ▼
① The skill owner or namespace admin submits a "promote to global" request
    │
    ▼
② Create promotion_request (source_skill_id, source_version_id, target_namespace_id, status=PENDING)
    │
    ▼
③ Platform administrator review
   ├── Approved →
   │   ① create a new skill in the global space (source_skill_id = original skill ID)
   │   ② copy the files and metadata of the version for source_version_id to the new skill (strictly use the version specified in the request, not the latest)
   │   ③ new skill.visibility = PUBLIC
   │   ④ promotion_request.target_skill_id = new skill ID, status → APPROVED
   │   ⑤ write the new skill to the search index and synchronously write the audit log
   │   (promotion_request is the single source of truth for the promotion relation; the UI decides "already promoted" by querying this table)
   │
   └── Rejected → record the reason, the original skill is unaffected
```

Later version updates:
- The new skill in the global space has its versions managed independently by its owner
- The original team skill can continue to iterate independently
- The two do not sync versions automatically. The source owner or namespace administrator can select a published version on the team detail page and submit platform promotion review again; after approval, a new version is added to the original global skill without overwriting existing versions
- On first or repeat promotion approval, the display name and summary of the global skill come first from `parsedMetadataJson` (`displayName` / `description`) of the selected source version; when a field is empty, they fall back to the display information of the source skill at review time. A non-empty metadata that fails to parse throws an error and does not fall back silently
- Both the request and the approval check the target identity, the source version state and a global same-number conflict. A global independent upload can be pending at the same time; versions with different numbers are published separately, the later approved one becomes latest, and a request with the same number that passes later fails
- Version numbers are not compared by numeric value; for example, if global is currently v1.3 and the team submits an unused v1.1, it can still be submitted after confirming the prompt, and after approval v1.1 becomes latest while v1.3 is kept in history

Promotion revocation:
- The source owner or namespace administrator submits a revocation request and a platform administrator reviews it; a platform administrator can also execute it directly with an audit trail
- Revocation targets the whole linked global derived skill and does not move the original team skill. After approval, the public cannot access the global detail, search results or download, and the old global coordinate is released; the backend keeps the promotion, revocation and operation audit
- Shared object storage files remain available to the original team skill. Versions created by independent global publication are also deleted with that global skill; files already downloaded to clients cannot be recalled
- Re-promotion requires a new request, review and a same-name conflict check; the old address may already be occupied by another skill

The promotion flow is currently bound strictly to published versions:

- `source_version_id` of the promotion request must belong to the source skill and have status `PUBLISHED`; a historical published version can be selected and is not required to equal `publishedVersion.id` of the projection
- Direct promotion of `ownerPreviewVersion` is not allowed

## 3 Download Flow

```
Download request
    │
    ▼
① Check skill state (ACTIVE) and target version
   - PUBLISHED: must be downloadReady and not yanked
   - UPLOADED/PENDING_REVIEW: only owner or namespace ADMIN/OWNER
    │
    ▼
② Visibility and namespace state check
   - PUBLIC, NAMESPACE_ONLY, PRIVATE, hidden are handled by the corresponding authorization rules
   - do not skip container authorization because the version is readable
    │
    ▼
③ Build the download result: prefer the pre-generated whole package, repackage from readable files when it is missing
    │
    ▼
④ For PUBLISHED, synchronously update the skill and version download counts, then publish SkillDownloadedEvent
   - authorized downloads of unpublished versions do not count as public downloads
    │
    ▼
⑤ The controller returns a presigned redirect or a streaming response
```

The count means the request passed authorization and succeeded in building the download result. It does not prove the client received it completely. A review-bound download is a separate authorization entry and does not count as a public download. The fallback when the bundle is missing filters out single files that do not exist, so "ZIP generated successfully" does not prove a historical package is complete either; integrity assurance needs separate verification.

Download audit is still a business requirement: record the identity of a logged-in user, and the IP / User-Agent and other necessary request information of an anonymous user. The normal Web / CLI download chain checked so far has no corresponding synchronous audit persistence; `SkillDownloadedEvent` carries only the skill and version ID and cannot replace this audit. The covered entries, the recording timing and the failure behavior need separate confirmation and verification, and this documentation alignment does not cancel the requirement.

### download_count Hot Row Optimization Plan

Phase one uses a direct atomic SQL update, which is acceptable. If a hot row bottleneck appears, switch to:
1. Redis `INCR` for real-time counting (key: `skill:downloads:{skillId}`)
2. a scheduled task writes back to PostgreSQL in batches every 5 minutes
3. merge the PostgreSQL stored value + the Redis delta at query time

## 4 Search Flow

```
Search request (keyword, namespaceSlug?, sortBy)
    │
    ▼
① Build SearchQuery
   - anonymous user: visibility is limited to PUBLIC
   - logged-in user: compute the visible scope from namespace membership
    │
    ▼
② SearchQueryService.search(query)
    │
    ▼
③ Return the paginated result (skill summary + namespace information + rating + download count)
```

## 5 Favorites Flow

```
Star/unstar (login required) → check permission → write/delete skill_star
→ asynchronously update skill.star_count (atomic SQL)
```

## 6 Rating Flow

```
Submit rating (score: 1-5) (login required) → check permission → write/update skill_rating
→ asynchronously recompute skill.rating_avg and rating_count (SELECT AVG + Redis distributed lock to prevent duplicate recomputation)
```

A text review reuses the same `skill_rating` record: when a user submits `score + review_text`, the rating is updated synchronously and `SkillRatedEvent` is triggered; deleting a review only clears the text and keeps the star rating. The public list returns only `VISIBLE` reviews; `SKILL_ADMIN` / `SUPER_ADMIN` can hide or restore a review, and the management action is written to the audit log without changing the rating aggregate.

## 7 Asynchronous Events Summary

| Event | Trigger | Consumer |
|------|---------|--------|
| `SkillPublishedEvent` | Paths that produce a published version, such as review approval or direct publish | Search index write |
| `SkillVersionYankedEvent` | Published version withdrawn | Asynchronously rebuild the search document of the skill after commit; no remaining published version does not mean the index row is physically removed, see [Index write timing](./04-search-architecture.md#4-index-write-timing) |
| `SkillStatusChangedEvent` | Archive / unarchive | Archive removes the search document, unarchive rebuilds it; hide/unhide does not use this event |
| `SkillDownloadedEvent` | After a published version download result is built successfully and the synchronous count completes | No production consumer has been found; the download count is completed synchronously by the download service |
| `SkillStarredEvent` | Star/unstar | Star count |
| `SkillRatedEvent` | Rating submitted | Rating recomputation |
| `SkillSuiteReviewSubmittedEvent` | A PUBLIC or NAMESPACE_ONLY suite version enters pending review | After the transaction commits, asynchronously create a `REVIEW` in-app notification; a team space notifies its Owner/Admin, a global space notifies the platform skill administrator, and the notification targets the corresponding review task |
| `ReviewCompletedEvent` | Review completed | Reserved for future notification capability (currently may not be consumed) |
| `SkillPublishedEvent` (promotion path) | First promotion or promotion update approved | Rebuild the search document of the target global skill; it is not a separate `SkillPromotedEvent` |

Phase one uses Spring ApplicationEvent + `@Async`, and it can be replaced by a message queue later.

The suite review submission notification follows the user's "review notification" preference, and no in-app notification is created when that category is off. The notification reads the name and version number from the suite version submitted this time, and a click opens the corresponding task in the unified review center; the review API still checks the permission to open the detail and approve, and receiving a notification does not grant review permission. The notification is a best-effort side effect after submission, does not guarantee redelivery after the process ends, and adds no email delivery.

### Audit Log Write Policy

The audit requirement is synchronous persistence, recorded in the same request as the business operation and not replaced by an asynchronous event. Audit is a hard requirement of an enterprise internal platform; the known implementation gap in the normal Web / CLI download chain is described in Section 3, and this requirement must not be treated as proof that all entries are implemented.

Asynchronous events are used only for scenarios that tolerate delay, such as the search index and counters. If stronger consistency is needed later, introduce the outbox pattern instead of relying on ApplicationEvent + @Async for reliability.

### Asynchronous Event Reliability

Spring ApplicationEvent + @Async risks losing events when a Pod is killed. The following fallback mechanisms are added:

- Search index: check published skills hourly for missing documents and rebuild them; this is a fallback goal still to be implemented. The rebuild interface exists today, but no corresponding scheduled job has been found, so it cannot be treated as an automatic recovery guarantee after event loss
- Counters: a small loss is acceptable; a scheduled task recomputes and corrects them from the `skill_star` / `skill_rating` tables every day in the early morning
- Graceful shutdown: the `@Async` thread pool sets `awaitTerminationSeconds=25`, together with a 30s shutdown timeout

## 8 Distributed Concurrency Safety Measures

| Operation | Concurrency control |
|------|-------------|
| Review approve/reject | Optimistic lock: `UPDATE review_task SET status=? WHERE id=? AND version=?` |
| Version publish | Unique constraint: `(skill_id, version)` |
| Counter update | Atomic SQL: `SET count = count + 1` |
| Rating recomputation | Asynchronous + Redis distributed lock to prevent duplicate recomputation |
| Write idempotency | Redis stores `X-Request-Id`, TTL 24h |

### Idempotency Deduplication

Full idempotency is implemented with the `idempotency_record` table:

- `X-Request-Id` is generated by the client (UUID v4 format)
- When the client does not send it, the server generates one but does not deduplicate

Deduplication flow:
1. Redis `SETNX` key=`idempotent:{requestId}` (fast deduplication cache, TTL=24h)
   - key exists: query the `idempotency_record` table and return the original result
2. key does not exist: insert `idempotency_record` (status=`PROCESSING`)
3. execute the business logic
4. success: update the record to `COMPLETED` and fill `resource_type` + `resource_id` + `response_status_code`
5. failure: update the record to `FAILED`
6. on a repeated request: check the record; COMPLETED returns the original resource ID, PROCESSING returns `409 Conflict`, FAILED allows a retry

Scope: all POST/PUT/DELETE write operations (publish, submit review, create Token, and so on)

Exception recovery strategy:
- The Redis key exists but `idempotency_record` has no record (the process crashed between the two steps): treat it as a dirty state, delete the Redis key, and allow the request to re-enter normally
- `idempotency_record.status = FAILED`: delete the corresponding Redis key and allow the client to retry with the same `request_id`
- `idempotency_record.status = PROCESSING` not updated for more than 5 minutes: treat it as stale, mark it FAILED, delete the Redis key, and allow a retry
