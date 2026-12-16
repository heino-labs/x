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

## Change backend settings

- **Docker:** add the variable under `backend` → `environment` in `docker-compose.yml`, then run `make docker-up`. Setting it only in `.env` has no effect unless that file already uses it.
- **Local development:** set it in the shell or in `server/skillhub-app/src/main/resources/application-local.yml`, then restart the backend.

Never commit passwords or keys.

## Security scanning

Scanning is on by default. If it is off, new `PUBLIC` and `NAMESPACE_ONLY` uploads are refused.

| Setting | Default | Purpose |
| --- | --- | --- |
| `SKILLHUB_SCANNER_POLICY_PRESET` | `balanced` | Or `strict`, `permissive` |
| `SKILLHUB_SCANNER_FAIL_ON_SEVERITY` | `high` | Lowest level that is not `SAFE`; also controls [automatic approval](skillhub/guide/namespace.md#automatic-approval) |
| `SKILLHUB_SCANNER_USE_OSV` | `true` | Check known vulnerabilities; needs access to `api.osv.dev` |
| `SKILLHUB_SCANNER_USE_LLM` | `false` | AI analysis; sends skill content to an outside service and may cost money |

For AI analysis, also set `SKILLHUB_SCANNER_LLM_PROVIDER` on the backend and `SKILL_SCANNER_LLM_API_KEY` in `.env`. For all options, see the [scanner configuration](../scanner/docs/configuration.md).

If scans fail, check the scanner:

```bash
docker compose ps skill-scanner
docker compose logs --since=10m --tail=100 skill-scanner
```

## Suite bundles

[Bundle import](skillhub/guide/skill-publish.md#import-a-suite-from-local-files) can be previewed but not confirmed by default. To enable it, set both on the backend:

```bash
SKILLHUB_SUITE_BUNDLE_CONFIRMATION_ENABLED=true
SKILLHUB_SUITE_REVIEW_WRITES_ENABLED=true   # Already set in docker-compose.yml
```

## Avatar moderation

A `SUPER_ADMIN` sets this at `/dashboard/admin/system-config`. Manual review is on and automatic checking is off by default, which is enough for most internal use.

Automatic checking sends images to Xfyun or Aliyun and may cost money. Set the provider on the backend before turning it on:

```bash
SPRING_APPLICATION_JSON='{"skillhub":{"avatar":{"moderation":{"provider":"aliyun","aliyun":{"access-key-id":"YOUR_ID","access-key-secret":"YOUR_SECRET"}}}}}'
```

For Xfyun, use `"provider":"xfyun"` and `"xfyun":{"app-id":"…","access-key-id":"<APIKey>","access-key-secret":"<APISecret>"}`. Xfyun sends the secret in the URL, so do not log outgoing requests.

If the variable is already set, merge the values into it. Then upload a new avatar to a shared test skill to check that it works; old avatars are not checked again.

## Homepage picks and collections

A `SUPER_ADMIN` manages these under **Account menu → System settings → Picks & collections**:

1. Edit and reorder picks or collections.
2. **Save draft**, then **Preview**. Visitors see no change yet.
3. **Publish configuration**.

Only public, published skills can be shown. Limits: 24 picks, 12 collections and 24 skills per collection. If someone else saved first, load the latest version and redo your change.

## Integrate with the API

Choose an exact version first, then download it:

```http
GET /api/v1/skills/{namespace}/{slug}/resolve?version=1.2.0
GET /api/v1/skills/{namespace}/{slug}/versions/1.2.0
GET /api/v1/skills/{namespace}/{slug}/versions/1.2.0/download
```

- Use `version` or `tag`, not both. Ranges such as `^1.2.0` are not supported.
- A download returns a ZIP or a `302` redirect. Do not send the registry token to the redirect address.
- If a version is unavailable, stop; do not switch to another one silently.
- HT PLUS does not run skills. For an audit trail, save `versionId` and `complianceSnapshot.digest` (may be empty) in your own execution log.

The full API description is at `/v3/api-docs` on the backend.

## Test and build

```bash
make test
make build
```

Use `make test-backend-app` for backend application tests, to avoid dependency modules using old artifacts from the local repository.

## Operator FAQ

### How do I back up data?

Back up PostgreSQL and the configured skill storage. Local development uses the volumes declared in `docker-compose.yml`; S3-compatible storage needs the corresponding bucket and objects. Keep database and object snapshots consistent and verify restoration in an isolated environment.

### What authentication methods are supported?

Local accounts and configured OAuth2 providers are supported. Preset registrations include GitHub, GitLab, Feishu, and DingTalk; the login page and `/api/v1/auth/methods` describe available methods on your instance. Extensibility does not mean LDAP/SAML are built in.

### Is there a size limit for skill packages?

The default limit is **100MB**. This can be adjusted via configuration:

```yaml
# application.yml
spring:
  servlet:
    multipart:
      max-file-size: 100MB
      max-request-size: 100MB
skillhub:
  publish:
    max-package-size: 104857600
```

Also check proxy body and Scanner upload limits; multipart settings alone do not bypass package validation.

### How do I configure HTTPS?

Local development runs over HTTP. If you put a reverse proxy in front of the web UI, terminate TLS there, preserve the original Host and forwarded protocol, set `SKILLHUB_PUBLIC_BASE_URL`, and validate login and cookies.

### How do I monitor HT PLUS?

The base configuration exposes `/actuator/health` and `/actuator/info`. `/actuator/metrics` is not the Prometheus text endpoint; neither that endpoint nor Prometheus export is enabled by default in the base configuration. Correlate logs and audit events using `requestId`.

### Does it support multi-tenancy?

HT PLUS achieves logical multi-tenant isolation through namespaces. Each namespace acts as a tenant with its own members, permissions, and skill packages.

For physical isolation, you can deploy a separate HT PLUS instance for each tenant.

### How do I upgrade HT PLUS?

Update the source checkout and dependencies, back up the local database and skill storage, then restart `make dev-all`. Flyway migrations run during backend startup. After upgrading, verify health, login, and representative skill operations; rolling back code alone is not necessarily a database rollback.

### What is the recommended deployment method? Can I pull the images and deploy manually?

Use `make dev-all` from this repository. There is no release image or single-server Compose path. Preserve the local data volumes when you need to keep your data.

### After startup, I enter the correct username and password but get redirected back to the login page?

Inspect the login and subsequent identity requests in browser developer tools. Check the configured public URL, proxy forwarding, cookies, and backend session configuration, then correlate `requestId` with server logs. This symptom alone does not identify a password or database failure. Do not clear PostgreSQL volumes as a login troubleshooting step.

### How do I change the admin password? Why don't my config changes take effect?

`BOOTSTRAP_ADMIN_PASSWORD` initializes an account. `BootstrapAdminInitializer` preserves existing credentials, so changing this variable or recreating containers does not reset an existing password. Use the instance password-change/reset flow and configure SMTP for email verification. Do not delete users or database contents to reinitialize credentials.

### How do I hide or remove third-party SSO login options on the login page?

Login entries are config-driven: `/api/v1/auth/methods` only returns registrations that have a real client id. When a client id is empty or contains `placeholder`, that entry never reaches the login page.

So there are two ways to hide one:

- Leave the matching environment variable unset (for example, omit `OAUTH2_FEISHU_CLIENT_ID`). No config file change needed.
- Or edit `application.yml` and comment out or delete the relevant registration block (`github`, `gitlab`, `feishu`, `dingtalk`) under `spring.security.oauth2.client.registration`, along with its `provider` section. Spring Boot then won't create that registration at startup.

### Can skills still be uploaded or published with scanning disabled?

Disabling the scanner stops the scanner service and turns off registry scanning. For **ordinary new uploads**, `PUBLIC` or `NAMESPACE_ONLY` is rejected while scanning is disabled. A `PRIVATE` upload can remain in `UPLOADED` and still requires confirmation to publish. Upload success does not mean publication; do not repeatedly upload the same version to bypass this prerequisite.

Expanding the visibility of an already published private skill is a separate path. A qualifying scan report for its latest version may be reused, allowing visibility review even while the scanner is disabled. Without a reusable report, scanning must be restored first. See [scanning](#security-scanning) for report conditions and diagnostics; disabling the scanner does not imply that every action on an existing version is unavailable.

Sources: [new-upload rules](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillPublishService.java), and [visibility-change rules](../server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/service/SkillVisibilityService.java).

### Is HT PLUS's security scanning (Skill Scanner) developed in-house by iFLYTEK? What license does it use?

HT PLUS has built-in security scanning. The scanner integration, task orchestration, audit persistence, and deployment integration are implemented by the iFLYTEK team; the underlying scanning service uses Cisco's [cisco-ai-skill-scanner](https://github.com/cisco-ai-defense/skill-scanner) (Apache License 2.0, copyright Cisco).

### Which version of cisco-ai-skill-scanner does HT PLUS use?

`scanner/Dockerfile` pins `cisco-ai-skill-scanner==2.1.0`. The Scanner image uses glibc Linux and supports `linux/amd64` and `linux/arm64`.

### Should the Scanner use upload mode or local mode?

The local Compose stack uses `upload` mode and sends skill packages through `POST /scan-upload`. `SKILLHUB_SCANNER_MAX_UPLOAD_SIZE_BYTES` controls the upload limit; its default is `110100480` bytes (105 MiB).

Use `local` mode only when the Server and Scanner can see the same directory at the **same path**. Both services must share the mount, and the Scanner must allow that root; for the standard path, set `SKILL_SCANNER_ALLOWED_ROOTS=/tmp/skillhub-scans`.

### How should I roll out the Scanner 2.1.0 upgrade?

First deploy the Server release that is compatible with the 2.1.0 protocol. While the old Scanner is still running, drain and remove every old Server instance and its in-flight scans. Then upgrade the Scanner and verify `/health` plus one upload-mode scan. Do not connect an old Server to Scanner 2.1.0.

During the mixed-version window, keep AI Defense disabled in both upload and local modes (the default is `SKILLHUB_SCANNER_USE_AI_DEFENSE=false`). If AI Defense must remain enabled before the upgrade, configure its credential directly in the old Scanner environment using the variable supported by that Scanner version; never put an AI Defense key in URL query parameters or request bodies.

### How many files can a skill package contain? What if I hit the file-count limit?

The default limit is **100 files** (this is separate from the 100MB size limit). To raise it, change the `skillhub.publish.max-file-count` setting, or override it via an environment variable at deploy time:

```bash
SKILLHUB_PUBLISH_MAX_FILE_COUNT=500
```

Restart the backend after changing the environment variable; configuration is read at startup.

### Which PostgreSQL versions does HT PLUS support?

Compose and the one-click installer default to PostgreSQL 16 (`postgres:16-alpine`). For a verified version, use an external PostgreSQL 16/17 instance.

- Verified: PostgreSQL 16 and 17. The backend tests run on each version: fresh Flyway migrations, `validate`, compatibility with migration history and checksums written by Flyway 9.22.3 in earlier releases, an upgrade of a populated older schema, application startup and the database-backed workflow tests.
- Not verified: PostgreSQL 15 and earlier, and PostgreSQL 18 and later.

To use PostgreSQL 17, set `POSTGRES_IMAGE` (for example `postgres:17-alpine`) or connect to an external PostgreSQL 17 instance. An existing PostgreSQL 16 data directory cannot be reused by 17; a major-version move needs `pg_dump`/`pg_restore` or `pg_upgrade`, rehearsed on a copy first.

### Does HT PLUS support MySQL?

Currently only PostgreSQL is supported; MySQL is not supported.

### How do I check the HT PLUS version? How do I customize it (e.g. change the logo)?

- Check the CLI version: `htplus version`.
- The backend version comes from the current source checkout and Maven build metadata.
- To customize the logo or branding, edit the source and restart the local dev servers.

### The web page loads, but login or register requests fail?

In local development, the web dev server proxies API requests to the backend on `http://localhost:8888`. If the page loads but API requests fail, check that the backend is running, inspect its log under `.dev/server.log`, and confirm the proxy target and port in the web configuration.

### Why doesn't my configuration change take effect?

Backend configuration is read at startup. After changing `application-local.yml` or environment variables, restart the backend with `make dev-server-restart`. Frontend environment variables are read when the dev server starts, so restart `make dev-web` as well.

### Startup fails with `bind: address already in use` (a port is taken). What should I do?

Local development uses port `3000` for the web UI and `8888` for the backend. Find the process with `lsof -i :3000` or `lsof -i :8888`. Stop it, or change the corresponding port in the Makefile or your local environment and update `SKILLHUB_PUBLIC_BASE_URL` if redirects depend on it.

### What external dependencies does HT PLUS require at runtime?

PostgreSQL and Redis are required. `docker-compose.yml` runs both locally, along with MinIO for S3-compatible object storage. Object storage supports both `local` and S3, controlled by `SKILLHUB_STORAGE_PROVIDER`; S3 settings use `SKILLHUB_STORAGE_S3_*`. Only PostgreSQL is supported as the database — MySQL is not.

### What should I do when PostgreSQL reports `operation not permitted` while writing `postmaster.pid` or `pg_wal`?

The local Compose stack uses a Docker named volume (`postgres_data`), so host-directory permissions normally do not need manual changes. This error is more common after replacing that volume with a host bind mount. Prefer the named volume; if a bind mount is required, identify the effective PostgreSQL image and set the data-directory owner to the UID/GID reported by that image. On RHEL/CentOS also check SELinux, and avoid network filesystems without full POSIX permission semantics.

### How does an account created through OAuth (GitHub / GitLab, etc.) get admin rights?

External sign-in first follows the existing admission policy. A newly created external account with status `ACTIVE` can receive a configured platform role when the provider supplies a verified email and an enabled initial-role rule matches it. Without a matching rule, no platform-management role is granted automatically. Rules apply only during new-account creation; they do not update existing accounts or merge accounts with the same email. Existing accounts use user management with the required platform permissions; only a super administrator (`SUPER_ADMIN`) may grant that role.

For account and credential concepts, see [Accounts and access tokens](skillhub/guide/account-access.md). The applicable rule conditions are defined by the [initial-role service](../server/skillhub-auth/src/main/java/com/iflytek/skillhub/auth/settings/InitialExternalRoleGrantService.java), and the [account creation flow](../server/skillhub-auth/src/main/java/com/iflytek/skillhub/auth/identity/IdentityBindingService.java).

A `USER_ADMIN` can manage user status and assign platform roles other than `SUPER_ADMIN`, but cannot grant `SUPER_ADMIN` to any account or change the role of an existing `SUPER_ADMIN`. Only a `SUPER_ADMIN` can perform those two operations.

### What should I do if local development fails to start?

When `make dev-all` fails to start the backend, detailed error messages will be displayed. Common issues:

#### 1. Maven dependency download failed (network timeout)

**Symptoms**: Backend logs show `Could not transfer artifact` or connection timeout

**Solution**: Configure Aliyun mirror

```bash
# Copy the project's built-in mirror configuration to user directory
mkdir -p ~/.m2
cp server/.mvn/settings.xml ~/.m2/settings.xml
```

Or manually create `~/.m2/settings.xml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<settings>
  <mirrors>
    <mirror>
      <id>aliyun</id>
      <url>https://maven.aliyun.com/repository/public</url>
      <mirrorOf>central</mirrorOf>
    </mirror>
  </mirrors>
</settings>
```

Reference: [Aliyun Maven Mirror Configuration Guide](https://maven.aliyun.com/mvn/guide)

#### 2. Java version mismatch

**Symptoms**: `Unsupported class file major version` or `java.lang.NoSuchMethodError`

**Solution**: Install Java 21+

```bash
# macOS
brew install openjdk@21

# Verify version
java -version
```

#### 3. Port already in use

**Symptoms**: `Port 8888 already in use`

**Solution**:

```bash
# Find the process using the port
lsof -i :8888

# Terminate the process
# Identify the process owner and stop it through its service manager
```

#### 4. View detailed logs

If the above solutions don't help, check the backend logs:

```bash
make dev-logs SERVICE=backend
# Or view directly
cat .dev/server.log
```

## Removed delivery methods

Kubernetes, Helm, staging, release images, the `runtime.sh` installer, `compose.release.yml`
and the release environment variable template have all been removed from the repository; do not run these commands from old documents.
