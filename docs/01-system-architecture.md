# skillhub System Architecture Design

## 1. Technical Baseline

- JDK: 21
- Framework: Spring Boot 3.x (latest stable version)
- Security: Spring Security + spring-boot-starter-oauth2-client
- Database: PostgreSQL 16.x
- Cache/Session: Redis 7.x (required in Phase 1, for session storage + distributed lock + idempotent deduplication)
- Object Storage: `LocalFile` + S3-protocol-compatible object storage, dual implementation
- Search: PostgreSQL Full-Text Search (Phase 1)
- Future Search: Elasticsearch / OpenSearch / Vector Search

## 2. Overall Architecture

Use a monolith-first, modular monolith design. The business domains are clear, and the Phase 1 scale does not need microservices.

## 3. Backend Module Structure

```
server/
├── skillhub-app                 # Startup, configuration assembly, Controller aggregation
├── skillhub-domain              # Domain model + domain services + application services
├── skillhub-auth                # OAuth2 authentication + RBAC + authorization checks
├── skillhub-search              # Search SPI + PostgreSQL full-text implementation
├── skillhub-storage             # Object storage abstraction + LocalFile/S3 dual implementation
├── skillhub-notification        # Notification model, delivery, and email policy
├── skillhub-infra               # JPA, common utilities, configuration base
└── skillhub-github-sync         # GitHub source and sync control-plane model; still inside the Java application process
```

## 4. Module Dependency Direction (Dependency Inversion: the Domain Layer Must Not Depend on Infrastructure)

```
app → domain, auth, search, storage, infra
infra → domain          # infra implements the Repository interfaces defined by domain
auth → domain           # auth references domain entities such as UserAccount
search → domain         # search references domain models such as SkillSearchDocument
storage → (standalone abstraction)     # pure SPI, does not depend on domain
app, infra → github-sync → domain, storage
```

Core principles:
- domain is the innermost layer. It does not depend on any other module. It only defines interfaces and entities.
- infra implements the Repository interfaces defined in domain (Spring Data JPA).
- app assembles all modules. It uses Spring dependency injection to inject infra implementations into domain interfaces.
- Do not allow a domain → infra dependency. This prevents the domain layer from being tied to JPA and event implementations.

## 5. Module Responsibilities

### skillhub-app
- Spring Boot startup class
- Controller aggregation: public query, authenticated write interfaces, CLI API, compatibility layer, admin console
- Global exception handling, request logging, OpenAPI configuration
- Configuration files and environment profiles
- Application layer boundary conventions:
  - Controller only handles transport: authentication context extraction, request parameter binding, response wrapping
  - App Service handles workflow orchestration: cross-domain service coordination, pagination entry, audit field passing, calling the dedicated query repository
  - App Service does not assemble complex read models directly. When one response needs to join multiple aggregates, snapshot fields, JSON parsing, or presentation projection, prefer a query repository.
  - A query repository in the `skillhub-app/repository` package only serves application-layer read models. It does not carry domain write rules.

### skillhub-domain
- Core entities: Skill, SkillVersion, SkillFile, SkillTag, Namespace, NamespaceMember, ReviewTask, PromotionRequest, AuditLog, SkillStar, SkillRating, IdempotencyRecord
- Domain services: publish flow orchestration, review state machine, namespace management, tag management
- Application services: focus on domain rules and use-case orchestration
- Repository interface definitions (implemented in infra)

### skillhub-auth
- Spring Security OAuth2 Client configuration (Phase 1: GitHub, extensible to multiple providers)
- `CustomOAuth2UserService`: OAuth2 user → platform user mapping
- `IdentityBindingService`: external identity → platform user binding
- Spring Session (Redis) management
- CLI Device Flow authorization, polling, and credential issuance
- API Token issuance, validation, and revocation
- RBAC: role definition, permission points, resource-level authorization checks
- User entities: UserAccount, IdentityBinding, ApiToken, Role, Permission, UserRoleBinding

### skillhub-search
- SPI interfaces: `SearchIndexService`, `SearchQueryService`, `SearchRebuildService`
- Phase 1 implementation: `PostgresFullTextIndexService`, `PostgresFullTextQueryService`
- Separate search document table `skill_search_document`
- Future extension points: ES / vector search implementation

### skillhub-storage
- SPI interface: `ObjectStorageService`
- Phase 1 implementation: `LocalFileStorageService` (local development/zero dependency) + `S3StorageService` (integration test/production)
- File hash validation, packaged download
- Object key rules (use immutable IDs, to prevent namespace changes from invalidating keys):
  - Official path: `skills/{skillId}/{versionId}/{filePath}`
  - Package path: `packages/{skillId}/{versionId}/bundle.zip`

### skillhub-infra
- Spring Data JPA Repository implementation
- Repository implementation
- Common utilities (ID generation, time, JSON, etc.)
- Spring Events asynchronous event infrastructure

## 6. Frontend Project Structure

```
web/
├── src/
│   ├── app/              # Routing, global providers, layout
│   ├── pages/            # Page entry points
│   ├── features/         # Business features such as search, upload, version management, review
│   ├── shared/           # Shared components, hooks, utilities
│   └── api/              # Types generated by openapi-typescript + openapi-fetch client
├── package.json
└── vite.config.ts
```

Tech stack: React 19 + TypeScript + Vite + shadcn/ui + Tailwind CSS + TanStack Query + TanStack Router + openapi-fetch

## 7. Monorepo Top-Level Structure

```
skillhub/
├── server/               # Maven multi-module Java backend
├── github-sync-go/       # Standalone Go collection service (in progress)
├── web/                  # React frontend
├── docker-compose.yml    # Local development dependency services (PostgreSQL/Redis/MinIO)
├── .github/workflows/    # GitHub Actions test and check workflows
├── Makefile              # Top-level development orchestration (dev / dev-all / build)
├── docs/                 # Design documents
└── README.md
```

Simple directory split. Each part builds independently. The Makefile connects them.

## 8. Local Run Architecture

This project supports local development runs only:

- Single entry point: `make dev-all`. The frontend and backend run on the host. `docker-compose.yml` only runs PostgreSQL, Redis, and MinIO.
- Web: `http://localhost:3000`. The development server proxies API requests to the backend.
- Backend: `http://localhost:8080`. The health check is `/api/v1/health`.
- Local runs enable the `local` profile by default. It provides mock login and a bootstrap administrator.
- No release images, single-machine runtime Compose, Kubernetes, Helm, or staging environment are provided.

## 9. Distributed Environment Requirements

This service supports multi-instance deployment. All components must be stateless.

| Component | Phase 1 requirement | Responsibility |
|------|---------|------|
| PostgreSQL 16.x | Primary/replica | Main storage |
| Redis 7.x | Sentinel or Cluster | Session storage + distributed lock + idempotent deduplication |
| Object storage | LocalFile (development) / MinIO / cloud provider S3 | Skill package files + pre-packaged zip |
| Ingress | Nginx Ingress Controller | Routing distribution + TLS termination |

## 10. Recommended Phase 1 Technical Decisions

- ORM: Spring Data JPA (Hibernate)
- API documentation: Springdoc OpenAPI
- Object storage: LocalFile by default in development. Integration test/production use the MinIO / AWS S3 compatible interface.
- Asynchronous tasks: Spring Events + asynchronous thread pool. Add an MQ later if the complexity requires it.
- Cache/Session: Spring Session + Redis
- Database migration: Flyway
- Authentication: Spring Security OAuth2 Client (Phase 1: GitHub)

## 11. Repository / Query Boundary Conventions

To reduce the cognitive cost of "assembling read models directly in the application layer" and "mixing repository styles", the backend follows the rules below:

### 11.1 Domain Repository Port

- Located in `skillhub-domain`
- Serves aggregate read/write, state transitions, and rule checks
- The domain service can depend on it directly
- Return values are mainly domain objects and domain query semantics. The current code may continue to use Spring Data `Page` / `Pageable`. This is an accepted trade-off for now. It does not mean all new read models should extend this pattern.

Use cases:

- `SkillRepository`, `ReviewTaskRepository`, `PromotionRequestRepository`
- The domain rule needs to read or persist the aggregate itself
- The core value of a use case is "changing state", not "assembling a response"

### 11.2 App Query Repository

- Located in `skillhub-app/repository`
- Serves the read models that the controller / app service needs, not domain write rules
- Input is usually a list of domain objects, paged result content, or a set of stable IDs
- Output is usually a presentation model such as a DTO, summary card, inbox item, or admin list row

Use cases:

- Needs to join the results of multiple repositories / services
- Needs presentation projection, compatibility layer mapping, legacy field snapshot backfill, or JSON extraction
- The same kind of read-model assembly logic is reused by multiple app services / controllers

Current examples:

- `GovernanceQueryRepository`
- `MySkillQueryRepository`
- `ProfileReviewQueryRepository`

### 11.3 App Service

- Located in `skillhub-app/service`
- Owns workflow semantics, not low-level data assembly details
- Can call the domain service, domain repository port, and app query repository at the same time
- Should express "what this entry does" first, not "how this entry assembles a DTO"

Allowed:

- Parse filter conditions, pagination parameters, and platform roles
- Choose which domain workflow to call
- Call the query repository to assemble the final read model

Discouraged:

- Writing repeated batch user lookup, namespace join, version projection, or JSON field extraction in the app service
- Letting multiple app services each copy the same summary/inbox/list row assembly code

### 11.4 Direct Persistence Access

- Allowed only in a few cases, for example highly specialized search SQL, special admin retrieval, or transitional compatibility layer adaptation
- Keep these entries as centralized as possible. Use naming or package docs to make clear "why it does not use a domain repository port or an app query repository".

### 11.5 Selection Rules

For a new read use case, decide in this order:

1. If it mainly serves state transitions or domain rule checks, put it in the domain repository port / domain service first.
2. If it mainly serves page, list, or detail response assembly and needs to join multiple sources, create an app query repository first.
3. If it is only a thin single-aggregate read with no extra projection or join, the app service can call the existing domain repository/query service directly.
4. If you must write SQL or use `EntityManager` directly, explain the reason and the boundary in the class comment. This prevents it from becoming the default pattern.
