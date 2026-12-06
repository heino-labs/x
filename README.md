<div align="center">
  <img src="./skillhub-logo.svg" alt="HT PLUS Logo" width="120" height="120" />
  <h1>HT PLUS</h1>
  <p>An enterprise-grade, open-source agent skill registry — publish, discover, and manage reusable skill packages across your organization. </p>
  <p><a href="./docs/skillhub/quickstart.md">Getting started · Use your first skill in Codex</a></p>
</div>

<div align="center">

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](./LICENSE)
[![Backend tests](https://github.com/heino-labs/x/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/heino-labs/x/actions/workflows/backend-tests.yml)
[![Java](https://img.shields.io/badge/java-21-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/projects/jdk/21/)
[![React](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black)](https://react.dev)

[![GitHub Stars](https://img.shields.io/github/stars/heino-labs/x?style=social)](https://github.com/heino-labs/x/stargazers)
[![GitHub Watchers](https://img.shields.io/github/watchers/heino-labs/x?style=social)](https://github.com/heino-labs/x/watchers)

</div>

<div align="center">

English

</div>

---

HT PLUS is a self-hosted platform that gives teams a private,
governed place to share agent skills. Publish a skill package, push
it to a namespace, and let others find it through search or
install it via CLI. Built for on-premise deployment behind your
firewall, with the same polish you'd expect from a public registry.

> ⭐ If HT PLUS fits your team, **star** the repo to help other teams find it, and **Watch → Custom → Releases** to get notified when a new version ships.

## Share Great Skills

Great Skills become more valuable when they are shared. If you have a Skill that has
proved useful in real work or everyday life, share it with the HT PLUS community and
help grow an open, practical Skill ecosystem. We welcome Skills for daily life, office
work, learning and research, travel and events, content creation, data analysis, and
software development—not only engineering workflows.

High-quality community contributions may join the curated starter collection, making new
HT PLUS deployments useful from day one. You do not need to finish the full adaptation
before joining in: [open an issue](https://github.com/heino-labs/x/issues/new/choose)
with the Skill's source and the problem it solves, or submit a PR by following the
[Skill sharing guide](./builtin-skills/README.md).

## Documentation

- **[User Guide](docs/skillhub/index.md)** — [English](docs/skillhub/quickstart.md): find, install, and use skills in your agent
- **[CLI reference](cli/README.md)** — Authentication, installation, upgrades, namespace synchronization, and local inventory
- **[Skill Suites](docs/skillhub/guide/skill-suites.md)** — Install a versioned collection and use its entry skill; [Suite Bundle import](docs/skillhub/guide/suite-bundle.md) is the separate authoring workflow
- **[Local deployment](docs/skillhub/guide/deployment.md)** — Run the registry locally with Docker Compose
- **[Engineering specs](.htplus/spec/index.md)** — Source development, checks, and documentation maintenance; [local run reference](docs/09-deployment.md) for local configuration
- **[Python Examples](./examples/python)** — Search, download, and publish skills via the REST API

## Governance and Safety

- **[Content Safety](docs/CONTENT_SAFETY.md)** — Package safety expectations,
  review and reporting controls, appeals, and child-safety responsibilities
- **[Security Policy](https://github.com/heino-labs/x/security/advisories/new)** —
  Private vulnerability reporting and coordinated disclosure

## Highlights

- **Self-Hosted & Private** — Deploy on your own infrastructure.
  Keep proprietary skills behind your firewall with full data
  sovereignty. One `make dev-all` command to get running locally.
- **Publish & Version** — Upload agent skill packages with semantic
  versioning, custom tags (`beta`, `stable`), and automatic
  `latest` tracking.
- **Discover** — Full-text search with filters by namespace,
  downloads, ratings, and recency. Visibility rules ensure
  users only see what they're authorized to.
- **Team Namespaces** — Organize skills under team or global scopes.
  Each namespace has its own members, roles (Owner / Admin /
  Member), and publishing policies.
- **Review & Governance** — Team admins review within their namespace;
  platform admins gate promotions to the global scope. Governance
  actions are audit-logged for compliance.
- **Social Features** — Star skills, rate them, and track downloads.
  Build a community around your organization's best practices.
- **Account Merging** — Consolidate multiple OAuth identities and
  API tokens under a single user account.
- **API Token Management** — Generate scoped tokens for CLI and
  programmatic access with prefix-based secure hashing.
- **CLI-First** — Native REST API and a first-party CLI for agent
  integrations.
- **Pluggable Storage** — Local filesystem for development, S3 /
  MinIO for optional object storage. Swap via config.
- **Internationalization** — Multi-language support with i18next: English, Vietnamese, and Japanese.

## Quick Start

Run the complete stack in Docker:

```bash
make docker-up
```

Open `http://localhost:3000`. The bootstrap admin is `admin` /
`ChangeMe!2026` (override with `BOOTSTRAP_ADMIN_PASSWORD`). Stop with
`make docker-down`; `make docker-reset` also removes local data volumes.

For host-based development, Docker Compose starts only the dependency services
while the backend and web UI run on the host:

```bash
make dev-all
```

See [Local Development](#local-development) for prerequisites and local users.

## Local data backup

The full Docker stack runs a backup service. It writes a PostgreSQL dump and a storage archive to `backups/` at startup and every 24 hours. It keeps 7 days by default.

- `BACKUP_INTERVAL_SECONDS` changes the interval.
- `BACKUP_RETENTION_DAYS` changes the retention.
- `make docker-backup` runs one backup now.

`backups/` is ignored by Git. Restore is a manual operation: stop the backend, restore the dump with `pg_restore`, and unpack the storage archive into the storage volume.

## HT PLUS CLI

Install and manage Agent skills from the command line:

```bash
# Install CLI
npm install -g @htplus/skillhub

# Or run directly
npx @htplus/skillhub@latest version

# Login
htplus login --token sk_xxx --registry https://skillhub.your-company.com

# Search and install skills
htplus search pdf
htplus install pdf-parser --agent codex

# List installed skills
htplus list
```

📖 Full guide: [docs/skillhub/guide/cli.md](docs/skillhub/guide/cli.md)

### Prerequisites

- Docker & Docker Compose for local dependency services
- For source development: Java 21, Node.js 22.13+ (22.x) or 24.x, and the pnpm version declared in `web/package.json`
- For CLI development: Bun (see [`cli/README.md`](cli/README.md))

### Local Development

```bash
make dev-all
```

> **For developers in China**: If Maven dependency download times out, configure Aliyun mirror. See [the local run reference](docs/09-deployment.md) for details.

Then open:

- Web UI: `http://localhost:3000`
- Backend API: `http://localhost:8080`

By default, `make dev-all` starts the backend with the `local` profile.
In that mode, local development keeps the mock-auth users below and also
creates a password-based bootstrap admin account by default:

- `local-user` for normal publishing and namespace operations
- `local-admin` with `SUPER_ADMIN` for review and admin flows

Use them with the `X-Mock-User-Id` header in local development.

The local bootstrap admin is enabled by default in `application-local.yml`:

- username: `admin`
- password: `ChangeMe!2026`
- To disable it, set `BOOTSTRAP_ADMIN_ENABLED=false` before starting the backend.

Stop everything with:

```bash
make dev-all-down
```

Only when deliberately discarding local dependency data, reset with:

```bash
make dev-all-reset
```

Run `make help` to see all available commands.

Useful backend commands:

```bash
make test
make test-backend-app
make build-backend-app
```

Do not run `./mvnw -pl skillhub-app clean test` directly under `server/`.
`skillhub-app` depends on sibling modules in the same repo, and a standalone clean build
can fall back to stale artifacts from the local Maven repository, which surfaces misleading
`cannot find symbol` and signature-mismatch errors. Use `-am`, or the `make test-backend-app`
and `make build-backend-app` targets above.

For the full development workflow (local dev → PR), see [the engineering specs](.htplus/spec/index.md).

### API Contract Sync

OpenAPI types for the web client are checked into the repository.
When backend API contracts change, regenerate the SDK and commit the
updated generated file:

```bash
make generate-api
```

For a stricter end-to-end drift check, run:

```bash
./scripts/check-openapi-generated.sh
```

This starts local dependencies, boots the backend, regenerates the
frontend schema, and fails if the checked-in SDK is stale.

### Upload Allowlist Override

Skill package upload validation uses the default extension allowlist from
[`SkillPackagePolicy.java`](./server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/validation/SkillPackagePolicy.java).
`SkillPublishProperties` uses that same list by default for
`skillhub.publish.allowed-file-extensions`.

If you need to replace the default allowlist at runtime, set:

```bash
SKILLHUB_PUBLISH_ALLOWED_FILE_EXTENSIONS=.md,.json,.xsd,.xsl,.dtd,.docx,.xlsx,.pptx
```

Spring Boot binds this environment variable to
`skillhub.publish.allowed-file-extensions`. When set, it replaces the default
allowlist instead of appending to it.

### Monitoring

Prometheus and Grafana are optional services in the `monitoring` profile of `docker-compose.full.yml`.

```bash
make docker-monitoring-up
make docker-monitoring-down
```

Prometheus uses port `9090` and Grafana uses port `3001`. Replace the example Grafana credentials before you expose it.

The default backend exposes only `health` and `info` Actuator endpoints. `/actuator/prometheus` also requires the `SUPER_ADMIN` or `AUDITOR` role. The example scraper has no credential. Configure metrics exposure and an authenticated scrape path before you expect metrics. Do not make management endpoints public to satisfy the example. Confirm that the scrape target is healthy and that metrics exist. Container startup alone is not monitoring coverage.

## Smoke Test

A lightweight smoke test script is available at [`scripts/smoke-test.sh`](./scripts/smoke-test.sh).

Run it against a local backend:

```bash
./scripts/smoke-test.sh http://localhost:8080
```

Local runs can keep using one backend URL. If Actuator is exposed on a separate
host or port, set a separate Actuator target:

```bash
ACTUATOR_BASE_URL=http://skillhub-server:8080 \
  ./scripts/smoke-test.sh https://skillhub.example.com
```

The health check requires an Actuator JSON response, so an HTML SPA fallback is
reported as a routing or target error instead of a successful health response.

Admin label-management smoke checks run only when current admin credentials are
supplied explicitly:

```bash
SMOKE_ADMIN_USERNAME=admin SMOKE_ADMIN_PASSWORD='current-password' \
  ./scripts/smoke-test.sh http://localhost:8080
```

Use `SMOKE_ADMIN_CHECKS=false` for persistent environments where only non-admin
smoke checks should run. The script no longer falls back to bootstrap admin
password defaults.

## Architecture

<div align="center">
  <img src="./docs/skillhub/public/diagrams/architecture-overview.png" alt="HT PLUS system architecture" width="900" />
</div>

**Backend (Spring Boot 3.2.3, Java 21):**
- Multi-module Maven project with clean architecture
- Modules: app, domain, auth, search, storage, infra
- PostgreSQL with Flyway migrations (16 by default, 17 verified)
- Redis for session management
- S3/MinIO for skill package storage

**Frontend (React 19, TypeScript, Vite):**
- TanStack Router for routing
- TanStack Query for data fetching
- Tailwind CSS + Radix UI for styling
- OpenAPI TypeScript for type-safe API client
- i18next for internationalization

## HT PLUS and the Agent Skills Ecosystem

HT PLUS is a **registry and governance platform** — not a skill collection.
It is complementary to open skill catalogs such as
[`anthropics/skills`](https://github.com/anthropics/skills): that repository
popularized the **Agent Skill format** (a `SKILL.md` with `name` / `description`
frontmatter plus supporting files) and ships a curated set of example skills.
HT PLUS is where your organization **hosts, versions, governs, and distributes**
those skills privately.

|  | [`anthropics/skills`](https://github.com/anthropics/skills) | **HT PLUS** |
|---|---|---|
| What it is | A curated collection of example Agent Skills + the format spec | A self-hosted registry & governance platform for skills |
| Layer | Content — the skills themselves | Infrastructure — hosting, versioning, discovery, access control |
| Hosting | Public GitHub repository | Your own infrastructure, behind your firewall |
| Versioning | Git history | Semantic versions, tags (`beta` / `stable`), `latest` tracking |
| Access control | Public | Namespaces, RBAC, review & audit logging |
| Distribution | Clone / copy files | Full-text search + CLI install |

Because HT PLUS speaks the same `SKILL.md` format, skills from `anthropics/skills`
— or any Agent Skill folder — publish straight into your registry:

```bash
# Grab a skill from an open collection...
git clone https://github.com/anthropics/skills

# ...and publish it into your private HT PLUS registry
export SKILLHUB_REGISTRY=https://skillhub.your-company.com
export SKILLHUB_TOKEN=YOUR_API_TOKEN
npx @htplus/skillhub@latest publish ./skills/<category>/<skill-name>
```

> ⚖️ **Licensing**: honor each skill's own license when republishing. Most skills in
> `anthropics/skills` are Apache 2.0, but the document skills (DOCX/PDF/PPTX/XLSX) are
> source-available rather than open source — check the skill's `LICENSE` before redistributing.

**In short: use collections like `anthropics/skills` for content, and HT PLUS to
distribute it across your organization under governance.**

## Agent integration

Install skills into any supported agent with the first-party CLI:

```bash
# Install for a specific agent
npx @htplus/skillhub@latest install my-skill --agent claude-code

# Or choose the target directory
npx @htplus/skillhub@latest install my-skill --dir ~/.claude/skills
```

See the [CLI reference](./cli/README.md) for supported agents and commands.

---

> 🌟 **Show & Tell** — Have you built something with HT PLUS? We'd love to hear about it!
> Share your use case, integration, or deployment story in the
> [**Discussions → Show and Tell**](https://github.com/heino-labs/x/discussions/categories/show-and-tell) category.

## Contributing

Contributions are welcome. Please open an issue first to discuss
what you'd like to change.

- Contribution guide: [`CONTRIBUTING.md`](./CONTRIBUTING.md)

## 📞 Support

- 💬 **Community Discussion**: [GitHub Discussions](https://github.com/heino-labs/x/discussions)
- 🐛 **Bug Reports**: [Issues](https://github.com/heino-labs/x/issues)

## License

Apache License 2.0
