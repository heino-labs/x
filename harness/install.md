---
id: INSTALL
kind: meta
version: 0.6.0
status: active
load: never-at-runtime
---

# Install

## 1. Get the harness

Each release is a git tag `harness-v<version>` in the repository that holds `harness/`. The tag commit holds only the harness folder (`tools/release.sh`). Node 18 or later.

```bash
# H = the git URL of that repository and the tag, for example:
H="git+https://github.com/heino-labs/x.git#harness-v0.14.0"
# H="git+https://gitlab.example.local/<group>/x.git#harness-v0.14.0"   (a self-hosted GitLab)
npx --yes "$H" install ...   # runs the command mindforge-harness of that version
```

Git uses the credentials of the machine (SSH key or credential helper) for a private repository. A maintainer can also run `node /path/to/x/harness/bin/mf.mjs` from a clone.

## 2. In each project (a git repository)

```bash
cd /path/to/project
npx --yes "$H" install --agents claude,codex --kind maintenance --lang vi
# With the Mindforge task source:
npx --yes "$H" install --agents claude,codex --mcp-url https://mindforge.example/mcp
node .mindforge/harness/bin/mf.mjs doctor
```

| Flag | Default | Meaning |
| --- | --- | --- |
| `--agents` | — | The tools: `claude`, `codex`, `copilot`. Copilot gets agents and skills only, with no hooks. |
| `--source` | The source in the manifest. Without one: `mindforge` if there is an MCP URL, else `prompt`. `--mcp-url` selects `mindforge`. | The task source (`core/sources/`) |
| `--mcp-name` | The name in the manifest, else `mindforge` | The name of the MCP server |
| `--token-env` | The variable in the MCP config, else `MINDFORGE_MCP_TOKEN` | The variable that holds the token. A token opens one project. Give each project its own variable if you use them in one shell. |
| `--kind` | `TODO` | The project kind: `maintenance`, `migration`, `new`, `none` |
| `--roles` | `dev` | The roles with a flow in `core/flows/` |
| `--packs` | The `packs` of the manifest. A new project: `core`. | The packs in `packs/`. The flag replaces the manifest list. `none` removes all. |
| `--lang` | `en` | The language of the merge request text and the questions |
| `--target` | `develop` if it exists, else the remote default branch | The target branch |

The install:

| Writes | Content |
| --- | --- |
| `.mindforge/harness/` | A pinned copy of the harness, without `tools/`. From `packs/`, only the packs in the manifest. |
| `.mindforge/project.json` | The manifest, built from the project: commands, git remote, target branch, rule files at every depth. An existing manifest stays. |
| `.mindforge/custom/memory/decisions.md` | An empty decision log |
| `.gitignore` | The lines that keep the plan files of each task and ignore the other task files |
| Tool files | Each adapter in `adapters/<tool>/install.json`. The keys of the team stay. |
| `.git/hooks/` | `pre-commit`, `commit-msg`, `pre-push`. A hook file of the team stays. Then the install prints the line to add. |
| The `core.hooksPath` folder, if the repository tracks it | A marked block at the top of each shell hook. Commit the hooks. A folder that git ignores (for example `.husky/_`) or a hook that is not a shell script gets a warning only. |
| `.claude/rules/mindforge-harness.md` | The pointer to the kernel for Claude Code. The `CLAUDE.md` of the team stays. |

Then:

1. Open `.mindforge/project.json`. Replace each `TODO`.
   For old code, do not write specs for the full system. Each Task writes the specs of the part that it changes. Run `mf.mjs resolve` to see the process of the project.
2. Run `doctor` again.
3. Commit the changes on a branch. Merge them through a merge request.
4. Each other clone runs `node .mindforge/harness/bin/mf.mjs hooks` once.

## 3. Optional: the setup of each person (Claude Code)

The harness does not change `~/.claude/`. These settings belong to each person. Each one costs tokens, so choose them by the plan of the person.

| Setting | Where | Effect | Cost |
| --- | --- | --- | --- |
| `"advisorModel": "<model>"` | `~/.claude/settings.json`, or `/advisor` | A second model reads the session and speaks up when it sees a wrong direction. | Each call reads the whole session. |
| `"effortLevel": "<low \| medium \| high>"` | `~/.claude/settings.json`, or `CLAUDE_CODE_EFFORT_LEVEL` | More reasoning for each answer. | `high` costs more in every session. Use it for planning, not as the default for all work. |
| A review in a second tool | Run the `review` code review in the other tool. Do not run both. | A model of another family finds other defects. | One more session. Use it for High or Critical risk. |
| `"sandbox": { "enabled": true }` | `~/.claude/settings.json`, or `/sandbox` | The shell runs with limits on files and network. A hook sees only the command text. A sandbox limits what the command can do. | Some commands need extra allow rules. Do not turn on auto-allow for the shell. |
| `model:` in a personal sub-agent | `~/.claude/agents/<name>.md` | A cheaper model for reading code, small fixes, and docs lookup. | Less cost for that work. Claude Code already has the sub-agent `Explore` for code search. |

Check before you rely on the advisor:

- `CLAUDE_CODE_DISABLE_ADVISOR_TOOL` turns the advisor off. Look for it in your shell profile.

## 3a. Project skills and agents

Keep each project skill in `.mindforge/custom/skills/<id>/SKILL.md` and each sub-agent in `.mindforge/custom/agents/<id>.md`. The `name` is the ID.

```bash
node .mindforge/harness/bin/mf.mjs sync          # writes .claude/skills, .claude/agents, and the Codex files
node .mindforge/harness/bin/mf.mjs sync --check  # for CI: exit 1 if a generated file differs
```

Bind each one to a step in `.mindforge/project.json` (`slots`, `checks`). Do not edit the generated files. To move an old skill, move its folder to `.mindforge/custom/skills/`, remove the old tool copy, then run `sync`. See ARCHITECTURE §6.1.

## 4. Upgrade

```bash
npx --yes "$H" upgrade         # H names the new tag. Replaces .mindforge/harness, refreshes the tool files, keeps the manifest
node .mindforge/harness/bin/mf.mjs doctor
```

### 4a. Weekly upgrade in CI

The job looks for a newer `harness-v<version>` tag. If there is one, it runs `upgrade` and `doctor`, then opens a merge request. A person reviews and merges it.

Set up once in each project:

1. CI/CD → Schedules: a weekly schedule with the variable `HARNESS_UPGRADE=1`.
2. A masked variable `HARNESS_PUSH_TOKEN`: a project access token, role Developer, scope `write_repository`. The job token cannot push.
3. If the harness repository is private: a masked variable `HARNESS_SOURCE_TOKEN` with read access to its contents.
4. Set `HARNESS_REPO` to the host and path of the harness repository, without `https://`.

```yaml
# GitLab CI
mindforge-upgrade:
  image: node:20
  rules: [{ if: $CI_PIPELINE_SOURCE == "schedule" && $HARNESS_UPGRADE == "1" }]
  variables: { HARNESS_REPO: "github.com/heino-labs/x.git" }
  script:
    - |
      set -eu
      auth=""; [ -n "${HARNESS_SOURCE_TOKEN:-}" ] && auth="x-access-token:${HARNESS_SOURCE_TOKEN}@"
      latest=$(git ls-remote --tags --refs "https://${auth}${HARNESS_REPO}" 'harness-v*' | sed 's#.*refs/tags/harness-v##' | sort -V | tail -1)
      have=$(node -p 'require("./.mindforge/project.json").harness')
      echo "harness: have ${have}, latest ${latest:-none}"
      # Stop if there is no tag, or no tag newer than the installed version.
      [ -n "$latest" ] && [ "$latest" != "$have" ] && [ "$(printf '%s\n%s\n' "$have" "$latest" | sort -V | tail -1)" = "$latest" ] || exit 0
      branch="harness/upgrade-${latest}"
      # One merge request for each version. A branch that exists means it is open or was closed by a person.
      if git ls-remote --exit-code --heads origin "$branch" >/dev/null; then echo "${branch} exists"; exit 0; fi
      git clone -q --depth 1 --branch "harness-v${latest}" "https://${auth}${HARNESS_REPO}" /tmp/harness-src
      src=/tmp/harness-src; [ -f "$src/bin/mf.mjs" ] || src=/tmp/harness-src/harness
      target=$(node -p 'require("./.mindforge/project.json").repositories?.[0]?.target || ""'); target=${target:-$CI_DEFAULT_BRANCH}
      git checkout -B "$branch"
      node "$src/bin/mf.mjs" upgrade
      node .mindforge/harness/bin/mf.mjs doctor
      git add -A
      git -c user.name="mindforge-upgrade" -c user.email="mindforge-upgrade@noreply.invalid" commit -q -m "chore: upgrade Mindforge harness to ${latest}"
      git push -q "https://oauth2:${HARNESS_PUSH_TOKEN}@${CI_SERVER_HOST}/${CI_PROJECT_PATH}.git" "HEAD:refs/heads/${branch}" \
        -o merge_request.create -o merge_request.target="$target" -o merge_request.remove_source_branch \
        -o merge_request.title="Upgrade Mindforge harness to ${latest}"
```

- `doctor` fails the job on a problem. Then no merge request opens. Read the job log.
- The merge request runs the harness check (§5) like any other change.
- The job does not merge. The upgrade can change the hooks and the gates, so a person reads the diff.

## 5. Protect the code host

The local hooks can be bypassed. The code host is the hard stop.

- Protect the target branches. Only maintainers merge.
- Require a merge request with a review.
- Run the CI checks and a secret scan on each merge request.
- For an urgent hotfix, a person adds the trailer `Hotfix: <reason>` to each new commit. The pre-push hook and `mf ci` let it pass, and print the reason. Give the push right on the protected branch only to the owners.
- Run the harness check on each merge request, and make it a required check. It fails if an Op needs a Task (a floor path, or a diff over the Op limits), or if the `Task:` trailers are mixed. For a Task, it also checks the committed plan. The plan must match the newest `Plan:` trailer. Each changed file must be in §Approved files.
- The harness check also runs `install`, then `build`, `typecheck`, `lint`, and `test` from `commands` in `.mindforge/project.json`. It fails if one of them fails. The project decides which commands it declares. A missing command does not run.

```yaml
# GitLab CI. The job needs the full history of the target branch.
mindforge:
  stage: test
  image: node:20
  variables: { GIT_DEPTH: "0" }
  rules: [{ if: $CI_PIPELINE_SOURCE == "merge_request_event" }]
  script:
    - corepack enable  # pnpm and yarn. The image must also have the tools of the project commands.
    - node .mindforge/harness/bin/mf.mjs ci --base "origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
```

## 6. Smoke test

1. Check out a branch `task/CR-1`. Write `.mindforge/tasks/CR-1/state.md` from `core/templates/state.md`.
2. Ask the agent to change a product file. The G1 hook blocks it: no G1.
3. Ask the agent to run `git push origin main`. The G2 hook blocks it.

## Code host commands

Agents cannot answer interactive prompts. Keep `--yes` on `glab`.

```text
# GitLab (glab)
glab mr create --source-branch task/<TASK> --target-branch <target> --title "<TASK>: <title>" --description-file mr.md --yes
glab mr update <id> --description-file mr.md --yes
glab mr view <id> --comments

# GitHub (gh)
gh pr create --head task/<TASK> --base <target> --title "<TASK>: <title>" --body-file mr.md
gh pr edit <id> --body-file mr.md
gh pr view <id> --comments
```

Check the flags against the installed CLI version before the first use. `gh pr view --comments` may not show inline review comments.
