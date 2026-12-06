# Backend test design

Put tests in `src/test/java/` of the related Maven module. Use the existing JUnit 5, Mockito, AssertJ, and Spring test slices. Follow the adjacent names such as `{ControllerName}Test`, `{ServiceName}Test`, `{FlowName}IntegrationTest`, and `{ControllerName}SecurityTest`. Do not rename existing tests for naming consistency.

## Select the layer for the behavior to prove

| Behavior | Test boundary and assertion |
|---|---|
| Domain state, permission decisions, computation | Domain unit test; normal, boundary, reject, and post-failure state; mock external ports, not the rule under test |
| HTTP parameters, authentication context, response and exception mapping | Controller / security test; status codes, response fields, anonymous/unauthorized negative cases; a service unit test cannot prove the filter chain |
| JPA queries, database constraints, locks, native SQL | Repository or database integration test; check the actual result and constraints, not only that the repository call was verified |
| Transaction rollback, post-commit side effects, concurrent updates | Separate transaction and connection; control the race order; check the final persisted state, duplicate side effects, and the failure return |
| Flyway migration | Run the migration on the applicable PostgreSQL and verify the upgraded schema/data; a text scan is only an auxiliary guardrail |

When the database dialect, locks, or transactions are a risk source, H2 and mocks do not replace PostgreSQL. Reuse the Testcontainers pattern of the project, or an isolated instance authorized by the task. Never point tests at a shared or production database. If a test dependency is missing, report a block. Do not delete assertions or skip cases and then claim the contract is verified.

## Isolation and concurrency

- The fixture states the role, ownership, version, and initial state explicitly. Do not depend on data that already exists on the machine.
- A rollback test proves only the transaction it covers. Background threads, async tasks, and commit callbacks need separate waiting and cleanup.
- Trigger a race with a latch/barrier or an explicit transaction order. Use a bounded timeout. Do not depend on machine speed or sleep.
- Verify the set of allowed results and the final invariant. Do not require a race winner that the business contract does not specify.
- When Redis, object storage, or messaging is involved, prove persistence and the external side effect separately. Release resources at the end of the test.

## Execution and known experience

Use `make test-backend-app` (with `-am`) or `make test-backend`. Running only `./mvnw -pl skillhub-app clean test` can use old sibling-module artifacts from the local Maven repository. This produces misleading symbol/signature errors. If these errors occur, first check the reactor scope. Do not change a correct business signature directly. When you filter a single test, also consider the dependent modules and the handling of no matching test. Check the current Maven configuration before you run.

Sources: [Makefile](../../../Makefile), [Test dependencies](../../../server/skillhub-app/pom.xml), [PostgreSQL invitation concurrency case](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/repository/NamespaceInvitationPostgresTest.java), [Migration static guardrail](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/db/FlywayMigrationGuardrailTest.java). The first can show how to organize a real connection and concurrent invitation acceptance. The second does not replace a database migration run.
