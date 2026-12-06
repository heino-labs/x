# Skill Lifecycle

Date: 2026-10-15
Status: contract reference with documented implementation exception

This file is the unified navigation entry for the Skill lifecycle. Business semantics are maintained together with formal requirements, design, and implementation tests. When you find a conflict, record it explicitly and confirm the expected behavior. Do not let code or an old document decide automatically. See Section 8 for the basis of this alignment. See Section 3.1 for the PRIVATE exception of the raw latest pointer. This page does not define the state model of SuiteVersion.

## 1. Design principles

- The skill lifecycle is no longer modeled as one mixed state machine. It is split into container state, version state, review workflow state, and a visibility overlay.
- The frontend no longer assembles state from `status + hidden + latestVersionStatus + viewingVersionStatus`. It consumes the backend lifecycle projection in a unified way.
- Destructive actions and reversible actions must be separate. `withdraw-review` means only withdrawal of the review submission, not deletion of the version.
- The `latest` contract term can remain externally, but its public distribution semantics must be strictly equivalent to latest published. The current state of the raw persistence field is listed separately.

## 2. State model

### 2.1 Skill container state

- `ACTIVE`
- `ARCHIVED`

Notes:

- `hidden` is an independent governance overlay. It is not part of `Skill.status`.
- `SkillStatus.HIDDEN` is no longer treated as valid lifecycle semantics.

### 2.2 SkillVersion version state

| State | Meaning |
|---|---|
| `DRAFT` | Historical compatibility state. Can be submitted for review or deleted. Not used as the new-creation state for normal uploads. |
| `SCANNING` | Waiting for the current security scan to complete. |
| `SCAN_FAILED` | The scan execution failed. This does not mean a risk was found. |
| `UPLOADED` | Upload retained, waiting for review submission or PRIVATE publish confirmation. Not guaranteed to be scanned. |
| `PENDING_REVIEW` | Submitted for review, waiting for a review decision. |
| `PUBLISHED` | Published. Actual distribution also requires visibility, container state, and installability conditions. |
| `REJECTED` | Version retained after a review rejection. |
| `YANKED` | A version that was published and has now been withdrawn from distribution. |

### 2.3 ReviewTask review workflow state

- `PENDING`
- `APPROVED`
- `REJECTED`

`ReviewTask` only expresses the review process. The frontend no longer uses it as the display state source.

## 3. Core semantics

### 3.1 Latest

- Public `latest`, search, compatibility endpoints, and default public distribution must resolve to a published version. Do not treat unpublished content as public latest.
- On review approval and automatic publication, `Skill.latestVersionId` points to the published version. It can be empty when there is no published version.
- **Known implementation exception:** A PRIVATE upload or re-upload points the raw `latestVersionId` to the new `UPLOADED` version. After scanning is enabled, that version can be in `SCANNING`. The publication tests explicitly cover this pointer update. Do not use this field alone as proof of publication.
- The detail and owner summary projections check whether the pointer target is `PUBLISHED`. If not, they look up a published version. The batch public summary only checks whether the raw pointer target is installable and does not perform this fallback. Do not assume that every read model fixes the pointer in the same way. The `latest` label and its consumers also must not use the raw pointer unconditionally.
- Whether to also unify the PRIVATE persistence pointer to point only to published versions needs a separate design and a check of consumers, historical data, and tests. This change only records the exception. It does not change this behavior and does not relax the public published constraint.

### 3.2 Lifecycle Projection

Read models such as the detail page, My Skills, My Favorites, and search all use the following projection:

- `headlineVersion`: the default main display candidate of the projection. The frontend can choose display content by selected version or management preview. Not every page is guaranteed to show this field directly.
- `publishedVersion`: the latest published version
- `ownerPreviewVersion`: a new unpublished working version visible to an authorized manager (excludes `PUBLISHED` / `YANKED`, and is newer than an existing published version)
- `resolutionMode`: `PUBLISHED` / `OWNER_PREVIEW` / `NONE`

Constraints:

- Default public display, installation, and search use the latest published version as the candidate. An explicit version or a custom label can point to another `PUBLISHED` version. It must still pass entry authorization and readiness checks.
- The owner detail page allows `headlineVersion = ownerPreviewVersion` only when no `publishedVersion` exists.
- Compat latest reads the raw pointer `skill.latest_version_id` directly (`CompatSkillLookupService.findLatestVersion`, not forced to equal a published version). Default public download uses latest published semantics. Promotion can choose any `PUBLISHED` version of the source skill and does not require it to equal `publishedVersion`. See Section 3.1 for the differences between the raw pointer and each entry resolution.
- Authorized preview download by a manager differs from public distribution. An owner or namespace ADMIN/OWNER can download `UPLOADED` / `PENDING_REVIEW`. The current owner can also download their own `DRAFT` / `REJECTED` under control (in TEAM spaces, only while still a member). It must still pass Skill visibility, file readiness, and other security checks. This does not allow `SCANNING` / `SCAN_FAILED` / `YANKED` or public distribution of unpublished versions. Regular `downloadLatest` also reads the raw pointer and then uses the same version authorization judgment. Therefore, under the PRIVATE pointer exception, the default download is not necessarily a published version. This behavior does not grant public access.
- Installability of a published version also requires `downloadReady=true` and `yankedAt=null`. Download requires the container to be `ACTIVE`. Readable metadata does not mean the file is downloadable.

## 4. Actual code flow

### 4.1 First upload

| Upload path | Scan and subsequent state | Review task / latest |
|---|---|---|
| Normal `PUBLIC` / `NAMESPACE_ONLY` | Requires scanning to be enabled. Creates a pending-review version, triggers a scan into `SCANNING`, and returns to `PENDING_REVIEW` after the current scan completes. | Creates a `PENDING` review task. Does not move the published pointer. |
| Normal `PRIVATE` | With scanning enabled, `SCANNING -> UPLOADED`. Without scanning, directly `UPLOADED`. | Does not automatically create a review task. See 3.1 for the raw pointer exception. |
| Privileged automatic publication | Directly `PUBLISHED`. With scanning enabled, it still scans but does not drop to `SCANNING`. | Does not create a review task. Updates the published pointer. |

- A scan execution failure can lead to `SCAN_FAILED`. Scan completion does not mean there is no risk. Risk detection, warning acknowledgment, and review gates are independent checks. An expired scan result cannot complete a new scan.
- `submit-review` accepts `UPLOADED` (compatible with historical `DRAFT`), sets it to `PENDING_REVIEW`, creates a review task, and saves the requested target visibility.
- `confirm-publish` applies only to `UPLOADED` (compatible with `DRAFT`) of a PRIVATE Skill. It changes the version to `PUBLISHED`, updates the publish time and latest, emits a publish event, and does not trigger a new scan.

### 4.2 Review approval

- `PENDING_REVIEW -> PUBLISHED`
- The review task is marked `APPROVED`
- `Skill.latestVersionId` points to that version
- The review task records the structured decision method `decision_method`. A manual review is `HUMAN` and records the actual reviewer. Automatic publication in a team is `SYSTEM_AUTOMATIC`, records the `decision_scan_task_id` it is based on, and has an empty `reviewed_by`.
- Automatic publication in a team: Only the first release of a normal `NAMESPACE_ONLY` skill and updates within the same visibility scope record the member's current authorization identifier (`auto_publication_grant_id`) at submission. When the current scan round completes as `SAFE` and the authorization identifier still equals the member's current valid authorization, the system runs the same transition from this section. If eligibility is lost, the task irreversibly moves to normal review (`auto_publication_cancelled`) and sends a pending-review notification only once (`manual_review_notified`). It does not reuse the privileged direct-publish branch of 4.1. It does not publish before the scan ends. See the [guide](./skillhub/guide/team-auto-publication.md) for details.
- Skill display metadata is refreshed from the published version. The summary uses the effective `short-description` of that version (custom override first, then the in-package value, then fall back to `description`). `overview` is shown only in the selected version detail. A custom inheritance at submission is frozen in the version snapshot and does not change with other version publications during review.

### 4.3 Review rejection

- `PENDING_REVIEW -> REJECTED`
- The review task is marked `REJECTED`
- The version is retained and can be deleted later

### 4.4 Withdraw review

- The unified meaning of `withdraw-review` is `PENDING_REVIEW -> UPLOADED`
- It also deletes the associated `PENDING review_task`
- This operation is reversible and non-destructive
- The current code allows only the submitter to withdraw

### 4.5 Re-upload a new version

- If an old `PENDING_REVIEW` version is found, the old version is first automatically withdrawn to `UPLOADED`
- Then a new version is created according to visibility and automatic publication conditions, following the matching path in 4.1
- Automatic withdrawal and manual withdrawal of a normal interactive upload keep the same target state. Bundle publication forbids automatic withdrawal. If a pending-review version exists, it should block and the user must handle it first

### 4.6 Re-release of a published version

- Rerelease is currently, in essence, a copy of a published version that goes through the publish flow again
- The entry first checks lifecycle management permission. It requires the source version to be `PUBLISHED` and the target version number to be unused. Internally it passes an empty platform role set and `forceAutoPublish=false`, so it does not reuse platform privileged direct publish
- The new version enters the upload, scan, or pending-review path in 4.1 according to the visibility and scan configuration of the original skill. Bypassing a duplicate membership check internally does not mean bypassing review
- This capability copies content and publishes it again. It is not a lifecycle display state

### 4.7 Hide / restore / archive / withdraw a published version

- Hide: sets `hidden=true` and records governance information. Does not change the version state. Does not erase owner / namespace manager access permission
- Restore: sets `hidden=false` and updates governance information
- Archive: `Skill.status = ARCHIVED`. Retains the record and forbids download. Public metadata may still be readable
- Unarchive: `Skill.status = ACTIVE`
- Yank: `PUBLISHED -> YANKED`. Records the withdrawer, time, and reason, and sets `downloadReady=false`. There is no corresponding restore-publish operation

### 4.8 Pointer correction after yank

- When a published version is yanked and it matches the current `latestVersionId`, the latest published pointer must be recomputed and the display name and summary restored from the metadata of the fallback version
- If another `PUBLISHED` version exists, point to the newest one
- If no `PUBLISHED` version remains, set `latestVersionId = null`

### 4.9 Independently adjust the visibility scope of a published skill

The visibility scope belongs to the Skill container. It does not need a new SkillVersion. Narrowing takes effect immediately. Widening creates a `SKILL_METADATA` scope request and is mutually exclusive with content pending review. The original scope, target scope, and published version snapshot are saved in the ReviewTask, and the scope updates only after approval. An old approval cannot override a new version. For an unscanned published package, reuse the existing bundle scan, keep it `PUBLISHED`, and bind the request to the scan taskId. Do not approve if it does not pass. The avatar reuses the same review request for the target audience. Scope events refresh search only and do not send a "new content version published" notification. See [guide](./skill-visibility.md) for operations and endpoints.

### 4.10 Responsibility transfer after a member leaves

- Within the transaction that removes a member, do only three things: delete the member, invalidate their pending handover requests in that namespace, and register conversion items according to responsibility. Registration is a single `INSERT ... SELECT` and does not load Skills one by one, so removal does not grow without bound with the number of skills (REQ-DEP-02, REQ-DEP-08).
- A registered Skill loses that user's internal access at transaction commit. Public published content stays public (REQ-DEP-01).
- Conversion runs in a background batch task after commit: lock and read the Skill, and compare the `ownership_revision` from registration. If they match, convert the user-owned skill to namespace-owned with no maintainer, or clear the maintainer. If they do not match, mark `SKIPPED_CHANGED` and do not touch the new responsible person (REQ-DEP-09).
- An unprocessed conversion item keeps limiting the registered responsible person until `ownership_revision` changes. Rejoining the namespace alone does not lift the restriction. A later valid handover or governance assignment advances the revision, which ends the restriction and grants new responsibility (REQ-DEP-09).
- The "Responsibility conversion progress" on the namespace members page lists unfinished removal events and the number of pending items for each event. When all conversion items of an event reach a terminal state, it is automatically marked `COMPLETED` and no longer appears in the list (REQ-DEP-09).
- The switch `SKILLHUB_OWNERSHIP_CONVERSION_ENABLED` is off by default. When off, it only registers and does not convert, but the restriction still applies. The switch is separate from `SKILLHUB_HANDOVER_ENABLED`, so you can observe the registration volume first.
- The My Skills list also applies the same restriction (`OWNER_RETAINS_ACCESS`) in SQL and does not run an extra query for each card. Therefore a user who rejoins does not see still-registered skills in the list.
- Upgrade does not convert historical data: a historical Skill whose owner is no longer a member stays user-owned and appears in the "Responsibility pending" list of namespace management. An OWNER/ADMIN or SUPER_ADMIN handles it explicitly and leaves an audit trail (REQ-DEP-05).

## 5. External contract constraints

### 5.1 Public / Search / Compat

- The external contract can continue to expose concepts such as `latestVersion`, `latest`, and default download
- But they must all strictly mean "latest published version"
- The compat layer implementation must map from `publishedVersion` of the unified lifecycle projection. It must not derive a "current version" on its own

### 5.2 Frontend

- Page state display uses the projection in a unified way
- Do not add new dependencies on old compatibility fields
- `hidden` is displayed only as a governance marker and does not take part in version state assembly

### 5.3 Promotion update and revocation

- Promotion requires the selected version to belong to a team source Skill and to be `PUBLISHED`. A historical version can be selected, and it then enters platform promotion review separately. A later update to the same global Skill adds an immutable published version to it.
- Both the first promotion and later promotions read the display name and summary from the `parsedMetadataJson` of the selected source version first. Only when a field is empty do they fall back to the source Skill display information at review time. If a field is non-empty but parsing fails, throw an error.
- A global Skill can also be uploaded and reviewed independently. A promotion update and an independent upload that use the same version number cannot override each other. Versions with different numbers are published separately, and latest points to the last version that passed review, not to the highest version string.
- Revoking a promotion differs from archiving or hiding. After platform review approval, it removes the public entry and record of the global derived Skill, keeps the source team Skill, the promotion and revocation audit, and protects the shared object storage files. A new promotion forms a new global Skill ID.

### 5.4 How to delete a promoted skill

A team skill and the global skill created by promotion are two linked records. Withdrawing only a pending-review version, cancelling an update, or withdrawing an unapproved request **does not delete the already published global skill and does not remove the link from the first promotion**.

If a delete prompt says you must first revoke the global publication (an old version says "the promoted skill must be deleted through the review revocation process"), do the following in order:

1. Open the **source team skill detail page**, choose "Request global publication revocation" in the promotion area, fill in the reason, and submit.
2. A platform administrator reviews it in the revocation requests of promotion management. While the request is pending or rejected, the global skill still exists, and neither skill can bypass this process for a direct delete. An administrator with the relevant platform governance permission can also revoke directly on the source detail page.
3. After revocation approval, the global skill and its address are deleted automatically. The source team skill and versions are retained. If you also want to delete the source, the skill owner or a super administrator performs a permanent delete of the source skill.

At revocation, existing global update requests become invalid and cannot be published to that record after the global record is deleted. Promotion revocation keeps the promotion, revocation, and deletion audit. A later permanent delete of the source skill still cleans up its business records through the existing physical delete flow, and the operation audit is still retained. Do not bypass revocation review by manually clearing the source link field.

## 6. Permission boundaries

### Current owner after removal from TEAM membership

A current skill owner who is no longer a TEAM member can no longer read the internal content of that skill as an owner (PRIVATE / NAMESPACE_ONLY content, unpublished versions, drafts, protected files) and cannot perform the following write operations. Public published content is read by normal user rules. On denial, the prompt says that access ended when the user left the space. A presigned download link issued before removal can still work within its validity period (skill package download is fixed at 10 minutes), and a downloaded file cannot be recalled. Member removal does not delete the skill, does not migrate the address, does not change the owner, and does not automatically withdraw pending-review requests. Existing reviewers continue by the original security and review rules. If the user rejoins and the account is normal and ownership is unchanged, the original maintenance permission is restored.

This rule tightens only the membership boundary of a normal owner. The existing independent permissions of a space / platform administrator are unchanged. The existing rules of other spaces and GLOBAL are unchanged. Account deactivation is still rejected by the original authentication mechanism and cannot be bypassed by owner matching. The owner write permissions in the following rows all assume this membership boundary and do not affect the independent administrator path.

### Operation boundaries

- `withdraw-review`: only the submitter
- Delete version: owner or namespace ADMIN/OWNER, limited to `DRAFT` / `REJECTED` / `SCAN_FAILED` / `UPLOADED`, and forbidden for the last version. After the database delete commits, clean up object storage; on failure, call the compensation entry. This is not an atomic delete across stores; see [object storage write policy](./05-business-flows.md#对象存储写入策略) for the verification limits of compensation persistence
- Archive / unarchive: owner or namespace ADMIN/OWNER
- Hide / restore skill: platform skill governance permission
- Yank: owner or namespace ADMIN/OWNER can use the normal governance entry; the platform governance entry also checks platform permission
- Submit review: owner or namespace ADMIN/OWNER; PRIVATE publish confirmation also supports the SUPER_ADMIN path that passes a platform role
- Read: the visibility check distinguishes PUBLIC, NAMESPACE_ONLY, PRIVATE, and hidden. When there is no latest pointer and it is not hidden, a normal namespace management role does not automatically get read permission, but the owner can read. The check entry that accepts a platform role also supports SUPER_ADMIN, which does not mean every service call passes that role
- Write authorization and read authorization are checked separately. Do not infer from a management identity that every unpublished skill is readable

## 7. Current final constraints

### Additional limits for Token calls

API Token permission is the intersection of account / space permission, Token capability, resource state, and governance rules.
read + submit can upload PRIVATE candidates, submit for review, and query status, but cannot confirm publication, manage, or delete.
Confirming PRIVATE publication requires publish-private. Changing the visibility of an existing skill (including a combined upload operation) requires manage, and is rejected before any version or skill write. PRIVATE rerelease stays `UPLOADED` and does not publish directly because of administrator identity.
A SUPER_ADMIN Token upload does not trigger automatic publication. The old publish alias can confirm explicitly. Direct session publish is unchanged.
See the [authentication document](./03-authentication-design.md#51-token-能力上限与兼容) for the full scope names and compatibility policy.

Bundle operations persist the initiator and a capability snapshot. Resume / retry does not inherit permission from the worker or the current caller.
When a historical snapshot is empty and there is no reliable evidence of the original operation authorization, PRIVATE confirmation stays `BLOCKED_RETRYABLE` and explains that the source is unknown. Create a new operation with explicit authorization. Do not complete an old snapshot by retrying with elevated permission.

- The single canonical entry for one skill lifecycle is this file
- Other documents such as `02-domain-model`, `05-business-flows`, `06-api-design`, `08-frontend-architecture` must stay consistent with this file
- For a lifecycle behavior change, first confirm the formal requirement and acceptance, then update the implementation, tests, and this document together. Do not silently decide a new business rule in the name of document alignment

## 8. Basis and verification anchors

- Formal semantics: [Bundle publishing spec](../openspec/changes/add-suite-bundle-publishing/specs/suite-bundle-publishing/spec.md). Bundle does not auto-withdraw, and SuiteVersion uses an independent model.
- Promotion display information: The [version display name spec](../openspec/changes/refine-display-name-publishing/specs/skill-display-name/spec.md) requires the title and summary to match the selected version snapshot, and replaces the description in the old promotion plan that read the current display information of the source Skill. [PromotionService](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/review/PromotionService.java) keeps the compatibility fallback for empty metadata.
- Upload and PRIVATE pointer: [SkillPublishService](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillPublishService.java), [publish tests](../server/skillhub-domain/src/test/java/com/iflytek/skillhub/domain/skill/service/SkillPublishServiceTest.java).
- Scan: [SecurityScanService](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/security/SecurityScanService.java), [scan tests](../server/skillhub-domain/src/test/java/com/iflytek/skillhub/domain/security/SecurityScanServiceTest.java).
- Submit review / PRIVATE confirmation: [SkillReviewSubmitService](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillReviewSubmitService.java), [submit and confirm tests](../server/skillhub-domain/src/test/java/com/iflytek/skillhub/domain/skill/service/SkillReviewSubmitServiceTest.java).
- Withdraw / delete / yank: [SkillGovernanceService](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillGovernanceService.java), [governance tests](../server/skillhub-domain/src/test/java/com/iflytek/skillhub/domain/skill/service/SkillGovernanceServiceTest.java).
- Read model and distribution: [SkillLifecycleProjectionService](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillLifecycleProjectionService.java), [VisibilityChecker](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/VisibilityChecker.java), [download tests](../server/skillhub-domain/src/test/java/com/iflytek/skillhub/domain/skill/service/SkillDownloadServiceTest.java), [visibility tests](../server/skillhub-domain/src/test/java/com/iflytek/skillhub/domain/skill/VisibilityCheckerTest.java).

These anchors are used to check specific behavior. They do not mean all state combinations are covered, and they do not equal real deployment or object storage acceptance.
