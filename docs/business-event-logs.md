# Business-event Logs over OTLP

Default off. This is lossy analytics, NOT audit, billing, notification or installation confirmation. Run the backend from this source tree; no custom application code, vendor SDK or Collector is required. The receiver must support OTLP/HTTP protobuf Logs. You only need the local source backend and the corresponding configuration; the Collector is optional.

## Choose a Path

- Local trial: `make business-logs-demo-up` starts a local Collector, then `make dev-server` exports to it. See [local trial](#local-trial).
- Configuration also supports pointing a local backend directly at an existing OTLP/HTTP receiver; keep headers in the local environment or secret files. The local trial uses the built-in example Collector.

## Event Catalog (contract version 1)

Every row requires `skillhub.event.name`, `skillhub.skill.id`, `skillhub.namespace.id`, `skillhub.visibility`, `skillhub.source`, `skillhub.actor.type`, `log.record.uid` and producer occurrence `Timestamp`. IDs are numeric except the local opaque human `user.id` and the UUID UID. Actor type is `user` (including anonymous/unknown user requests) or `system`. A known human operator additionally uses the opaque `user.id` of this instance; anonymous, unknown and system actors omit it.

| Event | When | Extra fields | Actor and source |
| --- | --- | --- | --- |
| `skill.publication.effective` | Actual transition into PUBLISHED, exported only after commit | `skillhub.version.id` | Auto-publication: submitting privileged human, `auto_publish`; internal forced publication: `system`, no `user.id`. PRIVATE confirmation: confirmer, `private_confirm`. Review/promotion approval: actual approver, `review` / `promotion`, NOT necessarily uploader or owner. Team-only automatic publication: `system`, `review`, no `user.id` |
| `skill.download.prepared` | Authorized PUBLISHED request has built its download result and updated existing counters; before stream opens/redirect | `skillhub.version.id` | Current authenticated local user, otherwise anonymous (`user` without `user.id`); `download` |
| `skill.review.approved` | Existing content-version review approved, after commit | `skillhub.version.id`, `skillhub.review.id`, `skillhub.review.decision_method` (`HUMAN` / `SYSTEM_AUTOMATIC`) | Human: actual reviewer, `review`. Team-only automatic publication: `system`, `review`, no `user.id` |
| `skill.review.rejected` | Existing content-version review rejected, after commit | `skillhub.version.id`, `skillhub.review.id` | Actual reviewer; `review`; no reason/comment |
| `skill.promotion.approved` | Initial or update promotion approved, after commit | `skillhub.promotion.id` | Actual approver; `promotion`; skill/namespace refer to SOURCE, not the derived target |
| `skill.promotion.rejected` | Promotion rejected, after commit | `skillhub.promotion.id` | Actual reviewer; `promotion`; SOURCE scope; no reason |
| `skill.status.changed` | Archive/unarchive actually changes status, after commit | `skillhub.status.old`, `skillhub.status.new` | Owner, namespace manager or authorized admin invoking the operation; `governance` |
| `skill.visibility.changed` | Effective access-scope change: immediate narrowing OR approved expansion, after commit | `skillhub.visibility.old`, `skillhub.visibility.new` | Narrowing requester or expansion approver; `visibility` |
| `skill.version.yanked` | Existing published-version yank, after commit | `skillhub.version.id` | Actual owner/manager/admin; `governance` |

Publication covers all four producers: `SkillPublishService`, `SkillReviewSubmitService`, `ReviewService`, `PromotionService`. The reserved `builtin-skill-publisher` identity is classified as `system` even through the ordinary privileged auto-publication path (bootstrap verifies that it is a system account). Approval may correctly create TWO different facts: publication plus review/promotion approval. These are not duplicate records. Promotion approval's publication references the TARGET skill/version/namespace; its promotion fact references the SOURCE. Namespace filtering may therefore keep only one.

Timestamp is captured immediately before the producer publishes its domain event, not `publishedAt`, transaction commit time or async-send time. Transaction synchronization captures the record and valid span identity at event dispatch, admits only after the enclosing physical transaction commits, and suppresses records when that physical transaction rolls back. Outside a transaction (notably the shared download service), admission is immediate. No entity lookup happens in the telemetry listener. The timestamp is the moment before the producer publishes the domain event, not the commit or send time; inside a transaction, records are admitted only after the physical transaction commits, and a rolled-back physical transaction does not emit; a download without a transaction is admitted directly.

Savepoint exclusion: rollback suppression does NOT cover `PROPAGATION_NESTED` savepoint rollback. Its synchronization belongs to the enclosing physical transaction: a nested event can still export when the outer transaction commits, even though the nested database write was rolled back. Do not use this pipeline as evidence of savepoint-level persistence; producers requiring that guarantee must not dispatch from nested/savepoint work. No current included production path configures NESTED propagation. `REQUIRES_NEW` is a separate physical transaction: its committed event exports even if the suspended outer transaction later rolls back; the outer event is suppressed. When a `PROPAGATION_NESTED` savepoint rolls back, event suppression is not guaranteed; committing the outer physical transaction can still export an event from a rolled-back savepoint. Producers that need that guarantee must not publish inside a savepoint; the currently included paths do not configure NESTED. A `REQUIRES_NEW` transaction commits independently and is not affected by a later rollback of the outer transaction.

Download means prepared, NOT delivered, complete, installed or executed. Web/v1/CLI share the producer; authorized previews of unpublished versions and review packages do not emit. Compat redirects alone, Suite plans, resolve/detail polling, direct object-storage access, URL reuse and client caches are not new registry download-prepared facts. Download preparation does not mean delivered, transfer complete, installed or executed; unpublished previews, review packages, Suite plans and resolve/detail polling are not counted. Direct object-storage access, URL reuse and client caches can bypass the registry.

Visibility facts cover the existing dedicated `SkillVisibilityService` event producers. Visibility assigned as part of uploading/publishing a content version has no separate visibility event in the existing domain model; its final value is included on the publication fact. Visibility facts cover the existing producers of the dedicated visibility adjustment; visibility assigned incidentally when uploading or publishing a content version has no separate domain event and is only carried as the final value in the publication fact.

Deferred: metadata/avatar review decisions without an existing decision event (effective visibility changes ARE included), hide/unhide, promotion revocation, review submission/withdrawal, Suite events, searches/views, transfer completion, installation and durable replay. Existing audit/notification/search listeners and authorization rules are unchanged. Legacy events constructed without a producer snapshot are intentionally ignored, not enriched from a database at export time. Other events are phased in later; existing audit, notification, search or authorization is not changed; legacy events without a producer snapshot are not exported and are not filled in from the database at export time.

## Representation and Data Boundary

- Dedicated scope `com.iflytek.skillhub.business`, instrumentation version `1`; Spring Boot 3.2.3 BOM / OTel Java 1.31.0 unchanged. `skillhub.event.name` is a documented custom attribute because 1.31 lacks `setEventName`. This is standard OTLP LogRecord transport, not a claim of implementing the latest experimental OTel Events semantic conventions. `log.record.uid` borrows the experimental uniqueness convention; contract version 1 locks its meaning here, not an unpinned global semconv schema.
- Resource is ONLY `service.name` (existing `spring.application.name`), `service.version` (existing HT PLUS setting), `deployment.environment` (existing HT PLUS environment). No host/cloud/process/resource autodetection. Occurrence uses Timestamp; ObservedTimestamp is left to SDK. Body is empty.
- Only an already-valid current OTel span context is associated, including unsampled spans. No span is created and no MDC/request ID is converted into trace identity. Trace absence or sampling never filters business records; an associated unsampled trace may not be queryable.
- The sole mapper copies explicit fixed fields, never an event/entity map. Maximum 16 attributes, 256 UTF-16 code units per string (SDK limit as defense-in-depth), three bounded Resource strings, no arbitrary arrays/maps. Unknown event types/sources are ignored. IDs of private skills and namespaces ARE included by default when this instance-level feature is enabled. Empty namespace allowlist means all namespaces. This keeps review/governance analytics interpretable without exporting names or performing enrichment queries. IDs remain linkable/personal data, NOT anonymized; restrict the allowlist, receiver access, retention and destination accordingly.
- Never exported: skill/namespace names or slugs, package/body/metadata content, titles, summaries, rejection comments/reasons, submitter/owner identity, email/name, query terms, tokens/passwords/cookies, signed URLs, IP, UA, arbitrary request headers, request IDs, MDC or baggage. Authentication headers are transport-only, not attributes.

A dedicated logger does not bridge application logs and does not change Trace; Resource contains only the service name, version and environment. The allowlist has at most 16 attributes, and a string has at most 256 UTF-16 code units. Private skill and namespace IDs are included by default, but names/content are not; IDs can still be linked to a person or resource and must be managed as sensitive data. We recommend restricting the namespace allowlist explicitly before go-live. Body, reasons, secrets, signed URLs, IP/UA, arbitrary request headers and baggage are never exported.

## Complete Configuration

All settings are startup-only: recreate/restart the server after changes. Property prefix is `skillhub.observability.business-logs.`. Environment suffixes below use `SKILLHUB_BUSINESS_LOGS_`. `application.yml` explicitly maps them; manual SDK builders DO NOT automatically read `OTEL_*`. All settings are read at startup and require a rebuild/restart; the environment variables below use a unified prefix and are not read automatically from `OTEL_*`.

| Property suffix | Env suffix | Default | Meaning |
| --- | --- | --- | --- |
| `enabled` | `ENABLED` | `false` | Opt-in, independent of tracing |
| `endpoint` | `ENDPOINT` | empty | Required when enabled; full HTTP(S) Logs URL, used AS-IS, normally `/v1/logs`; NOT `/v1/traces`. No userinfo/query/fragment or known metadata literal targets. A complete Logs URL is required when enabled; no path is appended |
| `headers` | `HEADERS` | empty | At most 16 comma-separated URL-encoded `name=value` pairs; total 8192 characters; ASCII values, no controls. Use a Secret |
| `timeout` | `TIMEOUT` | `3s` | SDK HTTP timeout; 100ms..30s (bounded timeout) |
| `compression` | `COMPRESSION` | `gzip` | `gzip` or `none` |
| `max-queue-size` | `MAX_QUEUE_SIZE` | `2048` | 1..65536 admitted records INCLUDING queued and in-flight, not bytes or precommit callbacks. Admitted queue and in-flight records, not bytes, and not including precommit callbacks |
| `max-export-batch-size` | `MAX_EXPORT_BATCH_SIZE` | `256` | 1..min(4096,queue size) (per-batch limit) |
| `schedule-delay` | `SCHEDULE_DELAY` | `1s` | 10ms..60s; SDK batch schedule |
| `shutdown-timeout` | `SHUTDOWN_TIMEOUT` | `5s` | 100ms..30s; maximum caller wait for graceful drain |
| `retry-max-attempts` | `RETRY_MAX_ATTEMPTS` | `3` | 1..5 INCLUDING first request; 1 disables retry |
| `retry-initial-backoff` | `RETRY_INITIAL_BACKOFF` | `200ms` | 1ms..5s, no greater than max backoff |
| `retry-max-backoff` | `RETRY_MAX_BACKOFF` | `1s` | 1ms..10s, SDK exponential multiplier 2 with jitter |
| `event-allowlist` | `EVENT_ALLOWLIST` | all 9 catalog names | Comma-separated exact names; empty exports none; unknown name fails startup |
| `namespace-allowlist` | `NAMESPACE_ALLOWLIST` | empty | Empty = all including private; otherwise up to 1000 positive numeric namespace IDs, comma-separated |

Related existing Resource settings: `spring.application.name` (`skillhub`, environment `SPRING_APPLICATION_NAME`), `skillhub.observability.service-version` (`SKILLHUB_SERVICE_VERSION`, `unknown`), `skillhub.observability.service-environment` (`SKILLHUB_SERVICE_ENVIRONMENT`, `local`). These strings are bounded to 256 code units. Do not put credentials in service identity.

A generic OTLP base endpoint normally appends a signal path in OTel autoconfiguration; THIS setting is Logs-specific, uses the given URL unchanged, and requires an explicit non-root path. Invalid enabled configuration fails startup without echoing endpoint/header values. Localhost/private-network receivers are valid. Destination is trusted operator configuration, not an end-user setting: use egress firewall/NetworkPolicy and DNS controls to allow only the authorized receiver and block cloud metadata, including aliases/rebinding. The managed 1.31 OkHttp sender follows redirects and exposes no redirect switch on its public Logs exporter builder: configure the receiver not to redirect and enforce destination/HTTPS restrictions at egress. Literal validation is not a complete SSRF firewall. This setting is not a generic base endpoint and does not append a signal path; self-hosted intranet targets are allowed. The 1.31 sender follows redirects and the public builder has no switch to disable this; the receiver should disable redirects and combine this with egress/DNS/HTTPS policies; literal validation cannot replace a firewall.

## Local Trial

Requires Docker Compose, JDK 21, the Maven wrapper and jq. Run from the source root. The example Collector is pinned to contrib `0.111.0` and binds only to the loopback address. JSON is appended to a project-specific local named volume, with no retention policy, for temporary verification only.

### Host Java Process

```sh
make dev
make business-logs-demo-up
make dev-server
```

`business-logs-demo-up` saves a local trial marker. `make dev-server` automatically uses `http://127.0.0.1:4318/v1/logs` and turns on business logs; you do not need to edit the application source or set the receiver address by hand. Restart the backend if it is already running. To use another port, set `SKILLHUB_BUSINESS_LOGS_DEMO_PORT` uniformly for the whole trial; to run parallel instances, also set `SKILLHUB_BUSINESS_LOGS_DEMO_PROJECT`, `SKILLHUB_BUSINESS_LOGS_NETWORK` and `BUSINESS_LOGS_DEMO_STATE_DIR` uniformly.

### Query and Cleanup

Log in as an administrator in the local UI, publish a new version or download a published skill, and then run:

```sh
make business-logs-demo-status
make business-logs-demo-records
make business-logs-demo-verify
# By default verifies skill.download.prepared; you can also specify another event that has occurred.
make business-logs-demo-verify BUSINESS_LOGS_EXPECT_EVENT=skill.publication.effective
# Take only the JSON lines for a structured query:
make -s business-logs-demo-records | jq -r '.resourceLogs[].scopeLogs[].logRecords[] | (.attributes | map({key:.key,value:(.value.stringValue // .value.intValue // .value.boolValue)}) | from_entries) as $a | [$a["skillhub.event.name"], $a["skillhub.skill.id"], $a["log.record.uid"]] | @tsv'
make business-logs-demo-down
```

`records` outputs the actual JSON lines; `verify` returns non-zero when expected events are missing. `up` rebuilds the Collector to apply the configuration, and the named volume and append mode keep existing records. `down` stops the processes, and after another `up` you can still query the original records. After stopping, also restart the Java backend process to turn off export. Stop the trial promptly when you are done; save records you want to keep outside the repository first. To remove everything, stop the backend first, then run `docker compose -p <demo-project> -f docs/examples/business-event-logs/compose.yaml down -v` with the trial project name to explicitly delete the trial volume, and finally delete the trial network that no longer has connected containers. The named volume is not production storage and is not a reliable delivery guarantee.

### Metrics Enablement and Admin Query

By default only `health,info` is exposed. Even if business events already exist, an administrator accessing metrics / prometheus gets 404. Export `SKILLHUB_ACTUATOR_EXPOSURE_INCLUDE=health,info,metrics,prometheus` before you start the local host Java process. Do not use `*`.

For source verification, first run `make build-backend`, then start the local backend with `make dev-all`, and confirm that the restarted local process has loaded the new code.

You can reuse the super administrator session in the browser. For command-line queries, prepare a login JSON file outside the repository that only you can read, containing the administrator username / password. The following commands do not print the password or the Cookie:

```sh
BASE=${BASE:-http://127.0.0.1:8080}
QUERY_DIR=$(mktemp -d)
chmod 700 "$QUERY_DIR"
# LOGIN_JSON=/secure/admin-login.json, file mode 600; created by the deployment party.
curl -fsS -c "$QUERY_DIR/cookies" "$BASE/api/v1/auth/methods" -o /dev/null
CSRF=$(awk '$6 == "XSRF-TOKEN" { print $7 }' "$QUERY_DIR/cookies")
curl -fsS -b "$QUERY_DIR/cookies" -c "$QUERY_DIR/cookies" -H "X-XSRF-TOKEN: $CSRF" \
  -H 'Content-Type: application/json' --data-binary @"$LOGIN_JSON" "$BASE/api/v1/auth/local/login" -o /dev/null
curl -fsS -b "$QUERY_DIR/cookies" "$BASE/actuator/metrics/skillhub.business.logs.enqueued"
curl -fsS -b "$QUERY_DIR/cookies" "$BASE/actuator/prometheus"
rm -rf "$QUERY_DIR"
```

A super administrator can query both metric endpoints. A normal user gets 403 and an anonymous request gets 401. Prometheus reuses the existing `AUDITOR` permission; individual metrics are limited to super administrators. These business counters are not created when business export is disabled; when enabled but no event has occurred, the count is zero. Counters are cumulative values of the current process and reset to zero after a restart; their meanings are in the table below. Counters reflect application admission / SDK acknowledgement and do not replace a query of what the downstream actually received.

## Reliability, Metrics and Troubleshooting

Business threads only map fixed bounded fields, capture context, register a transaction callback and attempt nonwaiting SDK admission. No DB enrichment or network IO is performed by the adapter on business threads. Standard BatchLogRecordProcessor handles a bounded record queue; a conservative admission permit counts queued PLUS in-flight records to expose exact queue-full drops without SDK internals. Only SDK exporters implement network retry (retryable HTTP status/IO); no caller-runs fallback. Batch export budget is `(timeout + retry-max-backoff) * retry-max-attempts + 1s`; receiver `Retry-After` and sender behavior still depend on the managed SDK. Business threads only map fixed fields and do non-waiting admission; they do not send network requests. The queue budget includes in-flight records, and retries are handled by the standard SDK.

Each export has an owned completion guard: SDK completion OR the export-budget deadline, whichever wins, releases admission permits exactly once. An abandoned SDK result (including 1.31's truncated non-2xx response-body callback failure) becomes one failed batch at the deadline. Late SDK success/failure cannot add permits or change counters. Deadlines run on one daemon scheduler, canceled tasks are removed, and closing fails outstanding guards and stops the scheduler. This bounds local accounting, not remote cancellation or delivery: a timed-out request might still reach the receiver. Each export batch ends at whichever comes first, SDK completion or budget expiry, and permits are released exactly once; if the SDK loses the completion signal, it is still counted as one failure, and a late result does not release permits or count again. On close, the guards are ended and the scheduler is stopped; a local timeout does not mean the remote side has been canceled.

Loss is expected on commit-to-listener/admission gaps, crashes, forced exits, queue saturation, timeout or exhausted retry, and incomplete shutdown. No disk spool, outbox, replay, backfill or exactly-once. Ambiguous acknowledgement can duplicate the same UID; deduplicate by `log.record.uid`, not `(skill,version)` (multiple legitimate downloads), request ID or trace ID. Mapping a new domain-event dispatch creates a new UID; idempotency of repeated business operations is unchanged. Gaps between commit and admission, crashes, a full queue and exhausted retries can all lose records; a timeout retry can duplicate, and the receiver deduplicates by UID, not by skill version or Trace.

The queue budget starts at after-commit admission. Before commit, transaction synchronizations retain one bounded mapped snapshot per dispatched event until completion, outside that SDK budget. Avoid unbounded bulk work in one outer transaction; this configuration is not a process-wide heap cap. The queue budget starts at admission after commit; before commit, each bounded snapshot is held by the transaction callback and is not counted in the SDK budget. Do not run unbounded bulk operations in a single outer transaction; this is not a heap limit for the whole process.

Graceful shutdown stops new admission, gives SDK drain a `shutdown-timeout` wait budget, then shuts down the exporter to cancel pending network work. Local cleanup and scheduling add some overhead; this is not a hard-real-time deadline. Remaining records may be lost; daemon completion may continue briefly. This differs deliberately from the draft RFC's discard-unsent-on-disable wording: configuration is NOT hot-reloaded; setting `enabled=false` takes effect on restart, whose old process gets a bounded drain opportunity. Already accepted receiver data cannot be recalled. Graceful shutdown stops admission and waits with a time limit for drain, with additional local cleanup and scheduling overhead; it is not a hard-real-time deadline, and remaining records may be lost. Turning the switch off requires a restart; the old process sends with a time limit and does not promise to immediately cancel already queued or received data.

OTel 1.31 treats all HTTP 2xx responses as full success and does not expose `partial_success` rejected counts. `exported` means SDK/receiver ACK, NOT downstream storage confirmation. Do not replay whole partially accepted batches. Partial rejection diagnostics and durable retries belong at the receiver; this change does not upgrade the BOM. 1.31 does not read partial rejection counts; the success metric does not mean the data is finally stored, and a partially accepted batch should not be fully resent.

Micrometer names on the existing protected Actuator metrics surface (Prometheus renders dots as underscores and appends `_total` for counters, e.g. `skillhub_business_logs_enqueued_total`):

| Metric | Unit / Meaning |
| --- | --- |
| `skillhub.business.logs.enqueued` | Records admitted |
| `skillhub.business.logs.dropped{reason=queue_full}` | Records refused because outstanding budget is full |
| `skillhub.business.logs.dropped{reason=shutdown}` | New records refused during closing |
| `skillhub.business.logs.errors` | Adapter mapping/admission/lifecycle exceptions and contained exporter dispatcher exceptions, swallowed. Adapter and isolated export callback exceptions (not propagated) |
| `skillhub.business.logs.export.failures` | Batches whose SDK export fails/throws, exceeds the export budget, or is still outstanding at close |
| `skillhub.business.logs.exported` | Records in SDK-successful batches; may include receiver partial rejections. SDK-successful records, including the partial-rejection blind spot |

No per-user/skill/namespace metric tags. Adapter diagnostics are fixed text, at most once per minute per pipeline, without exception messages, headers or event payloads: `Business Logs telemetry failed; inspect skillhub.business.logs metrics and receiver health`. Raw SDK diagnostics can echo receiver error bodies or transport exception text containing credentials; throttling or ERROR level alone is NOT safe. Shipped `logback-spring.xml` therefore installs `BusinessLogsDiagnosticsFilter`, which drops `io.opentelemetry.*` / `okhttp3.*` events (including those routed from JUL by Spring Boot) only on the business exporter's own network threads, and sets `io.opentelemetry.sdk.logs` (used only by this pipeline) to OFF. Shared exporter loggers keep their normal levels, so existing Trace export diagnostics such as `Failed to export spans ... 401` are unchanged whether business Logs are on or off. Custom logging configurations must retain the filter and the `sdk.logs` OFF rule. Metrics have no high-cardinality tags; the adapter prints fixed text at most once per minute. Raw SDK diagnostics can echo credentials, and the ERROR level is not safe either; the default configuration drops OTel/OkHttp diagnostics (including JUL bridging) only on the business exporter's own network threads and turns off sdk.logs, which only this pipeline uses. Shared exporter logger levels are unchanged, and Trace export error messages stay the same whether business Logs are on or off. Custom logging configurations must keep this filter and the sdk.logs rule.

Log filtering alone does not contain OTel 1.31's uncaught asynchronous callback failures (for example, an HTTP 401 with a malformed chunked body). The production business exporter is constructed in a private ThreadGroup: only its `okhttp-dispatch-*` threads' uncaught exceptions are discarded without rendering or forwarding the throwable. This increments `errors` and retains the same fixed warning; the existing completion deadline separately counts one failed batch and recovers permits. The JVM default handler is never changed. Other threads, including same-named threads outside that group and shared OkHttp housekeeping threads, delegate to their normal parent/default handler unchanged. Pipeline shutdown cancels its dispatcher executor; containment stays attached until its last callback exits, then no owned dispatcher remains. An inert group can outlive the pipeline for shared OkHttp housekeeping, but delegates those exceptions and only weakly references metrics. Filtering logs alone is not enough to stop 1.31 asynchronous callback exceptions from writing directly to stderr. The business exporter is constructed in a private thread group, isolating only the uncaught exceptions of that group's export dispatcher, counting them in errors and keeping the fixed warning; budget expiry separately counts one failed batch and recovers permits. The JVM default handler is not changed, and other threads still follow the original handling chain. On close, the export threads are canceled and isolation stays until the callbacks exit; shared housekeeping may keep an idle boundary group, but it is not suppressed and holds only a weak reference to metrics.

This safe-diagnostics boundary covers this dedicated business Logs pipeline with the shipped diagnostics filter defaults and the verified managed 1.31 sender. It is not process-wide exception redaction: unrelated Trace/agent exporters keep their own (unchanged) diagnostics, and application failures, custom logging/SDK overrides, agents intercepting exceptions, heap dumps and receiver-side logs are outside it. SDK upgrades must reverify that the sender reports results on dispatcher threads owned by the private group, plus the captured stdout/stderr and Trace-coexistence tests; no BOM upgrade is included here. The safe-diagnostics scope is limited to the default logging rules and the verified 1.31 business pipeline; it is not exception redaction for the whole JVM. Other exporters such as Trace keep their own existing diagnostics, and application exceptions, configuration overrides, agents, heap dumps and receiver-side logs are out of scope. An SDK upgrade must re-verify callback thread ownership, output regression and Trace coexistence tests.

Troubleshoot using the protected Actuator counters above, this fixed warning, receiver-side status/health, and independent DNS/network/TLS/auth checks with secret-safe tools. If raw SDK diagnostics are indispensable, first remove production credentials or reproduce with synthetic credentials in an isolated environment, restrict log access/retention, and knowingly accept disclosure risk. Business exporter raw diagnostics are dropped by the filter regardless of logger level; reproduce with a deployment-owned logging config that omits `BusinessLogsDiagnosticsFilter` (and, for processor diagnostics, sets `io.opentelemetry.sdk.logs` to DEBUG), then restore the shipped config and restart; do not share unredacted SDK output. For troubleshooting, prefer the protected metrics, the fixed warning and receiver health, and do not output Secrets. If you truly need raw SDK details, reproduce in an isolated environment with fake credentials, restrict access and retention, and explicitly accept the disclosure risk; the raw diagnostics of the business exporter are not affected by the log level, so temporarily remove the filter with the deployment party's own logging configuration to reproduce, then restore the default configuration and restart, and do not share unredacted output.

| Symptom | Check |
| --- | --- |
| Metrics 404 | Explicitly enable the exposure list and rebuild the image/container; metric permissions are independent of the export switch. The default 404 is expected behavior |
| Demo no records | Run demo-up first; re-run make dev-server to load the receiver address; confirm the port and Collector health |
| Startup fails | Enabled without endpoint, bad full URL, invalid bounds/allowlist/header encoding; check the target, ranges and encoding, and do not share Secrets |
| No records, no exporter metrics | Default off? Environment explicitly forwarded? Container recreated? No historical backfill. Check the switch, forwarding, rebuild and new events |
| Enqueued but failed | `/v1/logs`, HTTP/protobuf (not gRPC 4317), DNS/network/TLS/auth and receiver Logs pipeline. Check the path, protocol, network and authentication |
| Drops | Outstanding queue + in-flight, receiver throughput; tune bounded budgets, not an unbounded queue. Check receiver throughput and in-flight usage, and do not switch to unbounded |
| Missing one approval fact | Source vs target namespace allowlist; content vs metadata review; transaction rollback. Check source vs target namespace filtering, the difference between content and metadata review, and rollback |
| Duplicate counts | UID dedup, receiver ack ambiguity, agent bridges; never bridge ordinary app logs into this scope. UID deduplication, acknowledgement ambiguity, agent log bridging |
| Exported count exceeds sink count | 2xx partial rejection blind spot, downstream filters/retention; inspect receiver. Check the partial-rejection blind spot and downstream filtering |

Trace modes remain independent: `none`/`external-agent` still forbid the TRACE endpoint, not the business Logs endpoint. External agents must not bridge/re-export this dedicated scope or attach a second business Logs processor; verify real deployment agent plugins for duplicates. No actual external-agent installation is implied by application configuration tests. The Trace restriction applies only to the Trace target; the deployment party must check whether agent plugins export business records again.

For executed verification and explicit remaining limits, see [acceptance matrix](../openspec/changes/add-otlp-business-event-logs/acceptance.md).
