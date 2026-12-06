# Backend Quality and Behavior Acceptance

This page defines what to check. For test levels, fixtures, real dependencies and how to run, see [Backend testing](../testing/backend-testing.md).
For the delivery gate, see [Testing entry](../testing/index.md).

| Change | Expected result |
|---|---|
| Layering and modules | The new dependency direction follows the module conventions. The domain does not return an app DTO. The query projection does not move into the orchestration service |
| API/DTO/compatibility protocol | The success and error structure, the null value/paging and the consumer expectation are consistent. The generated types have no unexplained drift |
| Authorization/namespace | The allowed case succeeds. An anonymous, unauthorized, cross-namespace or forged identity is correctly rejected and produces no write side effect |
| State machine/transaction | The before and after state, the version pointer and the read model follow the formal contract. A failure leaves no disallowed intermediate state |
| Concurrency/duplicate request | The race result is consistent with the contract. There is no duplicate side effect or old-state overwrite. After the lock, judge the valid state again |
| Repository/migration | The query, sort, total and permission are consistent. The real database execution and the upgrade of existing data are verified |
| External service/queue | Failure and timeout are observable. The retry, final state, acknowledgement and cleanup order do not lose necessary recovery information |
| Log/exception | The request is correlatable. Sensitive information is not output. The error mapping matches the message resource |

## Project experience: stale cache in the Maven multi-module build

Running only `./mvnw -pl skillhub-app clean test` under app can use a stale dependency artifact from the local repository. This can cause a misleading symbol or signature mismatch.
Use the repository `make test-backend-app` (it includes the dependency modules) or the wider `make test-backend`. For troubleshooting, first confirm the real built modules. Do not change business code to match an old artifact.
The [Makefile](../../../Makefile) is the source for the command implementation.

Report unit-test pass, real-dependency integration pass, environment health and production acceptance separately. Reading a test file does not count as running the test.
