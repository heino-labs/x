# Logging, Request Tracing and Audit

This applies to new logs, exception logs, asynchronous tasks and audit fields.

- Use SLF4J parameterized logging and the existing context. Record the necessary fields that locate the operation. A business event is usually INFO, and debug is DEBUG. An expected rejection does not need ERROR. A real fault keeps the necessary cause.
- Use the validation, scope and cleanup mechanism of RequestIdAccessor/RequestIdFilter. Do not trust an arbitrary request header directly. Do not let a reused thread keep the previous request context.
- A token, password, Cookie, OAuth secret, private key or raw sensitive request body does not go into a log. A query string, exception text or object toString can also leak.
- Reuse the applicable redaction tool and test a new sensitive field. The existing filter covers only known fields. The presence of a filter does not prove all input is safe.
- Keep troubleshooting logs separate from business audit. The audit passes the trusted actor and the necessary target through the existing AuditLogService. A normal INFO log does not replace a formal audit.
- Avoid per-item noise in a loop, batch or retry. Keep the task identifier, the failure stage and the retry state. Do not log the full package content or a credential.

For a tracing change, verify an invalid ID, a normal response and the scope release after an exception. For a sensitive-field log change, use test input with a fake credential and assert that it is not output.

Sources: [request ID implementation](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/filter/RequestIdFilter.java),
[request ID test](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/filter/RequestIdFilterTest.java),
[request log implementation](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/filter/RequestLoggingFilter.java),
[request log test](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/filter/RequestLoggingFilterTest.java).

## Scenario: the audit of a critical business operation is lost in a refactor

For a change of the publish, download, delete, authorization or review flow, check the audit chain even if you did not change log code.
First locate the event production point in the old call chain. Record the action, the target type/ID, the trusted actor, the request context and whether the record happens in the success or the failure branch.
The new call chain must keep the required semantics. A scenario such as anonymous download must follow the original contract. Do not forge a user identity.
If you cannot find the original record, or the business document and the implementation differ, report the gap. Do not claim existing coverage. Do not add a business policy during specification cleanup.

For a concrete reference, see [PromotionPortalAppServiceTest](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/service/PromotionPortalAppServiceTest.java)
and `approvePromotion_recordsSelfReviewAuditDetailForSuperAdminSelfApproval`: it not only checks a successful call.
It also verifies `PROMOTION_APPROVE`, `PROMOTION_REQUEST`, the target ID, the actor and the `selfReview` detail.
[AuditLogService](../../../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/audit/AuditLogService.java)
and its [test](../../../server/skillhub-domain/src/test/java/com/iflytek/skillhub/domain/audit/AuditLogServiceTest.java)
are the common record entry. Do not build another audit persistence path in each service.

Counterexamples: after a refactor the HTTP response is still 200, so the old audit call is deleted; or one `log.info("deleted")` replaces the business audit.
For acceptance, add or keep assertions for the action, the target, the actor and the necessary detail of the affected operation. Check that a rejection or failure branch does not record a false success event.
A mock `record` assertion proves only the call arguments. For a change of audit persistence or the transaction, also verify the real commit/rollback result.
