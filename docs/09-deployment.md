# Local Run and Configuration

HT PLUS supports only local development run. It does not provide production deployment, image publishing, staging or a runtime installation script.
Use the `Makefile` and `docker-compose.yml` in the repository.

## Environment requirements

- Docker / Docker Compose: the full Docker stack, or the dependency services for host development mode
- Java 21
- Node.js 22.13+ (22.x) or 24.x, and the pnpm version declared in `web/package.json`

## Start and stop

The full stack runs in Docker:

```bash
make docker-up
make docker-down
```

- Web UI: `http://localhost:3000` (`WEB_PORT`)
- Backend API: `http://localhost:8888` (`BACKEND_PORT`)
- Default administrator: `admin` / `ChangeMe!2026`; you can override it with `BOOTSTRAP_ADMIN_PASSWORD`
- The data volume is managed by `docker-compose.full.yml`; use `make docker-reset` to clear the data

Host development mode (the backend and frontend run on the host, and Docker provides only the dependencies):

```bash
make dev-all
make dev-all-down
```

Use `make dev-all-reset` to clear the local dependency data.

## Configuration

- Backend local configuration: `server/skillhub-app/src/main/resources/application-local.yml`
- Dependency services: `docker-compose.yml` and local environment variables
- Frontend: `web/.env*` or environment variables injected at startup

Configure object storage and email in the backend configuration and local environment variables.

The backend publishes the company skills in `builtin-skills/` to `@global` and attaches their labels at startup (`SKILLHUB_COMPANY_SKILLS_DIR`); see [builtin-skills/README.md](../builtin-skills/README.md).

## Data backup

The full Docker stack runs a `backup` service. It writes a PostgreSQL dump and a storage archive to `backups/` at startup and every 24 hours. It keeps 7 days by default.

- `BACKUP_INTERVAL_SECONDS` changes the interval.
- `BACKUP_RETENTION_DAYS` changes the retention.
- `make docker-backup` runs one backup now.

`backups/` is ignored by Git. Restore is a manual operation: stop the backend, restore the dump with `pg_restore`, and unpack the storage archive into the storage volume.

## Test and build

```bash
make test
make build
```

Use `make test-backend-app` for backend application tests, to avoid dependency modules using old artifacts from the local repository.

## Removed delivery methods

Kubernetes, Helm, staging, release images, the `runtime.sh` installer, `compose.release.yml`
and the release environment variable template have all been removed from the repository; do not run these commands from old documents.
