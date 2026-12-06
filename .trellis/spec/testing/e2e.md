# Real E2E and Smoke

Read this when cross-page business, authentication, permissions, publishing, or operations flows are involved. For the steps, see the [existing E2E manual](../../../docs/e2e.md). For configuration facts, rely on the [Playwright configuration](../../../web/playwright.config.ts) and the [Smoke configuration](../../../web/playwright.smoke.config.ts). Do not copy the fixed case count, addresses, or historical run results from the manual as a spec.

## Real path and data

- Keep real requests in `web/e2e`. Do not use `page.route` to block a critical API or fake a business response. Isolated component/visual mock tests can exist, but put them in the applicable test layer and state clearly that they are not real-backend E2E.
- Reuse the authentication and worker account isolation of the [session helper](../../../web/e2e/helpers/session.ts). Reuse the [data helper](../../../web/e2e/helpers/test-data-builder.ts) for data creation and cleanup. For a new scenario, check the actual cleanup ability of the helper. Do not assume that it removes all data.
- Test accounts and data must be dedicated. Record the objects that this run creates. On failure, clean up by the exact object. Do not empty a shared database.
- Prefer `getByRole`, `getByLabel`, `getByTestId`. Wait for a URL, state, or element condition. Do not add blind waits.
- Verify the user result or the persisted state after a successful operation. A clickable button or a reachable page does not replace full business acceptance.

## Execution and environment

The entries are `make test-e2e-frontend` and `make test-e2e-smoke-frontend`. By default, Playwright can start the frontend, but it does not automatically provide the full backend. First identify the URL, the services, and the account source. For an external target, use `PLAYWRIGHT_BASE_URL` as the current configuration supports. Do not point it at a real user environment without confirmation. Smoke is a subset of critical paths. A pass does not claim full coverage. If a run passes after a CI/local retry, record the first failure and investigate the cause of the instability.

When an operations flow changes, update the related script: [basic](../../../scripts/smoke-test.sh), [namespace](../../../scripts/namespace-smoke-test.sh), [governance](../../../scripts/governance-smoke-test.sh), [promotion](../../../scripts/promotion-smoke-test.sh). The scripts make business writes. Before you run one, read its arguments, accounts, creation, and cleanup logic. To investigate an authentication chain, check the cookie jar, the post-login CSRF token, and the actual permissions. Do not disable security checks to make Smoke pass. In the report, keep the command, target environment, version, failed steps, and sanitized evidence. Do not publicly share traces, screenshots, or logs that carry session credentials.
