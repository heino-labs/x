<div align="center">
  <img src="./skillhub-logo.svg" alt="HT PLUS Logo" width="120" height="120" />
  <h1>HT PLUS</h1>
  <p>A self-hosted registry for agent skill packages (<code>SKILL.md</code>).</p>
</div>

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](./LICENSE)
[![Backend tests](https://github.com/heino-labs/x/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/heino-labs/x/actions/workflows/backend-tests.yml)

HT PLUS lets a team publish, version, review, search and install agent skills on its own infrastructure.

- Skills are grouped in namespaces (team or `@global`) with Owner / Admin / Member roles.
- Versions use semantic versioning, with tags such as `beta` and `stable` and a `latest` pointer.
- Publishing goes through review; uploads are checked by a security scanner.
- Governance actions are written to an audit log.
- Search, stars, ratings and download counts.
- API tokens are stored hashed.
- A CLI (`htplus`) installs skills into agents such as Codex and Claude Code.

## Documentation

- [User guide](docs/skillhub/index.md) and [quickstart](docs/skillhub/quickstart.md)
- [CLI reference](cli/README.md)
- [Skill Suites](docs/skillhub/guide/skill-suites.md) and [Suite Bundle import](docs/skillhub/guide/suite-bundle.md)
- [Deployment](docs/skillhub/guide/deployment.md) and [local run reference](docs/09-deployment.md)
- [Architecture and design docs](docs/)
- [Engineering specs](.htplus/spec/index.md) for contributors
- [Python REST API examples](examples/python)

## Run with Docker

```bash
cp .env.example .env
# Set SKILLHUB_DOWNLOAD_ANON_COOKIE_SECRET (required): openssl rand -hex 32
make docker-up
```

- Web UI: `http://localhost:3000` (`WEB_PORT`)
- Backend API: `http://127.0.0.1:8888` (`BACKEND_PORT`)

Services: PostgreSQL, Redis, the skill scanner, the backend, the web UI and a backup job.

Accounts are created at startup:

- From `seed/company-users.csv` (format: `seed/company-users.example.csv`), with the passwords in
  `SKILLHUB_COMPANY_USERS_PASSWORD` and `SKILLHUB_COMPANY_USERS_ADMIN_PASSWORD`.
- Optionally, a one-time admin for an empty database: set `BOOTSTRAP_ADMIN_ENABLED=true` and
  `BOOTSTRAP_ADMIN_PASSWORD`. Turn it off again after the first login.

Commands:

| Command | Action |
|---|---|
| `make docker-down` | Stop the stack |
| `make docker-reset` | Stop the stack and delete its data volumes |
| `make docker-backup` | Run a backup now |
| `make docker-monitoring-up` / `-down` | Start / stop Prometheus (`9090`) and Grafana (`3001`) |

### Company skills

Skills in [`builtin-skills/skills/`](./builtin-skills/README.md) are published to `@global` when the backend starts.
Add a folder with a `SKILL.md` and restart the backend.

### Backups

The `backup` service writes a PostgreSQL dump and a storage archive to `backups/` at startup and then every
`BACKUP_INTERVAL_SECONDS` (default 86400). Files older than `BACKUP_RETENTION_DAYS` (default 7) are deleted.

Restore is manual: stop the backend, restore the dump with `pg_restore`, and unpack the storage archive into the storage volume.

### Monitoring

Prometheus and Grafana are in the `monitoring` Compose profile. The example setup does not collect metrics yet:

- The backend exposes only the `health` and `info` Actuator endpoints by default (`SKILLHUB_ACTUATOR_EXPOSURE_INCLUDE`).
- `/actuator/prometheus` requires the `SUPER_ADMIN` or `AUDITOR` role, and the example scrape config has no credentials.

Grafana's admin password defaults to `admin`; set `GRAFANA_ADMIN_PASSWORD` before exposing it.

## CLI

```bash
npm install -g @htplus/skillhub      # or: npx @htplus/skillhub@latest <command>

htplus login --token sk_xxx --registry https://skillhub.your-company.com
htplus search pdf
htplus install pdf-parser --agent codex
htplus list
```

Publish any folder that contains a `SKILL.md`:

```bash
SKILLHUB_REGISTRY=https://skillhub.your-company.com SKILLHUB_TOKEN=<token> \
  npx @htplus/skillhub@latest publish ./path/to/skill
```

See the [CLI guide](docs/skillhub/guide/cli.md) for the supported agents and all commands.

## Development

Requirements:

- Docker with Docker Compose
- Java 21
- Node.js `^22.13.0 || >=24` and the pnpm version from `web/package.json`
- Bun, for the CLI only

```bash
make dev-all        # Compose services, then backend and web on the host
make dev-all-down   # stop everything
make dev-all-reset  # delete dev data volumes and restart
make help           # list all targets
```

- Web UI: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- Scanner: `http://localhost:8000`

The backend runs with the `local` profile:

- Mock users `local-user` and `local-admin` (`SUPER_ADMIN`) are selected with the `X-Mock-User-Id` header.
- A bootstrap admin `admin` is enabled. Its password is `ChangeMe!2026` unless `BOOTSTRAP_ADMIN_PASSWORD` is set.
  Set `BOOTSTRAP_ADMIN_ENABLED=false` to disable it.

### Tests and builds

```bash
make test               # backend and web tests
make test-backend-app   # skillhub-app tests and the modules it depends on
make build-backend-app
```

Do not run `./mvnw -pl skillhub-app clean test` without `-am`.
Maven would use stale sibling-module artifacts from `~/.m2`, which gives misleading compile errors.

### API types

The web client's OpenAPI types are committed. After changing a backend API:

```bash
make generate-api                       # regenerate the types
./scripts/check-openapi-generated.sh    # starts dependencies and the backend; fails if the types are stale
```

### Upload allowlist

Allowed file extensions for skill packages default to `SkillPackagePolicy.ALLOWED_EXTENSIONS`
([source](./server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/validation/SkillPackagePolicy.java)).
`SKILLHUB_PUBLISH_ALLOWED_FILE_EXTENSIONS` replaces that list; it does not add to it:

```bash
SKILLHUB_PUBLISH_ALLOWED_FILE_EXTENSIONS=.md,.json,.xsd,.xsl,.dtd,.docx,.xlsx,.pptx
```

### Smoke test

```bash
./scripts/smoke-test.sh http://localhost:8080
```

| Variable | Use |
|---|---|
| `ACTUATOR_BASE_URL` | Actuator is on a different host or port |
| `SMOKE_ADMIN_USERNAME`, `SMOKE_ADMIN_PASSWORD` | Run the admin checks (skipped when unset) |
| `SMOKE_ADMIN_CHECKS=false` | Never run the admin checks |

## Architecture

<div align="center">
  <img src="./docs/skillhub/public/diagrams/architecture-overview.png" alt="HT PLUS architecture" width="900" />
</div>

| Part | Stack |
|---|---|
| Backend (`server/`) | Spring Boot 3.2.3, Java 21, multi-module Maven: `app`, `domain`, `auth`, `search`, `storage`, `infra`, `notification`, `github-sync` |
| Data | PostgreSQL with Flyway migrations; PostgreSQL-based search; Redis for HTTP sessions |
| Package storage | Local filesystem (default) or S3-compatible storage (`SKILLHUB_STORAGE_PROVIDER`) |
| Web (`web/`) | React 19, TypeScript, Vite, TanStack Router and Query, Tailwind CSS, Radix UI, i18next (English, Vietnamese, Japanese) |
| CLI (`cli/`) | TypeScript, built with Bun; published as `@htplus/skillhub` |
| Scanner (`scanner/`) | Python security scanner for uploaded packages |
| GitHub sync (`github-sync-go/`) | Go worker that imports skills from GitHub repositories |

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Report bugs in [Issues](https://github.com/heino-labs/x/issues) and ask questions in [Discussions](https://github.com/heino-labs/x/discussions).

## License

[Apache License 2.0](./LICENSE)
