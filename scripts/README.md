# Scripts

Scripts are grouped by purpose. Run them from the repository root unless the
script says otherwise. A script that writes business data or touches an external
service explains its inputs first.

## Local development

| Script | Purpose |
|---|---|
| `dev-process.sh` | Start, stop and check a local process with a PID file. Used by the Makefile. |
| `parallel-common.sh` | Shared helpers for the parallel worktree scripts. Do not run directly. |
| `parallel-init.sh` | Create the Claude, Codex and integration worktrees. |
| `parallel-sync.sh` | Merge agent branches into the integration worktree. |
| `parallel-up.sh` | Sync and start the integration development stack. |
| `parallel-down.sh` | Stop the integration development stack. |
| `business-logs-demo.sh` | Run the local business-event log collector demo. |

## Build and packaging

| Script | Purpose |
|---|---|
| `build-builtin-skills.py` | Validate and package the builtin skills. |
| `publish-cli.sh` | Build and publish the CLI package. |
| `verify-scanner.sh` | Check the scanner package and its pinned version. |

## Smoke and integration tests

These scripts write real data. Read the arguments, accounts and cleanup logic
before you run one.

| Script | Purpose |
|---|---|
| `smoke-test.sh` | Basic API and web flow. |
| `namespace-smoke-test.sh` | Namespace workflow. |
| `governance-smoke-test.sh` | Governance workflow. |
| `promotion-smoke-test.sh` | Skill promotion with user and admin roles. |
| `suite-smoke-test.sh` | Skill Suite lifecycle. |
| `suite-bundle-smoke-test.sh` | Suite Bundle create and update with real authentication. |
| `redis-cluster-integration-test.sh` | Redis Cluster integration. Requires cluster nodes and credentials. |

## Diagnostics and checks

| Script | Purpose |
|---|---|
| `check-engineering-specs.py` | Check the engineering spec links and structure. |
| `check-openapi-generated.sh` | Check that generated OpenAPI types are current. |
| `check-enterprise-identity-architecture.sh` | Check Java module boundaries and protocol leaks. |
| `migration-preflight.py` | Check a database migration before you apply it. |
| `storage-diagnostics.sh` | Check S3-compatible storage. Requires an endpoint and a prepared private bucket. |
| `scim-user-lifecycle-fixture.sh` | Manual SCIM user lifecycle fixture. Requires `SCIM_BASE_URL` and `SCIM_TOKEN`. |

## Agent context

| Script | Purpose |
|---|---|
| `read-context.py` | Read one document per page, or audit source delivery against a transcript. |
| `context_pages.py` | Shared paging helpers for `read-context.py`. |
| `setup-agent-workflow.py` | Apply or check the agent workflow files. |
| `run-deepwiki.cjs` | Run the pinned DeepWiki crawler and fail on an empty or failed crawl. |

## Tests

`scripts/tests/` holds automated regression tests for these scripts and for
selected web, scanner and workflow behavior. The CI workflows and the Makefile
invoke the tests that are part of the required checks. A test that no workflow
invokes is still valid local coverage. Do not delete it only because CI does not
run it.
