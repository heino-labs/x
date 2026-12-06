# Backend Specification Entry

Reading and session handoff follow the [bounded reading rules](../workflow/context-reading.md). Use the triggers on this page to select material. Do not load the whole directory at once.

This applies to the Java/Maven backend and the Python Scanner body. Read this page first. Then select a topic for your change. The engineering specification text is in this directory. It does not depend on automatic triggering of an engineering Skill.
Business requirements, permissions and state machines belong to the formal docs/OpenSpec. Specification cleanup does not authorize a change of business behavior.

## Daily conventions

- The Controller owns the transport boundary. The application service coordinates the flow. The domain service maintains business invariants. Give a complex read query to the app query repository.
- User identity is `String` through the whole chain. Do not apply the numeric primary-key type of a skill or namespace to user identity.
- Reuse the existing repository, response factory, localized exceptions and request tracing. Do not build equivalent infrastructure.
- Parameter validity, authorization, domain state and database integrity are different boundaries. Each boundary keeps its own checks.
- Design failure, concurrency and external side effects together with the success path. A transaction annotation does not prove atomicity across services.

## Read on demand

| Trigger | Topic |
|---|---|
| New class, module, dependency or read model | [Module boundaries](./directory-structure.md) |
| Repository, query, migration and performance | [Database](./database-guidelines.md) |
| HTTP, authentication context, API consumers, generated types | [API contracts](./api-contracts.md) |
| State change, duplicate request, race or external side effect | [Transactions and concurrency](./transactions-and-concurrency.md) |
| Exception and response error | [Error handling](./error-handling.md) |
| Publish, download, delete or authorization behavior change, or log, audit, trace | [Logging](./logging-guidelines.md) |
| Scanning, queue, timeout, retry or the Python Scanner body | [Scanning integration](./scanning-integration.md) |
| Implementation and review close-out | [Backend quality](./quality-guidelines.md), [Testing entry](../testing/index.md) |

For a lifecycle change, read the [formal lifecycle document](../../../docs/14-skill-lifecycle.md) and the related source and tests.
For an API, coordinate or permission change, read [API design](../../../docs/06-api-design.md), [domain model](../../../docs/02-domain-model.md) and [authentication and authorization](../../../docs/03-authentication-design.md).
If you find a difference between the document and the implementation, list the differences. Do not rewrite the code mechanically to match an old table. Known differences are in the API contracts topic.
The [parent POM](../../../server/pom.xml) is the source for versions and the module list. Do not treat one version snapshot as authorization to upgrade.

## Business and infrastructure routing

| Change case | Read and check before the change |
|---|---|
| Search condition, index update, search engine replacement | [Search design](../../../docs/04-search-architecture.md), [SearchQueryService](../../../server/skillhub-search/src/main/java/com/iflytek/skillhub/search/SearchQueryService.java), [SearchIndexService](../../../server/skillhub-search/src/main/java/com/iflytek/skillhub/search/SearchIndexService.java). Locate the query port and the index port separately. Do not leak the SDK of one engine to business callers |
| Object storage provider, upload and download behavior | [Architecture design](../../../docs/01-system-architecture.md), [ObjectStorageService](../../../server/skillhub-storage/src/main/java/com/iflytek/skillhub/storage/ObjectStorageService.java), [Error handling](./error-handling.md). First check the port methods, the existing implementation and the callers. Then decide if the change is a configuration change or an interface change |
| Cross-service flow such as publish, review or download | [Business flows](../../../docs/05-business-flows.md), [Transactions and concurrency](./transactions-and-concurrency.md), [Logging and audit](./logging-guidelines.md). List the database writes, external side effects and failure returns of the real call chain |

The items above are read triggers. They do not mean the existing providers have passed interchange verification. For a replacement, verify the affected behavior. Do not skip verification because of a "compatible protocol".
