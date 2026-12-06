# Module and Directory Conventions

This applies to class placement, module dependencies and the split of read and write models. For the architecture purpose, see [System architecture](../../../docs/01-system-architecture.md).

| Responsibility | Module and package |
|---|---|
| Entity, value object, domain repository interface | `server/skillhub-domain`, `domain/{submodule}` |
| Domain service, event, localized exception | `domain/{submodule}/service`, `domain/event`, `domain/shared/exception` |
| Persistence adapter | `server/skillhub-infra`, `infra/jpa`, `infra/repository` (follow the existing implementation) |
| Controller, DTO, application service | `server/skillhub-app`, `controller`, `dto`, `service` |
| Presentation projection, cross-source query | `skillhub-app`, `repository/*QueryRepository` |
| Authentication and authorization, search, storage, notification | The related `skillhub-auth/search/storage/notification` module |

The package prefix is `com.iflytek.skillhub`. Follow the existing business subdomain names. Do not bulk-move existing code to match the table.
A package states its responsibility in `package-info.java`. Add it for a new package. For an existing gap, do not bulk-add it or move code in this change.

## Dependencies and responsibilities

The design direction is that app assembles the modules, infra implements the domain repository interfaces, and auth/search/notification use the domain model.
The Controller binds parameters, extracts the trusted identity and wraps the response. It does not do a domain state transition directly.
The application service expresses use-case coordination. The domain service returns domain objects, not app DTOs.
Put complex joins, snapshots and presentation projections in the query repository. A simple single-aggregate read can call the domain repository directly. Avoid an empty forwarding layer.
A domain event is for existing cross-module side-effect coordination. For whether to process after commit and whether to deliver with persistence, read [Transactions and concurrency](./transactions-and-concurrency.md). Do not judge reliability from the event name alone.

## Known deviations and review

The [domain POM](../../../server/skillhub-domain/pom.xml) still depends on storage. This is an existing deviation from the ideal inner-layer isolation.
A local change does not also fix the whole architecture. Do not add more domain-to-infra/auth/search/storage dependencies on this basis.
For a new cross-module access, check the POM and the import. If the business really needs a boundary change, go through design review and record the reason.

User identity stays String in authentication, API, permission, audit and the owner/reviewer/actor fields, per the [domain model](../../../docs/02-domain-model.md).
Do not generalize this to all resource IDs being String.

Examples: [query repository](../../../server/skillhub-app/src/main/java/com/iflytek/skillhub/repository/JpaMySkillQueryRepository.java),
[domain repository adapter](../../../server/skillhub-infra/src/main/java/com/iflytek/skillhub/infra/jpa/JpaSkillStorageDeletionCompensationRepositoryAdapter.java).
