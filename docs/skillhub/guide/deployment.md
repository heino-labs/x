# Run HT PLUS Locally

HT PLUS runs from this repository. There are no release images, installers,
Kubernetes manifests, Helm charts, staging environments, or single-server
release Compose files.

## Prerequisites

- Docker and Docker Compose
- Java 21
- Node.js 22.13+ (22.x) or 24.x, and the pnpm version declared in `web/package.json`

## Start

Run the complete stack in Docker:

```bash
make docker-up
```

Open `http://localhost:3000`. The backend API listens on `http://localhost:8888` (set `BACKEND_PORT` in `.env` to change it).
The bootstrap admin is `admin` / `ChangeMe!2026`; override it with
`BOOTSTRAP_ADMIN_PASSWORD`.

For host-based development with only dependencies in Docker:

```bash
make dev-all
```

## Stop and reset

```bash
make docker-down
make docker-reset
```

For host-based development use `make dev-all-down` and `make dev-all-reset`.
Reset targets remove local data volumes; use them only when you intend to
discard the local database and object storage.

## Configuration

- Backend local profile: `server/skillhub-app/src/main/resources/application-local.yml`
- Dependency services: `docker-compose.yml` and local environment variables
- Frontend: `web/.env*` or environment variables supplied when starting the dev server

Configure object storage and email in the backend configuration and local environment variables.

## Tests

```bash
make test
make build
```
