# Deployment and runtime spec

Body reading and session handoff follow the [bounded reading rules](../workflow/context-reading.md). Select material by the trigger conditions on this page. Do not load the whole directory at once.

The Bootstrap administrator is for the first-start bootstrap. Do not use it as a shared delivery credential. For delivery, check the initialization switch, the credential source, and the access control after the first initialization. Check the configuration fields and behavior against the [authentication design](../../../docs/03-authentication-design.md) and the current startup implementation. Do not copy a default password.

## Scope

Read this when you change the local Compose setup, the runtime configuration, or health checks. This is an engineering-rule entry, not authorization to deploy. A read-only analysis does not start services.

## General principles

- First identify the target, the existing services, and the data volumes. Avoid impact on unrelated environments.
- Inject configuration from the environment or the existing configuration mechanism. Keep examples and real credentials separate. Do not output secrets in logs or reports.
- Check configuration, data migration, and rollback ability separately.
- A successful build, a config validation, a healthy service, and full business acceptance are different pieces of evidence. One does not replace another.
- Read the actual scripts and variable sources before you run. Do not guess command arguments, default addresses, or current environment state from documentation examples.

## HT PLUS conventions

- The local run entry is the full Docker stack `make docker-up`, or the host development mode `make dev-all`. The `local` profile enables mock authentication and the bootstrap administrator. There is no publication image, staging, Kubernetes, or Helm.
- For a configuration change, check the application binding, defaults, environment passthrough, and the actual effective path. A key that exists in a file does not mean the environment has adopted it.
- For data migration, state the backup, compatibility, and rollback limits. Rolling back the application image is not the same as rolling back the database.

## Conditional deep reading

| Condition | Source |
|---|---|
| Local Compose, configuration, and runtime | [Local run and configuration](../../../docs/09-deployment.md) |
| Local development environment | [Development workflow](../../../docs/dev-workflow.md), [Makefile](../../../Makefile) |
| Request correlation, logs, Trace integration | [Observability developer guide](../../../docs/observability-developer-guide.md) |
| Scanner service runtime and failure semantics | [Scanner operations guide](../../../docs/security-scanning.md) |
| Verification and reporting | [Testing and quality](../testing/index.md) |

## Boundaries to check

The repository supports local running only. If an old document or script still mentions staging, a runtime installer, or a publication Compose, do not use it as the basis for current operations. When you verify a configuration change, check the application binding, the build, and the related Smoke. Confirm authorization and impact scope before you operate on a real environment. In the verification report, write the environment, version, commands, and the actual observed results.

## Acceptance contract for configuration and runtime

A configuration change should track "declaration → application binding/default → Compose passthrough → actual process use". Distinguish build-time and runtime variables. A change to only the deployment manifest or template does not prove that the browser and the service have read the new value. Verify default, empty, invalid, and old-config compatibility for this change. For a sensitive value, prove only that it exists/takes effect. Do not print the content.

Answer these questions for the affected scope, and leave the steps in the related operations manual:

| Change | Compatibility and failure behavior to state | Acceptance evidence |
|---|---|---|
| Application change | Whether old and new API/CLI/frontend can coexist | Actual running version and key request results |
| Configuration or Secret | Whether the default changes, whether a restart is needed, whether the old configuration still works | Binding and passthrough check, effective behavior after start |
| Data migration | How old data upgrades, whether a failure blocks start or is recoverable, whether the old application can read the new schema | Isolated database upgrade test, migration records, and business assertions after the upgrade |
| Async tasks/external dependencies | How tasks continue during the switch, how repeated execution is handled, how a timeout failure is observed | State and side effects of the affected queue/task, not only the health endpoint |

Flyway is the schema-change entry, and backend startup runs migrations. For the specific rules, see the [database spec](../backend/database-guidelines.md) and the [local run manual](../../../docs/09-deployment.md). Therefore, the first start of a new application can itself change the database. Do not treat "start it and see" as a side-effect-free precheck. When incompatible fields or data conversion are involved, first state the application/migration order and the compatibility window. Do not write only "just roll back the image". A backup should have a corresponding restore method and verifiability. Restoring data, compensating side effects, and rolling back the application are different operations. Execute them within the existing authorization scope.

## Layered acceptance and close-out

### Example: change the Web sub-path configuration

This example shows how to apply the "configuration declaration to actual use" check. It is not a new deployment default. When `SKILLHUB_WEB_BASE_PATH`, the same-origin `SKILLHUB_WEB_API_BASE_URL`, or the public address is involved, read the [base path validation](../../../web/base-path-config.ts), the [Vite configuration](../../../web/vite.config.ts), and the frontend routing tests together.

| Representative input | Result to check |
|---|---|
| Web base `/skillhub/`, same-origin API base `/skillhub`, public address `https://skillhub.example.com/skillhub` | Paths match; generate static assets and routes with the prefix |
| Web base `/skillhub/`, same-origin API base `/other` | The config validation and the run entry reject it; do not silently use another API path |
| Web base `/api/` or `/foo/../bar/` | Reject a reserved prefix or a dot path; avoid masking server routes or a mismatch after path normalization |
| Root path `/` | Do not generate a duplicate sub-path location; static assets keep the root path |

Do not decide that the work is done after changing one environment variable. Also do not accept a public address path just because the string suffix matches. For example, `/other/skillhub` and `/skillhub` are not equivalent. An absolute URL of an independent API host is an allowed exception. Do not apply the same-origin path-equality rule to it.

Run the existing representative check from the repository root:

```bash
pnpm -C web test base-path-config
```

This test checks only the parameter constraints. It cannot prove that the browser, the OAuth callback, or the local Vite proxy actually works. When you need full HTTP verification, start the local Web and backend, then check the affected paths manually.

### Evidence layers

1. Static configuration and build: proves the configuration structure and that the artifact builds. Does not prove that deployment works.
2. Start and health: proves that the service is ready and the dependencies are connected. Does not prove permissions or the business loop.
3. Real business Smoke: checks the affected entry, read/write, permission denial, and result state. Isolate accounts and data with the [E2E/Smoke spec](../testing/e2e.md).
4. Record the environment, version, executed commands, observed results, and unverified content. Clean up only the resources created by this run.

Identify existing running environments and ports first. Do not kill a process that occupies a port just because an old workflow suggests it. Confirm the owner and the impact first. `make clean`, `make dev-all-reset`, and `make db-reset` include volume or local data cleanup. Do not use them as a routine retry after a failure.

Sources: [Makefile](../../../Makefile), [local run manual](../../../docs/09-deployment.md), [base path validation](../../../web/base-path-config.ts).
