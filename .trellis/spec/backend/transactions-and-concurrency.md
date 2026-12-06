# Transactions, Concurrency and External Side Effects

This applies to state transitions, bulk writes, duplicate requests, asynchronous processing and object-storage/message side effects.
This page requires an explicit contract analysis. It does not add an idempotency key, a distributed lock or a unified retry to all interfaces.

## Determine the boundary before the change

- List the data that must commit together and the side effect that can be delayed. Determine which Spring proxy call really enters the transaction.
- Determine if a race exists between the precondition check and the write. A pre-check does not replace the state check after the lock or at the conditional update.
- For a duplicate submit, state whether to reuse the result, reject the conflict or allow the duplicate. Select the mechanism from the existing business contract. Do not change the product semantics.
- Define the observable state after a failure: which data rolls back, who compensates for a sent message or an uploaded file, and how to find and recover it.
- A cancelled request or timeout means only that one wait ended. It does not imply that the database or the external system has undone the operation.

## Existing implementation patterns and their scope

[SecurityScanRetryAppService](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/service/SecurityScanRetryAppService.java)
first does a scalar state pre-check, then locks the version and judges again. If an active scan exists, it reuses the response. This pattern proves only the handling of this use case. It does not mean all APIs are idempotent.
The [concurrency regression test](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/service/SecurityScanRetryLockingTest.java)
uses two transactions to verify that after waiting for the lock, the code sees the committed new state. This avoids a wrong decision from a preloaded old entity in the persistence context.
When you reuse the experience, check the ORM cache, the lock order and the timeout. Do not check only for `@Transactional`.

[SkillGovernanceService](../../../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillGovernanceService.java)
puts the object deletion after commit, and gives a failure to compensation. A database rollback cannot automatically restore an external deletion.
[SkillStorageDeletionCompensationService](../../../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillStorageDeletionCompensationService.java)
distinguishes a normal cleanup failure from an independent transaction record after a publish rollback. For a change, check the real proxy call and the commit order. Do not treat "record compensation" as proof of reliable persistence.

## Verification requirements

- A race test controls the interleaving order and asserts the final persisted state. A single-thread mock does not prove the real lock semantics.
- Inject a failure at key boundaries: transaction commit, external call failure, redelivery. Verify there is no lost or duplicate side effect and that compensation is reachable.
- If the idempotency scope involves a task ID, version or request key, verify the same key and a different key. Do not infer the logical execution count from the request count.
- Check the consistency of the event, audit record, pointer and object file on rejection/rollback. For the formal business expectation, refer to the lifecycle document and check it for drift.

For test design, see [Backend testing](../testing/backend-testing.md). For queue details, see [Scanning integration](./scanning-integration.md).
