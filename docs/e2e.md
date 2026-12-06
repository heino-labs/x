# HT PLUS Web E2E Test Guide (Real-request Version)

This document describes the current real-request (non-mock) test system of `web/e2e`, how to run it, and the maintenance rules.

## 1. Current State

The core business cases use real requests, while some historical UI fixtures still need migration. The current state is:

- `helpers/route-mocks.ts`, `helpers/api-fixtures.ts` and `helpers/assertions.ts` are no longer used
- Business acceptance cases do not intercept key APIs; UI fixtures such as historical themes and auth entry pages still replace responses at the page level
- Real authentication and data interaction with the backend go through Playwright `request` (`page.context().request`)
- Key session helper: `web/e2e/helpers/session.ts`

The historical development-mode identities and visual fixtures only prove UI behavior. They cannot prove real authentication, permissions or a closed backend loop.
When you reproduce the existing CI, use its `local` development configuration; the real-request acceptance for delivery mode runs separately, and you must not loosen the delivery configuration just to pass these fixtures. This change adds no new API mock, and a migration gap must not be written as done.

Current Playwright configuration (`web/playwright.config.ts`):

- `baseURL`: `http://127.0.0.1:3000`; set `PLAYWRIGHT_BASE_URL` to verify an existing isolated environment
- Browser: `chromium`
- `workers`: `1` (stability first in real-request mode)
- `fullyParallel`: `false`
- `reporter`: `line` + `html` (no report server is started automatically)
- `trace: 'on-first-retry'`
- `screenshot: 'on'`
- `webServer.command`: `pnpm exec vite --host 127.0.0.1 --port 3000 --strictPort`

## 2. Directory Structure

```text
web/
├── e2e/
│   ├── auth-entry.spec.ts
│   ├── dashboard-shell.spec.ts
│   ├── landing-navigation.spec.ts
│   ├── public-pages.spec.ts
│   ├── route-guard.spec.ts
│   ├── settings-pages.spec.ts
│   ├── tokens.spec.ts
│   └── helpers/
│       ├── auth-fixtures.ts
│       ├── session.ts
│       └── test-data-builder.ts
├── playwright.config.ts
└── playwright.smoke.config.ts
```

Responsibility conventions:

- `web/e2e/*.spec.ts`: tests organized by user business flow
- `web/e2e/helpers/auth-fixtures.ts`: non-network helpers such as locale
- `web/e2e/helpers/session.ts`: real authenticated session setup (login/registration + worker-level isolation)
- `web/e2e/helpers/test-data-builder.ts`: general test data creation and cleanup (namespace/skill/review)

## 3. Current Coverage

The current real-request E2E covers 51 specs. The main business flows are:

- `auth-entry.spec.ts`: login entry, registration entry, `returnTo` preservation
- `landing-navigation.spec.ts`: landing page navigation and anonymous restricted redirect
- `public-pages.spec.ts`: public legal pages are reachable
- `search-flow.spec.ts`: search query state and anonymous favorite filter redirect to login
- `route-guard.spec.ts`: anonymous interception and access to protected routes after login
- `skill-detail-browse.spec.ts`: namespace/skill detail not-found scenario after login
- `dashboard-shell.spec.ts`: Dashboard base shell and quick entries
- `dashboard-routes.spec.ts`: main Dashboard sub-routes reachable and namespace governance page reachable
- `workspace-pages.spec.ts`: My Skills / My Namespaces workbench pages reachable
- `my-namespaces-data.spec.ts`: create a namespace through request and verify it is visible in the workbench
- `my-skills-data.spec.ts`: publish a skill through request and verify it is visible in the workbench
- `my-skills-navigation.spec.ts`: open a skill detail from the My Skills list and return
- `namespace-members-data.spec.ts`: prepare a namespace through request, then verify the member management page is reachable
- `namespace-page-data.spec.ts`: prepare a namespace/skill through request, then verify the namespace public page is reachable
- `namespace-reviews-data.spec.ts`: create review data through request and verify the namespace review page is reachable
- `publish-flow-ui.spec.ts`: upload a real zip on the publish page and verify the return to My Skills after publishing
- `dashboard-personal-modules.spec.ts`: `/dashboard/stars` and `/dashboard/notifications` personal modules reachable
- `settings-pages.spec.ts`: basic behavior of the Profile/Security/Notifications pages
- `settings-routing.spec.ts`: `/settings/accounts` redirects to `/settings/security`
- `tokens.spec.ts`: Token management entry reachable
- `protected-routes.spec.ts`: anonymous access to protected dashboard/admin routes redirects to login
- `skill-handover.spec.ts`: start a handover from My Skills and skill detail, recipient accepts, initiator revokes (requires `SKILLHUB_HANDOVER_ENABLED=true`, otherwise skipped)
- `cli-auth.spec.ts`: CLI Auth missing-parameter error path
- `role-access-control.spec.ts`: a logged-in normal user accessing restricted governance/admin routes is redirected back

## 4. Run Commands

Prefer the root directory commands:

```bash
make test-e2e-frontend
make test-e2e-smoke-frontend
```

You can also run directly in the `web` directory:

```bash
cd web && pnpm test:e2e
cd web && pnpm test:e2e:smoke
cd web && pnpm exec playwright test e2e/<feature>.spec.ts
cd web && pnpm test:e2e:ui
```

Notes:

- When you have already started the services manually, you can run `cd web && pnpm test:e2e` directly
- In CI or an isolated environment, let Playwright start the frontend service automatically according to the configuration

## 5. Authoring Rules (real requests)

### 5.1 Do Not Use API Mocks

When you add or change E2E tests, do not:

- introduce `page.route('**/api/...')`
- introduce a page-level API mock helper
- fake key business responses in a case

### 5.2 Authentication Always Goes Through `session.ts`

- Cases that need a login state always reuse `registerSession(page, testInfo)`
- Use worker-level account isolation to avoid concurrency conflicts
- Do not hand-write login/registration flow again inside a spec

### 5.3 Selector Priority

- `getByRole`
- `getByLabel`
- `getByTestId`

Avoid deeply nested CSS selectors that are tightly coupled to structure.

### 5.4 Do Not Wait Blindly

Do not add `waitForTimeout`. Prefer:

- `await expect(locator).toBeVisible()`
- `await expect(page).toHaveURL(...)`
- `await expect(locator).toContainText(...)`

## 6. Smoke Rules

Smoke keeps only the critical paths. The goal is to be fast and stable, not to maximize coverage.

The current smoke suite should include:

- `auth-entry.spec.ts`
- `landing-navigation.spec.ts`
- `route-guard.spec.ts`
- `dashboard-shell.spec.ts`

## 7. CI Progress and Failure Report

CI outputs per-case progress and also generates an HTML report. The total Playwright run budget is 30 minutes, the test step limit is 35 minutes, and the workflow limit is 45 minutes. On a normal test failure or when the total Playwright budget is exhausted, CI should return failure first, then upload the report and clean up the environment, without waiting for the whole workflow to be canceled. A user cancellation or a concurrency cancellation triggered by a new commit may still leave no complete report. The configuration sources are `web/playwright.config.ts` and `.github/workflows/pr-e2e.yml`.

Marketplace page cases are verified against the current scroll-loading interaction: existing cards are kept, no duplicates are appended, search and sort are preserved, and old page links are compatible. They no longer wait for the previous/next page buttons. The shared locators for the search control and the sort dropdown are in `web/e2e/helpers/search-seed.ts`. A complex fixture can set its own beforeAll budget, and this does not extend every UI case to five minutes.

## 8. Common Troubleshooting

- Authentication failure: first confirm the backend is reachable (`http://localhost:8080`) and the registration/login API works
- Intermittent case failure: first check selector ambiguity and assertion timing; do not mask them with a fixed wait
- Concurrency conflict: confirm whether the case reuses the shared helper, and avoid shared mutable test data

## 9. Acceptance Criteria

Migration is complete when the following conditions are met:

- `web/e2e/**/*.spec.ts` contains no API mock
- The real request paths are reachable and stable
- `cd web && pnpm test:e2e` passes in full
- `cd web && pnpm test:e2e:smoke` passes
