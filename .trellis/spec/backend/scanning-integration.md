# Scanning and Queue Integration

This applies to the protocol and failure handling between the Java backend and the scanning service, Redis Stream and object storage.
For deployment steps and configuration details, refer to [Scanner documentation](../../../scanner/README.md). Do not copy the runbook or a fixed retry count.

## Engineering boundaries

- The domain scanning service coordinates the scan state. The outbox dispatcher publishes the task. The consumer processes the delivery and calls the scanner adapter.
- Task persistence, delivery, business completion and message acknowledgement are different steps. A successful send does not prove the scan is complete. A timeout does not prove the remote side did not execute.
- Keep the task/version identity, the original time and the retry information traceable across a redelivery. Do not restart the timer each time, which extends the recovery window without limit.
- Distinguish temporary unavailability, retryable failure, final failure and duplicate message. The policy follows the existing code and configuration. Do not unify to "acknowledge on failure immediately" or "always retry".
- Package download, temporary file and scan directory use the existing path safety boundary. Cleanup targets only the files this run owns. Do not delete a directory that a parallel scan still uses.

## Behavior to preserve

The [consumer](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/stream/ScanTaskConsumer.java)
has a task lock and pending-recovery logic. If the lock is occupied, keep the original delivery. This avoids duplicate consumption that erases the only persistent task.
Temporary scan unavailability and exceeding the recovery window use different paths. A failure is recorded, but a redelivery after an acknowledgement failure must not repeat the business failure handling.
The [outbox dispatcher](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/task/ScanTaskOutboxDispatcher.java)
uses a claim, a send marker and backoff. A change must check the lease, a failure between send and mark, and multi-instance races.

## Verification anchors

The [consumer test](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/stream/ScanTaskConsumerTest.java)
covers scan unavailability, lock occupation, the recovery window and redelivery after an acknowledgement failure.
The [path safety test](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/stream/ScanTaskConsumerPathSafetyTest.java)
covers the temporary path boundary.
The [outbox test](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/task/ScanTaskOutboxDispatcherTest.java)
checks the scheduling behavior.
These are regression anchors. They do not mean this run has executed them or that the real Redis/Scanner chain has passed acceptance.

## The Python Scanner body

For a change of the concurrency limit, cancellation, timeout, response redaction or temporary directory in [skillhub_scanner_app.py](../../../scanner/skillhub_scanner_app.py),
first read the [body test](../../../scanner/tests/test_skillhub_scanner_app.py). Do not run only the Java consumer test.

| Scenario | Current behavior and observable result | Test name |
|---|---|---|
| Scan capacity full | A new request returns 503 with `Retry-After: 30`. No extra scan starts | `test_excess_scan_is_rejected` |
| Client cancels, but the underlying scan is not finished | The capacity is still occupied and a new request is still rejected. The capacity is released after the original scan ends | `test_client_disconnect_keeps_slot_until_scan_finishes` |
| Scan exceeds the hard timeout | It calls the restart handling. The real implementation logs critical, closes the log and exits the process | `test_hard_timeout_requests_process_restart` (it replaces the restart function, so the process does not really exit) |
| Response findings contain sensitive text | Redact it but keep the original response contract and normal text | `test_scan_findings_redact_credentials_without_changing_response_contract`, `test_safe_scan_findings_are_unchanged` |
| Initialize temporary directory | Rebuild only the private runtime directory. Do not clean the parent directory | `test_import_recreates_private_runtime_temp_root_without_touching_parent` |

Counterexample: release the concurrency slot as soon as the HTTP request is cancelled, but the underlying thread still scans. A retry then bypasses the capacity limit.
Use the existing shield/wait and finally-release path. Do not equate a client disconnect with stopped computation.

Logging uses the existing `logging.getLogger(__name__)` and parameterized messages. A new log must not contain an API key, the full uploaded package or unredacted findings.
The current wrapper source does not configure a JSON formatter. Do not write "structured JSON logging" as an existing guarantee.
For a change of the log format or the container-exit recovery, also check the [monitoring guide](../../../scanner/docs/monitoring-guide.md) and the runtime configuration.

Run the command that the existing [CI](../../../.github/workflows/pr-scripts.yml) uses, from the repository root:

```bash
python3 -m unittest discover -s scanner/tests -p 'test_*.py'
```

Expect all selected cases to pass. This test suite uses doubles to isolate the upstream service. It does not prove that the Cisco scan engine, a real HTTP disconnect, a container restart or the Redis chain has passed acceptance.
If these boundaries change, add environment verification per [Deployment specification](../deployment/index.md).
