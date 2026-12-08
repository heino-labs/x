# HT PLUS CLI

Command-line tool for HT PLUS: search, install, upgrade, manage and publish Agent skill packages.

## Installation

```bash
npm install -g @htplus/skillhub      # or: bun add -g @htplus/skillhub
npx @htplus/skillhub@latest version  # run without installing
```

Requires Node.js 18 or later.

## Quick Start

Point the CLI at your company's HT PLUS address (ask your administrator), then sign in once:

```bash
htplus login --registry http://<your-htplus-host>  # browser sign-in; also saves the registry
htplus search japanese
htplus install japanese-style-writing --agent claude-code --agent codex --scope project
htplus list
htplus publish ./my-skill --namespace myspace
```

Without installing, prefix any command with `npx @htplus/skillhub@latest` and pass `--registry`:

```bash
npx @htplus/skillhub@latest install @global/japanese-style-writing \
  --agent claude-code --scope project --registry http://<your-htplus-host>
```

Without `--agent`, the skill goes to the shared `.agents/skills/` folder. With `--agent` but without
`--scope project`, it goes to the agent's user folder, for example `~/.codex/skills/`.

Searching and installing public skills works without signing in.

## Registry and Authentication

The registry is resolved in this order:

1. `--registry <url>`
2. `SKILLHUB_REGISTRY` environment variable
3. `registry` in `~/.skillhub/config.json`
4. Build-time default `HTPLUS_DEFAULT_REGISTRY` (otherwise `http://localhost:3000`)

The token is resolved in this order: `--token <token>`, `SKILLHUB_TOKEN`, then the token saved
for that registry in `~/.skillhub/credentials.json`.

```bash
htplus login                                              # interactive (Device Flow)
htplus login --no-open --registry https://hub.example.com # headless: print URL and code only
htplus login --token sk_xxx --registry https://hub.example.com  # CI / automation
htplus whoami
htplus logout                                             # removes only this registry's token
```

- Credentials are saved only after `whoami` succeeds.
- Device Flow tokens have `skill:read` and `skill:submit`. Remote deletion needs a token with
  `skill:delete`: create it in the Web UI, then run `htplus login --token <token>`.
- A rejected saved token (HTTP 401) makes `login` start a new sign-in. A rejected `--token` or
  `SKILLHUB_TOKEN` is never replaced automatically. HTTP 403 means missing permission, not an expired login.

For a registry under a URL prefix, include it: `--registry https://hub.example.com/skillhub`.

## Installing Skills

```bash
htplus install japanese-style-writing                   # auto-detect target
htplus install team/my-skill                            # also: @team/my-skill, team--my-skill
htplus install japanese-style-writing --namespace team  # namespace for a bare slug (default: global)
htplus install japanese-style-writing --version 2.1.0
htplus install japanese-style-writing --scope user      # or: --scope project
htplus install japanese-style-writing --agent codex --agent claude-code
htplus install japanese-style-writing --dir ./skills    # custom directory
htplus install japanese-style-writing --force           # reinstall over the same HT PLUS source
```

Target resolution:

- `--dir` installs to that directory and cannot be combined with `--scope` or `--agent`.
- `--agent` installs to that agent's user directory, or its project directory with `--scope project`.
- `--scope` without `--agent` uses agent directories detected in that scope, falling back to `.agents/skills`.
- With no option: an interactive terminal asks for the scope. Otherwise the CLI scans the current
  directory: one agent found installs there, several is an error, none falls back to `<cwd>/.agents/skills/`.

`--force` never overwrites an unmanaged directory or a skill installed from another source.

### Agent Directories

| Agent | Project | User |
|-------|---------|------|
| `astudio` | — | `~/.acode/skills/` |
| `claude-code` | `.claude/skills/` | `~/.claude/skills/` |
| `codex` | `.codex/skills/` | `~/.codex/skills/` |
| `cursor` | `.cursor/skills/` | `~/.cursor/skills/` |
| `dsh` (DeepSeek Harness) | `.dsh/skills/` | `~/.dsh/skills/` |
| `gemini-cli` | `.gemini/skills/` | `~/.gemini/skills/` |
| `github-copilot` | `.github-copilot/skills/` | `~/.github-copilot/skills/` |
| `kilo` | `.kilo/skills/` | `~/.kilo/skills/` |
| `kiro-cli` | `.kiro/skills/` | `~/.kiro/skills/` |
| `opencode` | `.opencode/skills/` | `~/.opencode/skills/` |
| `openhands` | `.openhands/skills/` | `~/.openhands/skills/` |
| `pi` | `.pi/skills/` | `~/.pi/agent/skills/` |
| `roo` | `.roo/skills/` | `~/.roo/skills/` |
| `trae` | `.trae/skills/` | `~/.trae/skills/` |
| `trae-cn` | `.trae-cn/skills/` | `~/.trae-cn/skills/` |
| `windsurf` | `.windsurf/skills/` | `~/.windsurf/skills/` |
| `zcode` | `.zcode/skills/` | `~/.zcode/skills/` |
| fallback | `.agents/skills/` | `~/.agents/skills/` |

Project paths are relative to the current directory. For DeepSeek Harness, run
`--scope project --agent dsh` from the repository root; if `DSH_HOME` is set, use `--dir "$DSH_HOME/skills"`.

Each installed skill gets an installer-owned `.skillhub/metadata.json` (registry, namespace, slug,
version, fingerprint, file hashes). It is excluded when the directory is published again.

## Updating Installed Skills

```bash
htplus outdated                          # read-only: installed skills with newer versions
htplus upgrade @team/code-review --check # preview
htplus upgrade @team/code-review @team/java-guide
```

`upgrade` only touches the skills you name. It never installs missing skills and keeps local
changes unless `--force` is given for the same registry, namespace and slug. To update the CLI
itself, use `htplus update`.

## Team Workspaces, Suites and Repositories

```bash
# Namespace workspace (default directory: <cwd>/.agents/skills; global is not allowed)
htplus sync pull --namespace team-a                       # interactive selection
htplus sync pull --namespace team-a --skill code-review   # non-interactive / CI
htplus sync status --namespace team-a
htplus sync diff --namespace team-a
htplus sync push --all --namespace team-a --dry-run
htplus sync push --all --namespace team-a --submit-review

# Skill Suite
htplus suite install @team/example-suite --scope project --agent codex
htplus suite check | upgrade [--check] | remove @team/example-suite

# Skills synced from a GitHub repository (ID shown in the Web UI)
htplus repository install 123456 --scope project --agent codex
htplus repository check 123456
htplus repository upgrade 123456 [--check]
```

`sync pull` never overwrites local changes without `--force`, and never deletes remotely removed
skills without both `--prune` and `--skill`. `sync push` defaults to `namespace-only` visibility
and never overwrites an existing version.

## Local Management

```bash
htplus list [--agent codex] [--dir <path>] [--json]

htplus remove japanese-style-writing                            # local; bare slug matches every namespace
htplus remove team/japanese-style-writing                       # only that namespace
htplus remove japanese-style-writing --agent codex
htplus remove japanese-style-writing --all                      # all targets, no prompt
htplus remove japanese-style-writing --remote --namespace team  # delete from registry (asks to confirm)

htplus doctor                            # rebuild inventory from <cwd>/.<agent>/skills/*
htplus doctor --health [--offline]       # read-only diagnosis, changes nothing
```

`--all` cannot be combined with `--agent`. `--remote` cannot be combined with `--agent` or `--all`.
A non-interactive remote delete requires `--hard`.

## Publishing

```bash
htplus publish ./my-skill --namespace myspace           # directory, zipped automatically
htplus publish ./my-skill.zip --namespace myspace
htplus publish ./my-skill --namespace myspace --visibility private
htplus publish ./my-skill --namespace myspace --changelog "Fix parser"
htplus publish ./my-skill --namespace myspace --dry-run  # validate only
```

Visibility: `public` (default), `namespace-only`, `private`. A status such as `SCANNING` or
`PENDING_REVIEW` means the submission was accepted, not that the skill is already published.

Optional `SKILL.md` frontmatter for the Web UI:

```yaml
---
name: my-skill
description: When to use this skill
metadata:
  short-description: Card/search summary (max 200 chars)
  overview: "# Detail-page overview (Markdown, max 20,000 chars)"
---
```

A package may also include `.skillhub/examples.json` with task prompt examples; `publish` reports
whether it was recognized.

## Environment Variables and Files

| Variable | Purpose |
|----------|---------|
| `SKILLHUB_REGISTRY` | Registry URL (overridden by `--registry`) |
| `SKILLHUB_TOKEN` | API token (overridden by `--token`, overrides the saved token) |
| `SKILLHUB_NPM_REGISTRY` | npm registry used by `htplus update` |

```
~/.skillhub/
├── config.json        # registry and other settings
├── credentials.json   # tokens per registry (0600 on Linux/macOS)
└── inventory.json     # installed-skill records
```

Tokens are never written to project directories.

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | Generic / server error |
| 2 | Authentication |
| 3 | Network |
| 4 | Filesystem |
| 5 | Usage (invalid arguments) |
| 6 | Validation |

## Command Reference

Most commands also accept `--registry <url>`, `--token <token>` and `--json`. Run
`htplus help <command>` for the full option list.

| Command | Description |
|---------|-------------|
| `htplus help [command]` | Show help |
| `htplus version`, `-v`, `--version` | Show CLI version |
| `htplus login [--no-open]` | Log in with Device Flow or `--token` |
| `htplus logout` | Remove the token for the registry |
| `htplus whoami` | Verify the token and show the user |
| `htplus search [query] [--limit <n>]` | Search published skills (default limit 20) |
| `htplus install <coordinate> [--namespace] [--version] [--scope] [--agent]... [--dir] [--skill-id] [--force]` | Install a skill |
| `htplus outdated [--namespace] [--agent]... [--dir]` | List installed skills with newer versions |
| `htplus upgrade <coordinate...> [--namespace] [--agent]... [--dir] [--check] [--force]` | Upgrade selected installed skills |
| `htplus list [--agent]... [--dir]` | List installed skills |
| `htplus remove <coordinate> [--namespace] [--agent]... [--all] [--remote] [--hard]` | Remove a local or remote skill |
| `htplus doctor [--health] [--offline]` | Rebuild inventory, or diagnose read-only |
| `htplus publish <path> [--namespace] [--visibility] [--changelog] [--skill-id] [--dry-run]` | Publish a skill package |
| `htplus sync <pull\|status\|diff\|push> --namespace <slug> [options]` | Namespace workspace sync |
| `htplus suite <install\|check\|upgrade\|remove> <coordinate> [options]` | Manage a Skill Suite |
| `htplus repository <install\|check\|upgrade> <repository-id> [options]` | Manage GitHub repository skills |
| `htplus update [--check]` | Check or install a CLI update |

## Troubleshooting

- **Authentication fails:** run `htplus whoami`, then `htplus login`. Registry errors print the
  server message and a `requestId`; include it when reporting a problem.
- **Network error:** check `curl '<registry>/api/cli/v1/skills/search?q=test&limit=1'`, or pass `--registry`.
- **Directory already exists:** use `--force` (same HT PLUS source only), or `htplus remove` first.
- **Inventory out of sync:** run `htplus doctor`.

## Documentation

Run `htplus help <command>` for every option of a command. The HT PLUS web UI shows the install
command for each skill.

## License

Apache-2.0. Copyright 2026 iFlytek Co., Ltd.
