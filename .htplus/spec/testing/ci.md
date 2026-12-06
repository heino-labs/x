# CI checks and evidence

Read this when you change the pipeline, path filters, test entries, or delivery gates. A workflow name does not prove what it runs. Check the `on`, the job/step conditions, the matrix, and the executed commands.

## Reading entries

- [pr-tests.yml](../../../.github/workflows/pr-tests.yml): frontend build/unit test, backend unit test, conditional documentation build.
- [pr-e2e.yml](../../../.github/workflows/pr-e2e.yml): starts the local development stack and runs frontend E2E.
- [pr-cli.yml](../../../.github/workflows/pr-cli.yml): CLI platform matrix, lint/typecheck/test/build, and Node runtime verification.
- [Workflow directory](../../../.github/workflows/): other paths such as scripts and Scanner are added as the change requires. Do not copy an easily outdated full list here.

## Quality requirements

1. Path filters must cover source code, shared dependencies, lock files, and the check itself. Not being triggered does not mean the check passed.
2. When you change the aggregate result or the exit handling, verify the propagation of success, failure, skip, and cancel. Do not swallow failures or check only that the process started.
3. Report draft skip, path-unrelated skip, environment failure, and user cancel separately. A scope passes only when it ran and the assertions passed.
4. Required branch-protection checks follow the actual repository configuration. Do not claim a check is required just because you saw the YAML.
5. Check tool versions against each module manifest and the actual workflow configuration. Record a difference you find. Do not upgrade it while you tidy the spec.
6. Prove test artifacts, build artifacts, image publication, and real deployment separately. An artifact should relate to the checked commit. An old run does not cover later changes.

Run local feedback and delivery by the [test selection matrix](./index.md). The required CI checks still follow the actual repository configuration. This file does not grant permission to skip an applicable gate, trigger a deployment, or publish.
