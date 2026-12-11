# Configure and Inspect Security Scans

This page explains how Skill authors and reviewers interpret version scan reports and how deployment operators configure and diagnose Scanner. Reports provide findings and execution evidence, not approval or a guarantee of behavior inside an Agent. Avatar moderation is a separate processing path; see [Skill Avatars and Moderation](./skill-avatars.html).

## Prerequisites and Responsibilities

| Action | Operator | Prerequisite | Notes |
| --- | --- | --- | --- |
| Read a report | A signed-in account authorized to view the report | Identify the Skill and target version | Check the version in Skill or review details; public visibility does not imply anonymous report access. |
| Revise content | Skill author | Permission to update versions | Revise the package and submit through publication; do not edit historical reports. |
| Make a review decision | An account authorized for the target namespace | Read the submitted content and scan state | Scan completion is not approval. |
| Configure and diagnose | Deployment operator | Container or cluster access | Business roles do not grant host access. |

![Relationship between scan execution, report interpretation, and human review](/diagrams/scan-result-flow-en.svg)

*Figure: A scan task produces a report. Execution failure and risk findings require different actions; human review remains an independent decision.*

## Interpret the Target Version Report

1. Select the target version in Skill or review details. Record the version and scan time before reading findings, so an older report is not applied to new content.
2. Check `failureReason` and `scannedAt` to distinguish pending work, execution failure, and a completed result. `SCAN_FAILED` denotes execution failure, not a finding that the content is harmful.
3. For completed reports, inspect `verdict`, `isSafe`, `maxSeverity`, and `findings`. Check each file location, explanation, and remediation rather than relying only on finding counts.
4. Authors submit a revised version after fixing issues. Reviewers approve or reject based on the submitted content and evidence. A version still in `SCANNING` cannot be approved through the ordinary submission path; see [Review Skills and Suites](./review.html).

The following is an illustrative report excerpt, not a result from a real instance. The API returns a list of reports for a Skill and version.

```json
{
  "verdict": "DANGEROUS",
  "isSafe": false,
  "maxSeverity": "HIGH",
  "findingsCount": 1,
  "findings": [{
    "ruleId": "EXAMPLE_RULE",
    "severity": "HIGH",
    "filePath": "scripts/example.py",
    "lineNumber": 12,
    "message": "Example finding",
    "remediation": "Review the indicated operation"
  }],
  "failureReason": null
}
```

| Machine verdict | Mapping rule | Decision basis | Notes |
| --- | --- | --- | --- |
| `SAFE` | Maximum severity is below `SKILLHUB_SCANNER_FAIL_ON_SEVERITY` (default `high`, which equals the Scanner's `is_safe=true`); when severity is missing, the Scanner's `is_safe` | Still inspect content, dependencies, and intended usage | A machine classification, not a safety guarantee. |
| `BLOCKED` | Otherwise, maximum severity is `CRITICAL` | Investigate the findings and dangerous operations | The enum name does not mean the registry automatically rejected the review. |
| `DANGEROUS` | Otherwise, maximum severity is `HIGH` | Inspect risk evidence and revisions | Not an execution failure. |
| `SUSPICIOUS` | Other non-`SAFE` results, including missing severity | Inspect concrete findings and report completeness | Lower severity alone does not establish publication eligibility. |

Sources: [Scanner adapter](https://github.com/heino-labs/x/blob/main/server/skillhub-infra/src/main/java/com/iflytek/skillhub/infra/scanner/SkillScannerAdapter.java), [report API](https://github.com/heino-labs/x/blob/main/server/skillhub-app/src/main/java/com/iflytek/skillhub/controller/portal/SecurityAuditController.java), and [scan state processing](https://github.com/heino-labs/x/blob/main/server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/security/SecurityScanService.java).

## Configure Scanning and Confirm Effective Values

Configuration must reach the backend process and the Scanner service. Set variables
in the shell before `make dev-all`, or change the relevant service in
`docker-compose.yml`. Restart the affected process after changes.

The complete configuration follows [application configuration](https://github.com/heino-labs/x/blob/main/server/skillhub-app/src/main/resources/application.yml) and the [Scanner configuration guide (Chinese)](https://github.com/heino-labs/x/blob/main/scanner/docs/configuration.md).

| Setting | Local default and overrides | Effect | Notes |
| --- | --- | --- | --- |
| `SKILLHUB_SECURITY_SCANNER_ENABLED` | `true`; set `false` to disable | Disabling rejects ordinary new non-private uploads | Restart the backend. |
| `SKILLHUB_SECURITY_SCANNER_URL` | Backend on host: `http://localhost:8000`; backend in Compose: `http://skill-scanner:8000` | Registry-to-Scanner address | Restart the backend. |
| `SKILLHUB_SECURITY_SCANNER_MODE` | `local` by default; `make dev-all` uses `upload` | `local` requires the same directory path on both sides; `upload` transfers the package | Restart the backend. |
| `SKILLHUB_SCANNER_POLICY_PRESET` | `balanced`; alternatives: `strict`, `permissive` | Analysis policy sent to Scanner | Restart the backend. |
| `SKILLHUB_SCANNER_CUSTOM_POLICY_PATH` | Empty | Absolute `.yaml`/`.yml` policy path inside the Scanner container, sent instead of the preset | Must be under `/etc/skillhub-scanner` (the image's `SKILL_SCANNER_ALLOWED_ROOTS`); mount the file read-only there. Restart the backend. |
| `SKILLHUB_SCANNER_FAIL_ON_SEVERITY` | `high`; alternatives: `critical`, `medium`, `low` | Lowest maximum severity that keeps a result from `SAFE`, and so from team automatic publication | `critical` lets `HIGH` findings count as `SAFE`; the backend logs a warning. Restart the backend. |
| `SKILLHUB_SCANNER_USE_OSV` | `true`; set `false` to disable | OSV.dev lookup of pinned dependencies; a known CVE is usually a `HIGH` finding | The Scanner needs outbound HTTPS to `api.osv.dev`. When unreachable it skips OSV and logs `OSV query failed`. Restart the backend. |
| `SKILLHUB_SCANNER_USE_BEHAVIORAL` / `SKILLHUB_SCANNER_USE_META` | `true` / `false` | Behavioral and metadata analyzers | Restart the backend. |
| `SKILLHUB_SCANNER_USE_AI_DEFENSE` / `SKILLHUB_SCANNER_USE_VIRUSTOTAL` | Both `false` | Optional external detection engines | Configure the corresponding credentials as well as switches. |
| `SKILLHUB_SCANNER_USE_LLM` / `SKILLHUB_SCANNER_LLM_PROVIDER` | `false` / `anthropic`; alternatives: `openai`, `azure` | Enable external model analysis | Set Scanner-side `SKILL_SCANNER_LLM_API_KEY`, optionally `SKILL_SCANNER_LLM_BASE_URL` and `SKILL_SCANNER_LLM_MODEL`. |

Options follow the [assembly code](https://github.com/heino-labs/x/blob/main/server/skillhub-app/src/main/java/com/iflytek/skillhub/config/SkillScannerConfig.java) and [scan options](https://github.com/heino-labs/x/blob/main/server/skillhub-infra/src/main/java/com/iflytek/skillhub/infra/scanner/ScanOptions.java). LLM analysis can send content to the configured external service and incur charges. Verify data scope and service terms before enabling it; do not disclose secrets or complete environment dumps.

With scanning disabled, ordinary new public (`PUBLIC`) and namespace-member-visible (`NAMESPACE_ONLY`) uploads return `error.security.scanner.required`. Private (`PRIVATE`) uploads remain possible but stop at `UPLOADED` and require separate publication confirmation. A published private Skill can reuse its latest version report for visibility expansion when `taskId` and `scannedAt` are present, `failureReason=null`, and `isSafe=true`; otherwise disabled scanning rejects the request. Sources: [publication prerequisites](https://github.com/heino-labs/x/blob/main/server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillPublishService.java), [visibility changes](https://github.com/heino-labs/x/blob/main/server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillVisibilityService.java), and [private publication confirmation](https://github.com/heino-labs/x/blob/main/server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillReviewSubmitService.java).

## Diagnose Connectivity and Tasks

Check the local Scanner service and health endpoint:

```bash
docker compose -f docker-compose.yml ps skill-scanner
curl -fsS http://localhost:8000/health
docker compose -f docker-compose.yml logs --since=10m --tail=100 skill-scanner
```

`health` returning successfully proves only reachability. Redact logs before sharing; do not publish complete logs or credentials.

## Completion Criteria and Failure Handling

A completed report identifies the target version, scan time, and concrete findings. Completed ordinary non-private scans proceed to `PENDING_REVIEW`; private versions proceed to `UPLOADED`. Scanning an already published version does not change its publication state. None of these outcomes means human approval is complete.

| Symptom | Likely cause | Diagnosis | Action |
| --- | --- | --- | --- |
| Non-private upload returns `error.security.scanner.required` | Scanning disabled | Probe shows `enabled=false` | Restore the service and switch; do not modify database state to bypass checks. |
| Backend reports `local` or `localhost` while Scanner runs in Compose | Incorrect URL or mode for the selected runtime | Compare the table with the actual process environment | Correct configuration and restart the backend. |
| Health check fails | Service not ready, network failure, or wrong address | `docker compose -f docker-compose.yml ps skill-scanner` | Restore connectivity and track the original task; do not delete databases or persistent volumes. |
| Health reachable but version remains scanning or fails | Execution error, timeout, or exhausted recovery retries | Inspect this version's `failureReason` and the logs above | Retry only when the page provides the action and authorization permits it; do not repeatedly upload to create new versions. |
| Completed task has a non-`SAFE` report | Risk findings | Compare `findings` with indicated files | Revise content or provide review evidence; do not interpret `BLOCKED` as an automatic rejection record. |

Diagnostic sources: `docker-compose.yml`, the Scanner health endpoint, and the local backend log.

## Boundaries and Next Steps

Duration depends on package content, analysis engines, and external dependencies; this page promises no fixed completion time. Findings, execution failures, and human rejections are different outcomes. The [review implementation](https://github.com/heino-labs/x/blob/main/server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/review/ReviewService.java) does not currently replace human review solely based on maximum severity. Authors continue tracking versions under [Publish and Update](./skill-publish.html); reviewers handle applications under [Review](./review.html). Troubleshooting must not rewrite version or review records.
