# CLI engineering spec

Body reading and session handoff follow the [bounded reading rules](../workflow/context-reading.md). Select material by the trigger conditions on this page. Do not load the whole directory at once.

Read this when you change commands, installation, configuration, or credentials in `cli/`. The CLI uses its own Bun toolchain and Node runtime artifact. Do not apply the Web pnpm and React rules to it. For command descriptions, see the [CLI README](../../../cli/README.md). For tools and build entries, see [package.json](../../../cli/package.json) and [Makefile](../../../Makefile).

## Layering and output contract

- Commands handle arguments and display. Reuse services for business orchestration, stores for persistence, and platform for system capabilities. For new behavior, first check the related module and tests. Do not copy download, credential, or install logic into a command.
- Output goes through the existing [output.ts](../../../cli/src/shared/output.ts) and [CliError](../../../cli/src/shared/errors.ts). The human format and `--json` are different consumer contracts. In JSON mode, do not mix in prompts/progress that break parsing.
- Keep the stdout/stderr and exit-code semantics of each command. The existing contract for an argument parse failure is stderr and exit code 5. Check other failures against the existing error mapping. Do not put all failures under 1 without reason.
- Errors distinguish argument, authentication, service response, network, and local file failures. Output only safe context and an actionable next step. Do not leak tokens, full credentials, or internal stacks. When the service requestId exists, pass it through the existing field.
- Reuse [tty.ts](../../../cli/src/shared/tty.ts) for the interactive decision: stdin/stdout are both a TTY and the mode is not JSON. In unattended mode, require explicit arguments or fail safely as the command contract says. Do not silently choose a destructive default.

## Configuration, identity, and local state

[registry-service.ts](../../../cli/src/services/registry-service.ts) defines the registry priority: explicit argument → `SKILLHUB_REGISTRY` → config → built-in default; token is explicit argument → `SKILLHUB_TOKEN` → the stored credential of the corresponding registry. When you change this, update the subprocess integration tests too. Do not test only the resolver. Credentials of different registries must not mix. Logout removes only the target credential. It does not delete other registries, configuration, or install records. A configuration write preserves fields that are not part of this update.

Install, upgrade, delete, and sync changes must state the source identity, the target directory, existing user modifications, and the state after a failure. Reuse the existing target lock, inventory, and archive capabilities. A concurrent operation must not lose the record of another install. A mid-way failure must not falsely report completion or leave a success state that disagrees with the actual files. The specific overwrite/force behavior follows the formal command contract. Do not change the user data policy during a spec migration.

## Testing and acceptance

For a CLI behavior or toolchain change, run `make lint-cli`, `make typecheck-cli`, `make test-cli`, `make build-cli`. For help display text only, run the related output test by the [test matrix](../testing/index.md). For documentation changes, check sources and links. CI also runs multiple platforms and the Node artifact. Its actual required checks are not waived because local testing selects checks by impact.
Unit tests cover the rules. Subprocess tests also assert the exit code, stdout/stderr, target files, and state records. Reuse the [temporary environment](../../../cli/test/helpers/temp-env.ts), the [process helper](../../../cli/test/helpers/run-cli.ts), and the fake registry. Isolate home/cwd/credentials and the host `SKILLHUB_*` environment. Clean up the resources of this run. Tests do not call a real desktop app or publishing service.

Regression anchors: [error output](../../../cli/test/integration/error-output.test.ts), [identity priority](../../../cli/test/integration/auth-resolution.test.ts), [multi-process concurrency](../../../cli/test/integration/concurrency.test.ts). A mock-registry pass proves only the CLI consumer contract. Do not mark it as real server acceptance. For a public API change, add the [backend interface contract](../backend/api-contracts.md) and the [test entry](../testing/index.md).

### Example: change argument-error or identity-config resolution

| Change | Existing representative case and result | Verification that is easy to miss |
|---|---|---|
| JSON output of an unknown command | `runCli(['foo', '--json'])`: exit code `5`, stderr parses as `{ok: false, message: 'unknown command "foo" for "skillhub"', exitCode: 5}` | Matching only the error text misses a prompt mixed before the JSON or an exit code changed to `0` |
| Token priority | The fake registry accepts only the fake token from the explicit argument; put another fake value in the environment variable; `whoami` should return the user of that registry successfully | Testing only the resolver cannot prove that the command passed the argument into the resolver |
| Registry priority | Two fake registries use different users and tokens; the explicit registry beats the environment variable, and the environment variable beats config | If different registries return the same fixture, the problem that the request goes to the wrong service is hidden |

The table comes from the linked integration tests. When you add an assertion such as stdout purity, implement it separately. Do not treat the table as coverage of all checks.
In an environment with dependencies installed by the CLI toolchain, run this local feedback from the repository root:

```bash
cd cli
bun run test test/integration/error-output.test.ts test/integration/auth-resolution.test.ts
```

`bun run test` keeps the pretest metadata generation step of package.json. The test spawns a local CLI process, starts a local fake HTTP registry, and uses a temporary configuration. It should not access a real registry. This command verifies these two behaviors. It does not replace the full lint/typecheck/test/build that a CLI behavior change requires.
