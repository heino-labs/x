# GitHub sync internal interface description

> **Purpose: current Java–Go internal protocol description.** Java has implemented typed `claim`, `renew`, temporary issue of system credentials and quota/authentication-failure/rate-limit reports for the current lease, discovery candidate batch receipt and settlement, repository task scheduling for candidates and registered sources, repository `HEAD_ONLY` / `FULL` settlement, classified `fail` with controlled diagnostic codes, per-package admission, upload authorization, ingestion reports, background archive validation, and the persistent handoff of validated packages to sync Skill versions and independent review tasks; Go has implemented resident dual worker pools, a discovery executor, selective package acquisition and a repository task handler, and is connected to an optional Compose deployment entry. A rule preview creates no source or pending item; see the [verification notes](../../openspec/changes/add-github-skill-sync/verification.md) for the concrete integration acceptance entry and boundary. `fail` can report the system credential quota and a controlled diagnostic code together within a valid lease; it does not persist raw exception text. The [OpenAPI YAML](github-sync-internal.openapi.yaml) in the same directory is the target contract of the interface; the [OpenSpec change](../../openspec/changes/add-github-skill-sync/README.md) is the authority for product behavior, source ownership and review rules. This document explains the flow and does not establish a second protocol.

## 1. Call boundary

- **Call direction:** Go sends requests to Java. Java saves configuration, persisted tasks, leases, path results, package ingestion and review state; Go does not connect to the Java database or Redis, and does not call the ordinary user publication interface.
- **Base path:** `/internal/github-sync/v1`. It is for internal network access only, is not exposed as a browser-facing public API, and is not added to the Web SDK.
- **Authentication:** All interfaces use the independent service identity `Authorization: Bearer <service-secret>`. A browser session, an ordinary user/API token and a GitHub token cannot replace the service identity. A local streaming upload must also provide `X-Upload-Ticket`.
- **Current Java configuration:** `SKILLHUB_GITHUB_SYNC_SERVICE_TOKENS` accepts comma-separated old and new service keys, each at least 32 characters; without configuration the internal interfaces reject all requests. The initial value of `SKILLHUB_GITHUB_SYNC_LEASE_DURATION` is `PT5M`, and it must be calibrated in small-scale integration.
- **Upload authorization:** `SKILLHUB_GITHUB_SYNC_UPLOAD_TICKET_TTL` defaults to `PT5M`, maximum one hour; the staging PUT to S3/MinIO is signed preferentially with `SKILLHUB_STORAGE_S3_ENDPOINT`, public GET continues to use `SKILLHUB_STORAGE_S3_PUBLIC_ENDPOINT`, and local storage uses a Java same-origin relative path and an independent upload ticket. The deployer must explicitly allow the Go S3 target host. Before a report, Java checks that the object exists and its actual size; the ingestion workflow validates SHA-256 and the package content later.
- **Staging cleanup:** `SKILLHUB_GITHUB_SYNC_SIGNED_UPLOAD_CLEANUP_GRACE` defaults to `PT1H`, and `SKILLHUB_GITHUB_SYNC_UPLOAD_CLEANUP_INTERVAL_MS` defaults to `300000`. An expired upload that ingestion did not accept, and an object whose version copy completed, that had no change, or whose validation failed terminally, can be cleaned; the S3 ticket must first pass the grace period, and a failed deletion keeps the claim state for a later retry. An object still under validation, waiting for version binding, or blocked by a conflict is not cleaned by a fixed TTL.
- **Package limit change:** On a per-package report, Java checks the persisted idempotent result of an accepted package first, and then rechecks an unaccepted ticket and the actual object size against the current package limit. When the limit is lowered after ticket issue or the actual S3/MinIO object is over the limit, it reports `TOO_LARGE`; it tries to delete the object only after a ticket successfully changes from never-received to failed, to avoid a concurrent report deleting an accepted package. The staging cleanup task compensates for a failed deletion, and a locally uploaded object can also enter compensating cleanup immediately.
- **Background validation:** `SKILLHUB_GITHUB_SYNC_INGESTION_VALIDATION_LEASE` defaults to `PT30M`, and `SKILLHUB_GITHUB_SYNC_INGESTION_VALIDATION_INTERVAL_MS` defaults to `5000`. Java claims a single package from `RECEIVED`, rechecks the archive size, SHA-256, ZIP symbolic links and entry boundaries, and reuses the existing Skill package validator; on success it marks `VALIDATED`, without creating a version or review target. A failure keeps the error code, and the cleanup task handles unaccepted or definitely failed objects by status.
- **Background publication handoff:** `SKILLHUB_GITHUB_SYNC_PUBLICATION_LEASE` defaults to `PT4H`, and `SKILLHUB_GITHUB_SYNC_PUBLICATION_INTERVAL_MS` defaults to `5000`. Java independently claims a `VALIDATED` package, locks the ingestion record and rechecks the archive and content fingerprint; identical content becomes `NO_CHANGE`, and new content creates the Skill version, source path binding and `GITHUB_SYNC` review task in the same database transaction, then becomes `READY_FOR_REVIEW`. After the review is approved, rejected or superseded by a newer target, the ingestion state settles; nothing is published publicly before review. The archive is handled in a restricted temporary directory, and real capacity and object storage behavior still need integration testing.
- **License evidence:** Go selects LICENSE, LICENCE, COPYING, NOTICE, COPYRIGHT and common suffix files from the repository root using the Tree metadata of the fixed commit, at most 16; a single file is at most 64 KiB and the total preview content is at most 256 KiB. A file over the preview limit still records its Git blob digest and size and is not downloaded fully. Go passes the evidence in the ZIP with the `__skillhub_sync_evidence__.json` manifest and the `__skillhub_sync_evidence__/` file area; Java rechecks the size and the Git blob digest of the carried files, includes the repository root evidence in the formal content fingerprint and saves a separate evidence snapshot. These internal entries do not enter the Skill installation package. Missing or unpreviewable license information stays as a review warning; currently no SPDX license is determined automatically and nothing is approved automatically.
- **Repository check cycle:** The initial value of `SKILLHUB_GITHUB_SYNC_REPOSITORY_CHECK_INTERVAL` is `PT24H`, and it is used only as a compatibility fallback while the backend has not saved a repository target cycle. A platform admin configures the category target cycles for repository update, curated user or organization, and broad search through `/api/v1/admin/github-sync/schedule-policy`; after a `HEAD_ONLY` or full repository task completes, Java sets the next check time of the source from the current backend value.
- **Candidate ignore:** A repository task snapshot of a registered source carries `ignorePatterns`; on the tree of the fixed commit, Go filters only candidate Skill roots and does not delete ordinary files inside a parent package. Java rechecks the current source rules: new package admission returns `PATH_IGNORED`, and a received package becomes an ignored terminal state before ingestion or publication. After a rule change, an old task cannot advance the full-processing checkpoint of the source; published content is not withdrawn automatically.
- **Schedule cycles:** `SKILLHUB_GITHUB_SYNC_DISCOVERY_SCHEDULER_INTERVAL_MS`, `SKILLHUB_GITHUB_SYNC_CANDIDATE_SCHEDULER_INTERVAL_MS` and `SKILLHUB_GITHUB_SYNC_SOURCE_SCHEDULER_INTERVAL_MS` all have an initial value of `60000`. Queued batches of registered sources select due sources by namespace in turn, repository task claims prioritize registered sources, and consider the last successful claim time of each namespace to avoid one namespace holding the claim slots continuously; candidate sources still prioritize curated users over search candidates. Java starts new candidate tree checks only when a watermark is configured and the value is below the recovery boundary; registered sources switch to `HEAD_ONLY` by their due plan during backpressure. The full-processing checkpoint of a repository waits for the full task and its related package validation to end, and does not advance early with a single package report.
- **Repository rename and transfer:** For a repository metadata request, Go follows only a limited number of redirects within `https://api.github.com`, checks the stable repository ID after the response, and then calls `repository-metadata` with the current task lease. Java checks the ID again and updates the source or candidate coordinate and the task snapshot; later HEAD, tree and package acquisition use the new coordinate returned by GitHub, and marketplace links prefer the current coordinate of the source. A cross-host redirect does not carry the system credential to the next request. When an old name is used by another repository, the ID mismatch blocks processing; after the redirect of the old address fails, the current design cannot find the new address from the old coordinate alone, and a later discovery that hits the same ID or an admin must handle it. The redirect handling follows the [GitHub REST API best practices](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#follow-redirects); GitHub also states that [an old address after a transfer can be reused and lose the redirect](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository).
- **History cleanup:** `SKILLHUB_GITHUB_SYNC_COMPLETED_DETAIL_RETENTION` defaults to `P90D`, and `SKILLHUB_GITHUB_SYNC_HISTORY_CLEANUP_INTERVAL_MS` defaults to `3600000`. Each scheduler round cleans a limited number of completed discovery tasks and empty runs that have no recovery reference; candidate entry ownership is saved independently, so curated priority and source ownership are not lost by task cleanup. A completed repository task shrinks its snapshot and checkpoint after all package ingestions have settled and it no longer supports candidate recovery; per-path details superseded by a newer result are deleted, and the latest path state still needed by the source is kept. The repository task/run ID continues to support published versions and review traceability, and an expired run no longer appears in the backend run list. Unfinished tasks, pending or conflicted items and their recovery data are not cleaned by the retention period; the deployment environment manages container logs.
- **Per-package continuation:** `acceptedPaths` in the repository task claim response comes from packages already received persistently by Java under the same task and fixed commit; Go skips these paths even if the checkpoint is not yet submitted. `retryPaths` marks failed paths that must be retried even if they are before the checkpoint. Java computes both from the persisted per-path state, not from Go local files. Two independent Go HTTP client processes verified that a received package is not uploaded again; the actual repository worker then verified failed-path revisit, Java persistent `retryAt`, due reclaim and terminal settlement with a controlled GitHub Tree across processes. Both chains passed in local and MinIO modes; a controlled fixture still replaces the GitHub Tree network request.
- **Request correlation:** Each call carries an independent `X-Request-Id`; it is only for log correlation and cannot serve as an idempotency key. The HTTP client from Go to Java should be separate from the GitHub outbound proxy client.
- **Protocol version:** The path major version is `v1`, and the `claim` request also sends `protocolMajor: 1`. An incompatible major version returns `426 PROTOCOL_UNSUPPORTED`; a compatible optional field addition must not change the meaning of an existing state.
- **Sensitive data:** The optional public-read GitHub token, lease token and upload URL/ticket in the `claim` response are used only during execution and must not enter a persisted task, log, exception, metric label or repository URL. The service identity and the GitHub credential are two independent secrets.

The IDs, SHAs, paths and placeholders in the examples below show only the format. They do not represent existing environment data or a directly callable service.

## 2. Call sequence of one task

```mermaid
sequenceDiagram
    participant Go as Go collection service
    participant Java as HT PLUS Java
    participant Stage as Temporary object storage
    Go->>Java: POST /tasks/claim
    Java-->>Go: 200 task snapshot + current lease / 204 no task
    loop Task still running
        Go->>Java: POST /tasks/{id}/renew
        Java-->>Go: New leaseExpiresAt
    end
    alt Discovery task
        Go->>Java: POST /tasks/{id}/discovered-repositories
        Java-->>Go: 202 candidates and cursor persisted
    else Repository FULL task
        Go->>Java: POST /tasks/{id}/package-admissions (before each new package download)
        Java-->>Go: 200 admission ID / 409 backlog pause
        alt Admitted
            Go->>Java: POST /tasks/{id}/upload-authorizations (per package)
            Java-->>Go: Temporary object upload authorization
            Go->>Stage: PUT a single Skill package
            Go->>Java: POST /tasks/{id}/packages/report (per package)
            Java-->>Go: 202 ingestion record persisted
        else Backlog pause
            Note over Go,Java: Save path progress, do not start the next package download
        end
    else Repository HEAD_ONLY task
        Note over Go,Java: Observe the current commit only, upload no package
    end
    Go->>Java: POST /tasks/{id}/complete or /fail
    Java-->>Go: Task collection state persisted
    Note over Java: Background separately validates, scans and creates a pending target; publication only after manual review
```

`claim` and `renew` establish the current lease generation. The Go discovery pool and repository pool claim separately by `kind`; upload authorization, batch report, per-package report and task settlement happen only while the lease is valid, and must stop after expiry and wait for a Java reassignment. Discovery tasks and repository tasks share interfaces, but the task type determines `discovery`, `repository` and `mode`. `fixedCommitSha` can be empty at the first repository claim, and Go fixes the commit of this round; on continuation Java sends the original fixed commit, `pathCheckpoint`, `incompleteSubtrees`, `retryPaths` and `acceptedPaths`.

A discovery batch must carry `previousCheckpoint` and a new `checkpoint`. The previous value of the first batch is `null`; Java atomically saves candidates, task hits and the new cursor within a valid lease, and a replay of the same batch is not counted twice. `candidateBudget` in the task snapshot limits the new hints of the current lease; Java also uses `candidatePendingLimit` in the admin policy to limit the total queued or validating candidates in the namespace. It rejects the whole batch when the previous cursor is expired, the content of the same cursor conflicts, or either budget is exceeded, and a search hit is never treated directly as a formal source. On reclaim, Java overwrites the original snapshot `discovery.checkpoint` with the persisted cursor; it does not expand without limit before unchecked candidates are consumed.

A discovery task must reference the last confirmed `discoveryCheckpoint` when it calls `complete`. Complete coverage returns `ACQUISITION_COMPLETE`; when pages remain unchecked or a window must be deferred, it uses `INCOMPLETE` with a future `retryAt`, and the task enters `RETRY_WAIT`. This settles only search collection and does not mean that a candidate repository is validated or a Skill is published.

`SEARCH_PREVIEW` is an independent task snapshot of the discovery pool. Go queries at most the first GitHub search page for each structured condition and returns, through `POST /tasks/{taskId}/preview-results`, the total estimate of each condition, the incomplete/1,000 limit signal and at most five public repository samples; Java atomically writes the task snapshot and settles it within a valid lease. A preview does not call the discovery candidate batch interface and creates no candidate, source, package or pending Skill. The Java→Go→Java two-condition completion and second-condition rate-limit scenario were integrated with controlled search pages: on rate limiting only the future retry time is saved, and no partial preview result is left. Different conditions can hit the same repository, so hit counts cannot be added directly; metadata search can also miss matches.

`CURATED_REPOSITORY` tasks carry a fixed `owner` and `repositoryName`. Go resolves the repository ID through the public GitHub API and reports at most one repository; Java fixes the first resolved ID to the curated entry and registers the platform source directly. If a later task resolves a different ID, Java rejects the batch. A source configured explicitly in this way does not wait for Skill candidate validation; the backlog watermark still controls later package admission.

`discovery.criteria.selectors` of `SEARCH_RULE` is a fixed rule version: each item is `KEYWORD` or `TOPIC`, marked `CORE` or `EXTENSION`; `searchWindow` fixes the incremental or full recheck time range of this round. `KEYWORD` searches only repository names, descriptions and topics, and `TOPIC` restricts the topic; each item is queried separately and merged by repository ID. Go accepts no raw GitHub query syntax and does not search README or code; paging, the GitHub 1,000-result limit per query and `incomplete_results` must be included in the checkpoint and incomplete-result handling. [GitHub repository search syntax](https://docs.github.com/en/search-github/searching-on-github/searching-for-repositories), [REST search limits](https://docs.github.com/en/rest/search/search).

During a high watermark, a discovery task can still report de-duplicated repository hints and the cursor within the GitHub quota and `candidateBudget`; Java does not convert these hints into validated sources or schedule new candidate repository tree checks for now. When the budget is full, it saves the cursor and defers. Registered repositories run only `HEAD_ONLY`; Go does not claim new `FULL` tasks, and a claimed `FULL` task must request admission again before the next package. After recovery to a low watermark, Java rechecks the current upstream state of candidate repositories and sources and then schedules package collection.

## 3. Interface overview

All paths below are relative to `/internal/github-sync/v1`. Every request needs the service identity and `X-Request-Id`; `{taskId}` and `{uploadId}` are defined as UUID in the YAML.

| Method and path | Go submits | Java success confirmation | Main boundary |
| --- | --- | --- | --- |
| `POST /tasks/claim` | `workerId`, `protocolMajor`, `kind` | `200 ClaimedTask`; `204` when no task | Java claims atomically by discovery/repository type and returns the task snapshot, lease and optional temporary GitHub credential. |
| `POST /tasks/{taskId}/renew` | `lease` (generation, token) | `200 leaseExpiresAt` | Only the current generation can renew; an old lease gets `409`. |
| `POST /tasks/{taskId}/preview-results` | Current `lease`, hit estimate and samples of each condition | `200 ACQUISITION_COMPLETE` | Only a preview task is allowed; it writes no discovery candidate. |
| `POST /tasks/{taskId}/credential-status` | Current lease, credential ID, `OBSERVED`, `AUTH_INVALID` or `RATE_LIMITED`; `OBSERVED` must carry quota, and `RATE_LIMITED` must carry `retryAt` | `204` | Only the credential bound at claim of this lease can be updated; authentication failure and rate limiting are handled separately, and an old token cannot damage an already replaced new token. |
| `POST /tasks/{taskId}/discovered-repositories` | Current lease, public repository candidate batch, continuation `checkpoint`, deferral statistics | `202`, batch and cursor persisted | Only discovery tasks use it; a search hit is not a formal source, and even less a published Skill. |
| `POST /tasks/{taskId}/package-admissions` | Current lease, fixed commit, Skill path | `200 admissionId`; `409 BACKPRESSURE_ACTIVE` at a high watermark | Only repository `FULL` tasks use it; Go requests before it gets file content, and Java reserves capacity atomically. |
| `POST /tasks/{taskId}/upload-authorizations` | Current lease, `admissionId`, fixed commit, Skill path, package size and SHA-256 | `200 UploadAuthorization` | Only repository `FULL` tasks use it; the authorization binds the admitted package and the temporary object. |
| `PUT /uploads/{uploadId}/content` | Binary package, upload ticket | `204`, local temporary object written | Only `LOCAL_STREAM` mode uses it; a hard size limit applies at receipt. |
| `POST /tasks/{taskId}/packages/report` | Current lease, `admissionId`, fixed commit, Skill path, upload ID, package size and SHA-256; optional `sourceTag` | `202 ingestionId`, `RECEIVED` | Java received and persisted the ingestion record; the admission placeholder becomes an unresolved ingestion item, which does not mean content validation, review or publication succeeded. `sourceTag` is saved only when the ingestion record is created, an invalid value is recorded as unknown and does not affect receipt. |
| `POST /tasks/{taskId}/complete` | Lease, coverage, per-path result, observed commit, optional quota/retry time | `200`, Java authoritative task state | The checkpoint advance rules differ for `COMPLETE`, `INCOMPLETE` and `HEAD_ONLY`. |
| `POST /tasks/{taskId}/fail` | Lease, classified reason, optional `retryAt`, quota and controlled diagnostic code | `200`, failure/retry state persisted | It accepts only `WORKER_TIMEOUT`, `WORKER_ERROR` or a GitHub HTTP diagnostic code listed in the OpenAPI, and saves no raw exception text. |

### Task claim example

Go sends:

```json
{
  "workerId": "github-sync-worker-1",
  "protocolMajor": 1,
  "kind": "REPOSITORY_SYNC"
}
```

Java response for a repository `FULL` task (the optional `credential` is omitted):

```json
{
  "taskId": "11111111-1111-4111-8111-111111111111",
  "runId": "22222222-2222-4222-8222-222222222222",
  "kind": "REPOSITORY_SYNC",
  "mode": "FULL",
  "namespaceId": 33,
  "sourceId": 44,
  "lease": { "generation": 2, "token": "<lease-token>" },
  "leaseExpiresAt": "2026-09-28T12:15:00Z",
  "repository": { "repositoryId": 123456, "owner": "example", "name": "skills" },
  "maxPackageBytes": 104857600,
  "maxSingleFileBytes": 10485760,
  "maxFilesPerPackage": 100,
  "maxUploadBytes": 104857600
}
```

`discovery` snapshot of a discovery task:

```json
{
  "entryType": "SEARCH_RULE",
  "ruleVersion": 3,
  "criteria": {
    "selectors": [
      { "kind": "KEYWORD", "value": "agent skills", "priority": "CORE" },
      { "kind": "TOPIC", "value": "agent-skills", "priority": "EXTENSION" }
    ]
  },
  "searchWindow": {
    "mode": "INCREMENTAL",
    "since": "2026-09-27T00:00:00Z",
    "until": "2026-09-28T00:00:00Z"
  },
  "candidateBudget": 100
}
```

If the response is `204`, Go backs off per the runtime configuration and polls again; an empty queue must not be recorded as a successful sync. The example shows the defaults of the current release policy, and the effective deployment configuration can change the issued limits.

### Per-package upload and report

Admission request before package download:

```json
{
  "lease": { "generation": 2, "token": "<lease-token>" },
  "commitSha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "skillPath": "skills/example"
}
```

After admission, Java returns `{"admissionId":"66666666-6666-4666-8666-666666666666"}`; this ID is valid only with the current lease, commit and path. If it returns `409 BACKPRESSURE_ACTIVE`, Go does not get the file content of the package.

1. Go enumerates a `SKILL.md` root directory from the tree metadata of the fixed commit, and calls `package-admissions` first after the path and size precheck. Java atomically checks the global and namespace backlog and the unfinished admission placeholders, and returns an `admissionId` bound to the current task, commit and path; a high watermark returns `409 BACKPRESSURE_ACTIVE`. When admission is rejected, Go downloads no file, saves path progress and settles a partial task. An admitted package that is being processed can complete; after the lease expires it must not continue downloading.
2. After admission, Go downloads only the needed files to a restricted local temporary directory. It prechecks against the current effective release policy; the current `application.yml` configuration is at most 100 files, 10 MiB per file and 100 MiB per package. It packs each package and computes the SHA-256 and byte count of the **uploaded object**. This digest is for transport integrity; Java computes the formal Skill content fingerprint from the normalized files after unpacking.
3. Go calls `upload-authorizations` with `admissionId` and gets `uploadId`, `mode`, `uploadUrl`, the expiry time and the necessary headers. S3/MinIO mode uses a short-lived presigned PUT; local mode calls a Java streaming PUT protected by the service identity and upload ticket. Go uploads only to a storage host allowed by the deployment configuration and does not follow redirects.
4. After a successful PUT, Go calls `packages/report` with `admissionId` and submits only `uploadId` and the integrity information, not an arbitrary download URL. Java records the task, commit, normalized path, object reference and digest in a short transaction, returns the same `ingestionId`, and converts the admission placeholder into an unresolved ingestion item. Java locates the temporary object by `uploadId` with its own storage adapter, and then checks the actual object, unpacking rules, license, formal content hash, security scan and review target. An unused admission is released after task settlement or lease expiry.
5. Go can continue with other packages of the same repository, but each package must request admission again. A single-package failure is recorded in the path result and must not make other packages lose their completed progress.

Before it gets files, Go first finds candidate `SKILL.md` roots through the GitHub Tree metadata of the fixed commit, handles truncated responses by subtree, and prechecks by blob size and type. `blob:none` can still save the tree metadata of the whole repository locally, and a sparse checkout gets selected files on demand; the working directory budget must therefore include `.git`, checked-out files and archives, not only the final Skill package. Local files that can be released are cleaned after a per-package `202`; near the budget, Go reports a stage result with `pathCheckpoint`, `deferralReason: LOCAL_DISK_BUDGET` and `retryAt`, cleans the directory of this batch, and continues from the same fixed commit. An incomplete range does not trigger an upstream deletion decision. The [GitHub Tree API](https://docs.github.com/en/rest/git/trees) and the [Git partial clone documentation](https://git-scm.com/docs/partial-clone) describe the boundaries of tree response truncation and lazy object fetch respectively.

A `LOCAL_DISK_BUDGET` deferral applies only when the next batch can be processed after the working directory is cleaned. If the current capacity cannot process even the fixed commit metadata or one compliant package, Go reports a capacity block with `coverage: INCOMPLETE` and `deferralReason: CAPACITY`, and Java waits for an admin retry after capacity or rules change; a very short `retryAt` under the same condition must not create a claim loop. The precheck must include file landing, archiving and a safety margin, and the workspace should have an independent capacity boundary that the deployment can verify.

Per-package report request example:

```json
{
  "lease": { "generation": 2, "token": "<lease-token>" },
  "admissionId": "66666666-6666-4666-8666-666666666666",
  "commitSha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "skillPath": "skills/example",
  "uploadId": "55555555-5555-4555-8555-555555555555",
  "sizeBytes": 4096,
  "sha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
}
```

`maxBytes` of the S3/MinIO presigned PUT is a boundary that Go must obey and Java rechecks later; a PUT signature alone does not prove that object storage enforced the maximum bytes at receipt. Temporary objects must be in an isolated area with capacity alarm and over-limit cleanup; the local streaming entry must enforce a hard limit at receipt. An object already received by Java but not yet processed cannot be deleted by a fixed TTL alone; failed objects need a cleanup and recollection record.

### Staging capacity monitoring

Java samples the staging accounting reservation and local disk capacity every `skillhub.github-sync.upload-cleanup-interval-ms`. `skillhub.github.sync.staging.reserved.bytes` sums the bytes declared by upload tickets not yet cleaned; it cannot reflect an excess PUT that bypasses the client limit. With local storage, `skillhub.github.sync.staging.local.available.bytes` is the available bytes of the file system of the storage directory; when it is below one allowed maximum Skill package size or a read fails, `skillhub.github.sync.staging.local.capacity.warning` is `1` and a warning log is output.

In S3/MinIO mode, Java scans the `github-sync/staging/` prefix by default every hour, with a limit of at most 100 list requests and 10,000 objects. On a complete scan, `skillhub.github.sync.staging.s3.used.bytes` and `.s3.objects` record the actual bytes and object count, and `.s3.scan.complete` is `1`; on an incomplete scan or a read failure, the actual bytes are `-1` and `.s3.capacity.warning` is `1`, to prevent a truncated result from being misread as spare capacity. The deployer must configure `SKILLHUB_GITHUB_SYNC_STAGING_CAPACITY_LIMIT_BYTES` as a positive byte budget available to this staging prefix before S3 sync is enabled; an alarm also occurs when the budget is reached, or when the budget is unset and the staging area already has objects. With no sync objects, no alarm occurs only because the budget is unset. `SKILLHUB_GITHUB_SYNC_STAGING_CAPACITY_SAMPLE_INTERVAL_MS` can change the sampling period, default `3600000`. This budget constrains only the alarm decision and does not represent the real free space or a hard upload quota of the object storage service; monitor other objects against the total capacity/quota of the storage service. Whether the metrics are exposed through Actuator depends on the endpoint configuration of the deployment.

### Completion and failure

`coverage` of `complete` defines three cases:

| Value | Allowed effect |
| --- | --- |
| `COMPLETE` | The tree enumeration of the fixed commit is complete and the per-path results are persisted; Java can advance `lastFullyProcessedCommit` only when all paths to process have a persisted collection conclusion and no range waits for retry. This still does not mean review approval. |
| `INCOMPLETE` | When tree enumeration or package collection did not cover all targets, save completed paths, failed subtrees or `pathCheckpoint`, the deferral reason and the retry time; do not infer an upstream deletion from it, and do not advance the full-processing checkpoint. |
| `HEAD_ONLY` | Saves only `lastObservedCommit`, for low-cost observation during a review backlog; it must not upload a package or advance `lastFullyProcessedCommit`. |

`pathCheckpoint` of a `FULL` repository task is the last normalized Skill root path processed in lexicographic order; Java rejects a regression. `INCOMPLETE` saves failed subtrees and retry paths, and returns the fixed commit, checkpoint and retry target on reclaim. If `COMPLETE` still has an active package admission or a retry path, it returns `409 COVERAGE_CONFLICT`; a received package can be checked with `ingestionId`, but a settlement request alone cannot forge `ACCEPTED`. With a terminal failed path the task state is `PARTIAL`, and that path keeps its error record.

`complete` of a discovery task should also save the discovery cursor and quota situation. Java persists and schedules any `retryAt`; Go does not hold the lease for a long time waiting for GitHub quota recovery. If a source becomes unreadable during a scan, report it with a classified `fail` and do not hide the failure with `complete`.

## 4. Idempotency and recovery

| Scenario | Java/Go agreement |
| --- | --- |
| Go stops or the lease expires | Java reassigns by the persisted checkpoint and generates a new lease generation; the old executor stops after `409 LEASE_EXPIRED` or `LEASE_STALE`. |
| Exit after a discovery batch submit | Java persists the candidates and discovery checkpoint first; a new Go process reads the checkpoint in the next lease generation, replays the same batch and still keeps only one batch and its candidate hits, then completes the task. This should be verified with Java HTTP, PostgreSQL and two independent Go processes. |
| Duplicate delivery of the same package report | The same task, commit, normalized path and digest return the original `ingestionId`; a different digest returns `409 RESULT_CONFLICT`. |
| Background processing fails after Java returned `202` | Go does not upload again because review is slow; Java recovers from the ingestion record. If the object is corrupt or lost, Java explicitly schedules a new collection of that path. |
| The Java validation or publication process exits after claim | `VALIDATING` and `VALIDATED` keep their persisted lease and attempt count separately; after the lease expires, another Java instance can claim the same ingestion item again. An expired validation token cannot write back a result, and publication still hands off idempotently with the same `ingestionId`. Verify independent JVM exit and full application container restart recovery separately. |
| The same content appears in a new round | Java decides no change after computing the formal content/compliance fingerprint and does not create a version or pending item again. Go does not decide `UNCHANGED` itself. |
| The directory is not fully enumerated | Continue the completed part and resume the failed subtree separately; never delete an existing Skill from this. |

`ACQUISITION_COMPLETE` is a repository collection task state; `RECEIVED` is a package ingestion state; review and publication belong to the existing Skill lifecycle. The detailed state transitions are in [state and checkpoint design](../../openspec/changes/add-github-skill-sync/state-model.md).

## 5. Error handling

The error body contains `code`, a `message` that can be shown after desensitization, and `retryAt` when retry is possible. Go must decide to stop, reclaim, defer or report by `code` and the current task state, and must not retry every non-2xx uniformly.

| HTTP / code | Handling principle |
| --- | --- |
| `401 AUTH_INVALID` | Service identity invalid; stop claiming and alert, and do not try an ordinary user or GitHub token. |
| `426 PROTOCOL_UNSUPPORTED` | Incompatible protocol major version; stop claims for this instance and investigate with the same-version image and the contract. |
| `409 LEASE_EXPIRED`, `LEASE_STALE` | The current executor lost task ownership; stop reporting and wait for a new claim. |
| `409 COMMIT_MISMATCH`, `RESULT_CONFLICT` | Do not overwrite an existing result; keep the diagnostic information, reread the Java task snapshot or hand it to a human. |
| `409 BACKPRESSURE_ACTIVE` | Stop starting later package downloads and persistently report partial path progress; do not treat it as a package failure. Java reschedules the current upstream version after the watermark drops. |
| `413 PACKAGE_TOO_LARGE` | Record the terminal failure of this package and continue with other packages; never upload a truncated package. |
| `422 PATH_INVALID`, `OBJECT_INVALID`, `DIGEST_MISMATCH` | Reject the object or path; check the packaging/transport cause and create no formal version. |
| `GITHUB_RATE_LIMITED`, `RETRYABLE_FAILURE` | Save the `retryAt` indicated by GitHub or the recoverable failure information, and let Java defer the task; do not hold the lease while waiting. |
| `SOURCE_UNREADABLE` | Distinguish it from rate limiting; run the unreachable-source recheck policy, and keep published Skills as they are. |

A GitHub HTTP status is not directly the internal interface HTTP status; Go should report the classification, quota and retry time through `/fail`. `403/429` can mean a permission or rate limit, and needs classification with the GitHub response information; do not evade rate limiting by continuously rotating credentials.

## 6. Integration boundary and undecided parameters

The first integration should cover: `204` no task, stop and reassignment after claim, old lease report, duplicate package report and digest conflict, complete/incomplete tree, `HEAD_ONLY`, local and S3/MinIO upload, package over limit, Java restart after Go reports `202`, rate limiting and unreadable source. The observable results should land in the task, package ingestion and review records separately; a `200` from the task interface alone does not prove that a Skill is published.

It is confirmed that the first phase automatic discovery uses only repository search, curated entries and later repository tree validation, and does no site-wide code search; `criteria` is locked to independent keyword/topic conditions with core/extension priority, and the search window is fixed per task. Package limits follow the current effective release policy, broad search does a full recheck once every 7 days by default, and completed run/task details are kept 90 days by default; unfinished tasks and recovery data are not cleaned by this period, and the deployment environment manages container logs. Lease and polling values follow the current bound configuration; an admin configures the high/low watermark of unresolved sync items for the whole platform and a single namespace, and the initial candidate budget is in the admin interface. The first phase S3/MinIO uses a Go precheck before upload and a Java recheck before ingestion; if object storage must hard-reject an over-limit object at receipt in the future, verify a conditional upload design then. A field change must first update the OpenAPI YAML, then the examples in this document and the corresponding implementation.

## 7. Collection service online report

After the Go service starts, it calls `POST /internal/github-sync/v1/heartbeat` every 30 seconds with the existing machine identity Bearer credential, and sends no GitHub token, host information or task content. Java returns `204` and records only the latest successful heartbeat. The heartbeat is independent of the discovery and repository worker pools and is still sent during a long task; a failed call does not interrupt in-flight tasks. A platform admin checks the latest online time through `GET /api/v1/admin/github-sync/worker-status`. That time means that Go and Java were recently connected, not that GitHub outbound access succeeded.

## 8. Official deep discovery contract and current wiring state

[Deep discovery increment description](github-deep-discovery.md) defines the new admin interfaces, capability negotiation, fixed strategy snapshot, multi-channel provenance, checkpoint and pause boundary. A field/path marked `x-implementation-status: proposed-not-implemented` in the OpenAPI in the same directory is a pending design and must not be taken as currently supported by Java/Go.

Keep the existing task kind, legacy discovery.entryType, status/error enums and the batch 202 empty response. The optional capabilities of a new claim default to empty; only an instance that fully declares the capabilities required by the official work can claim a task with officialDiscovery. From V119, platform tasks also uniformly require `platform-pause/v1`, so an empty-capability request no longer claims a platform task, and TEAM rules do not change. An old empty heartbeat stays valid, but cannot prove that official capability is online; the instance/capability heartbeat is new persisted work. The configuration is rechecked against the latest state at claim and at key receipt; a pause does not affect registered sources and other independently enabled entries, and received progress is not rolled back.

At release, implement Java capability filtering before you enable official tasks; before a rollback to old Java, isolate or drain official tasks, and do not only close the admin page. Integration results of the old protocol do not cover these new behaviors; verify Java, Go, the admin page and cross-process recovery separately after implementation.

A repository pause of an official-exclusive candidate also uses the new `official-pause`, and requires only the `official-pause/v1` control capability, not an official discovery snapshot. The new endpoint supports empty SHA/path progress before a commit is obtained, and progress of fixed-commit paths and received packages; the original `complete` requirements for commit and future retryAt stay unchanged. When the candidate becomes a formal source during the task or another independently enabled entry exists, it returns the new endpoint-specific CONTROL_CHANGED, and continues after the control state is queried again. See section 8 of the increment description.

### Official execution and sharding

Java is connected to configuration, versioned catalog, persistent query, capability claim, official batch/checkpoint, discovery and repository task control/pause/recovery, and sequential time sharding. Repository temporary isolation has been replaced by the latest enabled/exclusion/independent-entry eligibility. A source's own PAUSED returns SOURCE_PAUSED, and a bound source is not affected by the official switch.

SPLIT atomically registers two child ranges; the budget is remaining depth 0..32 and remaining cumulative children of the root 0..126; root coverage advances only when all leaves are COMPLETE. An official GAP is settled as PARTIAL with an INCOMPLETE request and rotates to siblings, while an ordinary IN_PROGRESS deferral stays RETRY_WAIT. The GAP ledger keeps the original checkpoint, retryAt and lease generation; when due it reuses the terminal task, or recovers from the ledger when history is already cleaned. The old custom completion semantics do not change. See section 14 of the increment description.

The production Go worker pool now declares four official capabilities, and the Java configuration is still off by default. Before the first enablement, all Java and Go instances must be upgraded and migration and integration acceptance must be complete; the three v1 capability names cannot distinguish the 16-child limit of old Go from the new 126 budget, so an old explicit opt-in worker must not run mixed. The strategy generation also cannot protect an old Java receiver. Author expansion is in section 15 of the increment description; the metric definitions are in section 5 of that description, and the protocol document itself does not mean that runtime acceptance passed.

### Author expansion (V113)

metadata has an optional ownerId; an OWNER snapshot also requires official-owner/v1, and only a seed with actual validation and an independent non-OWNER official origin triggers one level of expansion. OWNER_RECHECK does not use time sharding or pushed coverage. Its GAP completion stays RETRY_WAIT, the page number is a positive int32, and pages continue within the lease budget; 10 pages is the limit of one lease. The CORE request budget includes identity resolution and the last-page identity recheck, and a complete result records only the author recheck time. See [section 15 of the increment description](github-deep-discovery.md#15-effective-author-expansion-v113).

### Official instance heartbeat

A heartbeat with `workerId`, `protocolMajor=1` and `capabilities` is persisted per instance with the server receive time; an empty body or `{}` keeps the old global contact behavior and does not prove official capability. The backend counts compatible instances from the full official capability set (including author expansion) and contact within the last 90 seconds; configuration enabled, instance reachable and recent business progress are three different facts. With no compatible instance but recent old-style contact it is `INCOMPATIBLE`; with all contact timed out it is `UNREACHABLE`; with no contact ever it is `NEVER_SEEN`.

Instance records are cleaned by the existing `completed-detail-retention` and `history-cleanup-interval-ms`, at most 10 batches of 500 rows each time; tasks, checkpoints and old global contact records are not deleted. The instance heartbeat itself does not prove correct business behavior with multiple instances.

### Quota observation and shared cooldown (V116)

`POST /tasks/{taskId}/official-quota` accepts `{lease, observation}` with a valid official lease, and can also be used for an anonymous request without a credentialId; the old credential-status required fields stay unchanged, and the attached official observation is wired. PRIMARY cools down by resource, and SECONDARY uses a deployment-level shared backoff; an unknown subject does not aggregate the balance. control adds QUOTA_COOLDOWN and retryAt, pause defers by the current gate, and an existing admission can settle. On a failed persistent report, Go stops later GitHub requests and uses the process-shared backoff. The concrete time/state boundary is in [section 16 of the increment description](github-deep-discovery.md#16-quota-observation-and-shared-cooldown-v116). Cross-process concurrent rate limiting must be verified independently with real dependencies.


## 9. Platform @github collection safe pause

The contract is in the [unified admin implementation contract](../../openspec/changes/add-github-skill-sync/unified-admin-contract.md). The new capability `platform-pause/v1` covers all platform collection tasks, including ordinary discovery, search preview, official discovery and repository check collection; TEAM is not controlled by this platform switch. New Java does not issue a platform task to an old Go claimant that lacks this capability; the claim of a controlled task returns `platformControlVersion`, and this field is empty for TEAM.

### Read task control

`POST /internal/github-sync/v1/tasks/{taskId}/platform-control`:

```json
{"lease":{"generation":2,"token":"<lease token obtained at claim>"}}
```

It returns `{"action":"CONTINUE","platformVersion":3}` or `{"action":"PAUSE","platformVersion":4}`. Go checks at safe points for network requests and package processing, and observes in-progress tasks with a target interval of 5 seconds. Only a valid lease or an original lease proof captured by the current pause version can read; an expired current pause proof is used only for a safe stop and is not allowed to continue collection.

### Safe stop confirmation

`POST /internal/github-sync/v1/tasks/{taskId}/platform-pause`:

| Field | Description |
| --- | --- |
| `lease` | The generation and token of the original claim. |
| `observedVersion` | The most recently read pause version. |
| `kind` | `DISCOVERY` or `REPOSITORY_SYNC`, and it must match the task. |
| `discoveryCheckpoint` | The last cursor confirmed by Java for a discovery task; empty when no batch was ever saved. |
| `repositoryProgress` | `observedCommitSha / pathCheckpoint / incompleteSubtrees / pathResults` of a repository task; it reuses repository progress validation and cannot advance the full scan boundary. |

A discovery task must not carry repository progress. A repository task must carry a progress object; before a commit is obtained the SHA and path checkpoint are empty, the arrays are empty, and the server must also not yet be bound to a commit or admission. A FULL task with a commit reuses the existing result and ingestion checks; HEAD_ONLY accepts no package path result. Success returns `{"status":"PAUSED"}`, and the same confirmation can be retried idempotently.

Confirmation is allowed only after the execution thread stops external work and completes the necessary settlement and local cleanup; the control polling coroutine must not confirm on its behalf with an old checkpoint. A valid lease can atomically save the confirmed progress and release the task; an expired or settled task can confirm a stop only with the proof captured by the current pause, cannot write new progress, and cannot affect a new lease generation. After a resume, an old version returns `409 CONTROL_CHANGED` and must be read again; an invalid proof returns `409 LEASE_STALE`, and a progress or type conflict uses `RESULT_CONFLICT / CHECKPOINT_CONFLICT / COMMIT_MISMATCH`. A scope mismatch returns `409 PLATFORM_SCOPE_MISMATCH`; a missing lease returns `422 LEASE_REQUIRED`, and invalid JSON or a parameter returns `400 INVALID_REQUEST`.

### State and receipt boundary

Java persists the platform pause intent, and claim and new package admission share the transaction gate with the pause. An expired lease or a lost heartbeat does not mean a stop, and the admin side keeps `PAUSING` while the current pause version still has unconfirmed tasks; retention cleanup also cannot delete these records to fake `PAUSED`. A resume increments the control version and does not force a wait for a lost worker, but an old generation cannot write back new work.

The boundary at which Java has accepted ingestion is a successful `acceptReport` transaction, not a completed object storage PUT. A package fully packed before the pause with a valid admission/lease is allowed to settle; an incomplete local package is cleaned and its admission released. Later validation, security scan, pending-target creation and manual review of an accepted package continue. A platform pause does not change the independent enable/disable of discovery entries, and a resume continues from the existing state and persisted progress.

The run evidence and unfinished scope are in the [OpenSpec acceptance record](../../openspec/changes/add-github-skill-sync/verification.md); the interface definition itself is not equivalent to a passed end-to-end acceptance.
