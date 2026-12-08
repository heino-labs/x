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
- The data volume is managed by `docker-compose.yml`; use `make docker-reset` to clear the data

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

Each backup is checked with `pg_restore --list` before old backups are deleted.

- `scripts/docker-backup-verify.sh [STAMP]` restores a backup into a throwaway container and counts the main tables. It does not touch the running stack. Run it after each change to the stack, and regularly.
- `scripts/docker-restore.sh STAMP` replaces the running database and storage with a backup. It asks for confirmation.
- `backups/` is on the same disk as the stack. Copy it to another machine or a network share; a disk failure loses both.

`backups/` is ignored by Git.

## Company LAN

The Docker stack runs without the `local` profile, so mock authentication and the local dev accounts are off. Only the web port is open to the LAN; the backend port listens on `127.0.0.1`.

- Copy `.env.example` to `.env` and set the required secrets before `make docker-up`.
- `seed/company-users.csv` lists the company accounts (Git ignores it; see `seed/company-users.example.csv`). The backend creates the missing accounts at startup with the passwords from `.env`. It never changes an existing account: change passwords and roles in the web UI.
- To change `POSTGRES_PASSWORD` on an existing volume, run `ALTER USER skillhub PASSWORD '...'` in the postgres container first, then update `.env` and restart.
- The stack serves HTTP. Session cookies and passwords cross the LAN in clear text; put TLS in front of Caddy if the network is not trusted.

## Test and build

```bash
make test
make build
```

Use `make test-backend-app` for backend application tests, to avoid dependency modules using old artifacts from the local repository.

## Removed delivery methods

Kubernetes, Helm, staging, release images, the `runtime.sh` installer, `compose.release.yml`
and the release environment variable template have all been removed from the repository; do not run these commands from old documents.
