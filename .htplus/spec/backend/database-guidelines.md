# Database, Queries and Migrations

This applies to PostgreSQL/JPA/Flyway code. For the data model, see [domain model](../../../docs/02-domain-model.md).
For the database configuration and version, check the real build and deployment configuration.

## Repositories and read models

- Use the domain repository interface, implemented by infra, for aggregate reads, state transitions and rule decisions.
- Use the app query repository for page lists, joins and DTO projections. A thin single-aggregate read does not need a new query abstraction.
- For necessary direct SQL/EntityManager, explain the reason in the class comment. Use parameter binding. Do not concatenate user input.
- For a change of paging, sort, filter or count, check the data query and the total query together, and check the permission filter. Watch for stable sort, empty result, equal-value sort and cross-page duplication.
- Verify database features, indexes and lock behavior on a real PostgreSQL. A successful mock return does not prove the SQL can execute.

## Migration conventions

Use [Flyway migrations](../../../server/skillhub-app/src/main/resources/db/migration/) for a structure change.
Do not correct a released migration by editing the old file. A new migration must consider existing data, default values, backfill, constraints and compatibility of the old and new application.
A successful new-database build does not prove a successful upgrade of existing data. If you affect existing data, verify the upgrade with representative old data.
A user identity column keeps string semantics. Keep structural integrity separate from variable business policy. A new CHECK or similar constraint needs a statement of its stability, the migration cost and the relation to application rules. Do not hard-code the whole workflow in SQL.

Before you change a query, locate the real slow point and the call frequency. Check for N+1, the query range and the necessary index. A performance conclusion must provide representative data and an execution plan. Do not derive benefit directly from "an index was added".
If a cache is involved, state the authoritative data source, the invalidation trigger and the identity/namespace isolation. Do not use a cache in place of authorization.

## Verification and boundaries

For state races and transaction rollback, see [Transactions and concurrency](./transactions-and-concurrency.md).
For migration release order and rollback limits, read [Deployment specification](../deployment/index.md). For test methods, read [Backend testing](../testing/backend-testing.md).
Examples: [query implementation](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/repository/JpaMySkillQueryRepository.java),
[query test](../../../server/skillhub-app/src/test/java/com/iflytek/skillhub/repository/JpaMySkillQueryRepositoryTest.java).
