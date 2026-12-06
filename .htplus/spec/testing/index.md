# Testing and Quality Entry

Body reading and session handoff follow the [bounded reading rules](../workflow/context-reading.md). Select material by the trigger conditions on this page. Do not load the whole directory at once.

Read this when you verify an implementation, design tests, work on CI, or accept a delivery. This directory explains how to select and run tests. The domain quality-guidelines explain the behavior that you must verify. Business expectations come from the formal design, the interfaces, and the acceptance criteria.

## Select checks by impact

Run the smallest related check first to get feedback. Then run the delivery checks for the impact scope of this change. For a cross-domain change, take the union of the checks. Run the commands in the table from the repository root. Check the specific test filter arguments against the current tools and the adjacent test cases. Do not guess.

| Change and risk | Check entry | Observable evidence to leave |
|---|---|---|
| Engineering spec and index | `python3 scripts/check-engineering-specs.py`; check the command sources and rule conflicts | Link targets, migration destinations, and check scope; this is not proof that the rules loaded successfully |
| Display text change only in existing translation resources | Check the resource syntax, key/interpolation consistency, and the related UI; if the layout can change, check long text and small screens | The display meaning and the resource consumption are correct; a spec validator cannot replace text verification |
| CLI help display string or documentation only | For source help strings, run the related help-output test and confirm the usage and exit semantics; for documentation only, check links and command sources | The actual help output or the document references; do not add unrelated frontend or backend builds |
| Frontend state, components, requests | `make typecheck-web`, `make lint-web`, `make test-frontend`; add `make build-frontend` for delivery | The affected behavior and error branches pass; do browser acceptance separately for visible changes |
| Backend application and domain rules | `make test-backend-app` | Test results for the current source and dependent modules, including the applicable reject/failure branches |
| Shared backend modules, build dependencies, broad contracts | `make test-backend` | Results for affected consumers and all modules |
| SQL, transactions, concurrency, migrations | Backend checks plus [Database and concurrency tests](./backend-testing.md) | Observe commit, rollback, races, and migration on real dependencies; a mock does not replace this |
| API contract or generated types | `make generate-api`, and `./scripts/check-openapi-generated.sh` when needed; check frontend types and consumers | The schema difference is reviewed; responses and error semantics have assertions |
| Identity, permissions, operational flows | Backend boundary tests + [Real E2E / Smoke](./e2e.md) | Allow and deny, cross-account/namespace isolation, and the final persisted state |
| CLI | `make lint-cli`, `make typecheck-cli`, `make test-cli`, `make build-cli` | Exit codes, output, state files, and subprocess behavior; see [CLI](../cli/index.md) |
| Configuration and containers | Affected builds + Smoke | Prove that the configuration takes effect separately from the business path; see [Deployment](../deployment/index.md) |
| CI and check scripts | [CI spec](./ci.md) + representative pass/fail/skip inputs | The check detects errors, failures propagate correctly, and no false pass occurs |

The documentation exception above applies only to display text that does not change keys, interpolation parameters, branches, events, styles, argument parsing, or generation logic. When these behaviors or the toolchain are involved, escalate to the checks of the related domain. For cross-domain changes, take the union. Do not decide the scope from the file extension alone. For documentation site content, also check the actual build/CI requirements. Investigate and fix an existing related assertion failure. Do not skip a failure because the change is "text only".

`make generate-api` reads the running backend and writes generated files. `check-openapi-generated.sh` starts the Compose dependencies and the backend, writes generated files, and runs `docker compose down` on exit. First check the target project, the ports, the existing services, and the cleanup scope. Use an isolated environment. Do not treat this as a purely static check.

## Pre-commit gate

[AGENTS.md](../../../AGENTS.md) and [CONTRIBUTING](../../../CONTRIBUTING.md) use the impact-based checks in the table above. For documentation only, run document verification. A code change covers the related behavior. For cross-domain changes, take the union. Do not treat fast feedback as full delivery verification. When containers, runtime configuration, or integration paths change, add an isolated integration check that covers the equally affected path. State the selection reason, the environment, and the assertions. Do not accept security, permission, transaction, or concurrency behavior from type checks or compilation alone. If the environment blocks a check, report the item that did not run and the reason. Do not treat a blocked check as a pass. The required CI checks still follow the actual repository configuration.

## Topics and evidence

- [Frontend testing](./frontend-testing.md): components, hooks, async behavior, and isolation.
- [Backend testing](./backend-testing.md): domain, HTTP, real database, and transactions.
- [E2E and Smoke](./e2e.md): real session, data, and cleanup.
- [CI](./ci.md): trigger conditions, status, artifacts, and the relation to local checks.
- [Frontend acceptance](../frontend/quality-guidelines.md), [Backend acceptance](../backend/quality-guidelines.md): domain behavior requirements.

In the report, write the actual commands, the checked version, the scope, pass/fail/not-run, and environment limits. Do not replace a run with a compile, a visual check with a screenshot that exists, or the current change with an old commit result. A bug-fix test should distinguish the behavior before and after the fix.
Sources: [Makefile](../../../Makefile), [PR template](../../../.github/pull_request_template.md).
