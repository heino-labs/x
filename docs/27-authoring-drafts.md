# Drafts and Structure Validation API

This is the first layer of the authoring platform: create private drafts, maintain files and run structure validation. It does not yet include a web workbench, model execution, MCP probing, automatic fix confirmation or publication integration. A passing draft validation does not mean the skill is published, and it does not mean the runtime behavior or the security scan passed.

## Permissions and Files

The API is available under both `/api/v1/authoring` and `/api/web/authoring`; it reuses the platform authentication and the browser CSRF rules. Reading, editing and event subscription for drafts and runs are allowed only for the owner or a super administrator. Creating a draft also requires that the target space is writable and that the existing space member permissions are satisfied.

`POST /drafts` creates a draft and generates a `SKILL.md` template. Save files with `PUT /drafts/{draftId}/files`, and read content with `GET /drafts/{draftId}/files/content?path=...`. A save request can carry `expectedRevision`; a version mismatch returns a conflict. Writes to the same draft are serialized, and files are still subject to the skill package path, extension, single-file size, file count and total size limits.

The `encoding` for file save and read is `text` or `base64`. Valid UTF-8 content is returned as `text`, and non-UTF-8 bytes are returned as `base64`; the caller decodes according to the returned encoding and uses the same encoding when saving, so binary content such as images is not treated as an ordinary string.

Deleting a draft first commits the database transaction and then cleans up the private object; a database rollback does not delete files that are still referenced. A storage cleanup failure after commit leaves an unreachable private object and records the cleanup failure; it does not pretend that the database deletion failed.

## Runs and Events

`POST /drafts/{draftId}/runs` creates a run for the current draft revision. A draft has at most one active run. At execution time the system verifies the revision and captures stable file content; if the draft is modified while the run is queued, the run fails, and the new content cannot be passed off as the check result for the old version. Captured content does not change with later edits; only a run that succeeds and whose draft revision still matches updates the draft validation marker.

Run status, events and findings are read under `/runs/{runId}` and its sub-resources. SSE is at `/runs/{runId}/events/stream`, and you can resume with `afterSeq` or `Last-Event-ID`; replay and live events are sent in continuous sequence order. `RUN_FINISHED` is recorded only for a true terminal state, and a repeated completion does not produce a second terminal event. When the connection or buffer exceeds the limit, the connection is closed or refused, and the client can reconnect with the last confirmed event number or poll the persisted records.

The executor is a bounded thread pool; when the queue is full, already-created queued runs fail in a controlled way, the HTTP request thread does not run them instead, and no permanently queued record is left. Cancel or timeout first puts the run into a terminal state and blocks later event/finding writes, and then interrupts the local task cooperatively. An interrupt does not guarantee a hard stop of a computation or external I/O that does not respond to interruption, and it is not a process-level sandbox.

## Configuration and Migration

The deployment properties are `skillhub.authoring.executor-threads`, `run-timeout-ms`, `stale-run-minutes` and `workspace-root`. Defaults are 4 executor threads, a 900,000 ms execution deadline and a 30-minute stale active-run cleanup threshold; the deadline is counted from when the task actually starts executing, and stale cleanup is a recovery mechanism. Changing startup configuration requires an application restart. The maintenance task does not delete the working directory just because the database temporarily fails.

The database migration is the committed `V69__authoring_platform.sql`; the later avatar/invitation migrations `V70–V74` are also in place in order. Positive revisions, non-negative sizes/counts and state transitions are validated in the business code; the database keeps primary key, foreign key and uniqueness structural constraints.

For the complete fields, operations and responses of the API, the service-generated OpenAPI is authoritative; this document does not replace the interface definition.
