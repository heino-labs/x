# CLI Reference

`htplus` is the command-line tool for finding, installing, updating and publishing skills. For step-by-step instructions, see [Find and use skills](./skill-discovery.md) and [Publish skills](./skill-publish.md).

## Install

You need Node.js 18 or later.

```bash
npm install -g @htplus/skillhub
htplus version
```

Without installing it, put `npx @htplus/skillhub@latest` in front of a command instead of `htplus`.

Then sign in once with your company's address:

```bash
htplus login --registry https://skillhub.example.com
htplus whoami
```

## Get help

```bash
htplus help              # All commands
htplus help install      # Options of one command
```

## Commands

| Command | What it does |
| --- | --- |
| `htplus login` | Sign in and save the registry address |
| `htplus logout` | Remove the saved login from this computer |
| `htplus whoami` | Show the current account |
| `htplus search [keyword]` | Search skills. Shows 20 results; use `--limit` for more |
| `htplus install <skill>` | Install a skill |
| `htplus list` | List installed skills |
| `htplus outdated` | List installed skills that have a newer version |
| `htplus upgrade <skill...>` | Update the skills you name |
| `htplus remove <skill>` | Remove an installed skill |
| `htplus publish <path>` | Upload a skill folder or ZIP file |
| `htplus suite <action> <suite>` | `install`, `check`, `upgrade` or `remove` a suite |
| `htplus repository <action> <id>` | `install`, `check` or `upgrade` the skills of a GitHub repository |
| `htplus sync <action>` | `pull`, `status`, `diff` or `push` a team's skills |
| `htplus doctor` | Find and repair problems with the list of installed skills |
| `htplus update` | Update the CLI itself |

Note the difference: `upgrade` updates skills, and `update` updates the CLI.

## How to write a skill's address

These are the same skill:

```text
@team/my-skill
team/my-skill
team--my-skill
my-skill --namespace team
```

A name without a team, such as `my-skill`, means `@global/my-skill` when you install. When you remove, it matches skills with that name from every team.

## Install

```bash
htplus install @team/my-skill --scope project --agent claude-code
```

| Option | Meaning |
| --- | --- |
| `--agent <name>` | The agent to install for. Repeat it for several agents |
| `--scope project` | Install for the current project |
| `--scope user` | Install for all your projects |
| `--version <version>` | Install an exact version, such as `1.2.0`. Ranges such as `^1.2.0` do not work |
| `--dir <path>` | Install to a folder of your choice. Cannot be used with `--agent` or `--scope` |
| `--force` | Install again over the same skill and lose your local changes |

If you leave options out:

- with `--agent` only, the skill is installed for all your projects;
- with `--scope` only, the CLI uses the agents it finds, or `.agents/skills/` if it finds none;
- with neither, the CLI asks you in a terminal. In a script it looks in the current folder, and stops with an error if it finds more than one agent.

It is clearest to always set both `--agent` and `--scope`.

### Agents and folders

With `--scope project`, the folder is inside the current project. With `--scope user`, it is in your home folder.

| `--agent` | Folder |
| --- | --- |
| `claude-code` | `.claude/skills/` |
| `codex` | `.codex/skills/` |
| `cursor` | `.cursor/skills/` |
| `github-copilot` | `.github-copilot/skills/` |
| `gemini-cli` | `.gemini/skills/` |
| `windsurf` | `.windsurf/skills/` |
| `kiro-cli` | `.kiro/skills/` |
| `roo` | `.roo/skills/` |
| `trae`, `trae-cn` | `.trae/skills/`, `.trae-cn/skills/` |
| `openhands` | `.openhands/skills/` |
| `opencode` | `.opencode/skills/` |
| `kilo` | `.kilo/skills/` |
| `zcode` | `.zcode/skills/` |
| `dsh` (DeepSeek Harness) | `.dsh/skills/` |
| `pi` | Project: `.pi/skills/`; user: `.pi/agent/skills/` |
| `astudio` | User only: `.acode/skills/` |
| No agent found | `.agents/skills/` |

For another agent, use `--dir` with the folder that it reads.

## List, update and remove

```bash
htplus list --agent codex
htplus outdated
htplus upgrade @team/my-skill @team/other-skill --check
htplus upgrade @team/my-skill
htplus remove @team/my-skill --agent codex
```

| Option | Meaning |
| --- | --- |
| `--check` | With `upgrade`: show the changes without making them |
| `--force` | With `upgrade`: replace files that you edited |
| `--agent`, `--dir` | Only work on this agent or folder |
| `--all` | With `remove`: remove from all agents without asking |

::: warning
`htplus remove <skill> --remote` deletes the skill from HT PLUS **for everyone**, not only from your computer. It asks for confirmation and needs a token that can delete skills. `--hard` skips the confirmation, so use it with care.
:::

## Publish

```bash
htplus publish ./my-skill --namespace team --visibility namespace-only --changelog "Fix date format"
```

| Option | Meaning |
| --- | --- |
| `--namespace <team>` | The team to publish to |
| `--visibility <value>` | `public` (default), `namespace-only` or `private` |
| `--changelog <text>` | Release notes |
| `--dry-run` | Check the package without uploading it |

`SCANNING` or `PENDING_REVIEW` in the output means that the upload was accepted, but the skill is not published yet. See [Follow the result](./skill-publish.md#follow-the-result).

## Edit a team's skills together

`sync` downloads a team's skills to `.agents/skills` in the current folder, so that you can edit them and upload the changes. It does not work with `@global`.

```bash
htplus sync pull --namespace team                     # Choose skills from a list
htplus sync pull --namespace team --skill my-skill    # Download one skill
htplus sync status --namespace team                   # Which skills differ?
htplus sync diff --namespace team                     # What exactly differs?
htplus sync push --all --namespace team --dry-run     # Check before uploading
htplus sync push --all --namespace team --submit-review
```

- `pull` does not overwrite your changes unless you add `--force`.
- `push` never replaces an existing version, so raise `version` in `SKILL.md` first.
- `push` uses `namespace-only` visibility unless you set `--visibility`.

## Use it in scripts and CI

```bash
export SKILLHUB_REGISTRY=https://skillhub.example.com
export SKILLHUB_TOKEN="$CI_SKILLHUB_TOKEN"    # From your CI secrets
htplus install @team/my-skill --version 1.2.0 --scope project --agent codex --json
```

[Create a token](./account-access.md#create-a-token) with only the access that the job needs. `--json` prints output for programs. An option such as `--registry` or `--token` is used before the environment variable, and the environment variable before the saved settings.

| Exit code | Meaning |
| --- | --- |
| 0 | Success |
| 1 | General or server error |
| 2 | Sign-in or permission problem |
| 3 | Network problem |
| 4 | File or folder problem |
| 5 | Wrong command or option |
| 6 | Validation problem or install conflict |

## Files on your computer

The CLI keeps its data in `~/.skillhub/`:

| File | Content |
| --- | --- |
| `config.json` | The registry address and settings |
| `credentials.json` | Your saved logins. **Never share this file** |
| `inventory.json` | The list of installed skills. Do not edit it by hand |

Do not delete this folder to solve a problem. You would lose all saved logins and the record of installed skills.

## Troubleshooting

Start with a check that changes nothing:

```bash
htplus doctor --health
```

| Problem | What to do |
| --- | --- |
| `htplus: command not found` | Install the CLI again, then open a new terminal |
| Sign-in fails | Run `htplus whoami`, then `htplus login`. Check that no old `SKILLHUB_TOKEN` is set |
| Network error | Open the HT PLUS address in a browser. Check the VPN or company network, then the `--registry` address |
| The skill is not found | Check the team name in the address and that you can see the skill on the website |
| The folder already exists | See what is in it with `htplus list`. `--force` works only for the same skill from HT PLUS; otherwise move the folder or use another one |
| `list` does not show an installed skill | Run `htplus doctor` in the project folder |
| A command or option is unknown | Run `htplus update`, then `htplus help <command>` |

When you ask for help, send the command, the error message and the `requestId`, without any token.
