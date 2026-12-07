# Changelog

User-facing CLI changes. Newest first.

## 0.3.3

### Changed

- The package has no runtime dependencies: everything is bundled into `dist/index.js`, so
  `npx @htplus/skillhub` downloads one ~165 kB package instead of 11 packages (~11 MB).
- README: the Quick Start sets the registry first and shows the `npx` form.

## 0.3.2

### Added

- `htplus outdated`: read-only list of installed skills that have a newer registry version, labelled
  `major`, `minor`, `patch`, `prerelease` or `unknown`. Exits `0` when the check completes, nonzero
  if a lookup fails.
- `upgrade --check` shows the same `change` label for each row.

### Changed

- Device Flow login issues only `skill:read` and `skill:submit`. Remote delete needs a Web token
  with `skill:delete`, used via `htplus login --token <token>`. Existing tokens are not changed.
- `whoami` shows the token's capabilities and expiry.
- Repository, homepage and issue tracker links are removed from the npm package.

### Fixed

- The `dsh` (DeepSeek Harness) agent profile, listed since 0.2.0, is now actually available.
- Clearer errors when a registry does not support `repository` commands.

## 0.3.0

### Changed

- Disabled installations are preserved by `sync` and `doctor`. `upgrade` refuses them, even with
  `--force`.
- Inventory stays on schema v2 and remains compatible with CLI 0.2.0.

## 0.2.0

### Added

- `suite` commands: install, check, upgrade and remove Skill Suites (registry must support Suites).
- `htplus login` uses OAuth Device Flow when no token is given, with `--no-open`.
- `pi` and `zcode` agent profiles.
- `.skillhub/examples.json` in a package is kept through publish, install, sync and upgrade.

### Changed

- Inventory schema v2 stores the version per install location, so user and project copies can differ.
  The v1 file is backed up before the first v2 write. Upgrade every CLI sharing `~/.skillhub` to 0.2.0.

### Fixed

- Registry URL prefixes are kept when downloading.
- Numeric-looking versions are kept as strings; conflicting `--version` options are rejected.

## 0.1.12 and earlier

### Added

- `astudio` agent profile (`~/.acode/skills`).
- `htplus upgrade <coordinate...>` with `--check`, `--json` and target filters.
- `sync pull --skill <slug>` (repeatable) for non-interactive use.

### Fixed

- `namespace/slug`, `@namespace/slug` and `namespace--slug` resolve to that namespace instead of
  `global`; a conflicting `--namespace` is rejected.
- Removal with a namespace removes only that namespace.
- `--force` no longer overwrites an unmanaged or different-source skill.
- Every `sync` action requires a non-`global` `--namespace`.
- `publish` and `sync push` report the registry status (`SCANNING`, `PENDING_REVIEW`, …) instead of
  claiming publication.
- Unknown fields in `~/.skillhub/config.json` and `credentials.json` are preserved.
- Errors show the registry `msg` and `requestId`; HTTP 403 without a message reports `access denied`.
- `--version` / `-v` and `help --json` are supported.
