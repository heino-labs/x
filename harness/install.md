---
id: INSTALL
kind: meta
version: 0.6.0
status: active
load: never-at-runtime
---

# Install

For the first project of a company, read `ROLLOUT.md` §1 and §2 first.

## 1. Get the harness

Each release is a git tag `harness-v<version>` in the repository that holds `harness/`. The tag commit holds only the harness folder (`tools/release.sh`). Node 18 or later.

```bash
# H = the git URL of that repository and the tag, for example:
H="git+https://github.com/heino-labs/x.git#harness-v0.15.0"
# H="git+https://gitlab.example.local/<group>/x.git#harness-v0.15.0"   (a self-hosted GitLab)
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

A shared skill can help inside a step, but it does not bring its own steps. Do not install a skill that has its own plan, approval, review, or branch process, such as `writing-plans`. `doctor` warns about the known ones.

## 4. Upgrade

One person in each project does this on a new branch:

```bash
node .mindforge/harness/bin/mf.mjs upgrade
```

The command gets the newest release, replaces `.mindforge/harness`, refreshes the tool files, and runs `doctor`. It keeps `custom/` and your values in the manifest. `--dry-run` shows the changes and writes nothing.

Then commit the changes and merge them through a merge request. The other developers only run `git pull`.

- The release comes from `repository` in `.mindforge/harness/package.json`. For another Git server, give `--from <git URL>`.
- A copy that does not have this command yet, or a fixed version: `npx --yes "$H" upgrade`, where `H` names the tag (§1). Then run `doctor`.

### 4a. Optional: weekly upgrade in CI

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

## 5. Set up the checks of the project

The TL or SA does this once for each project and commits it. The project owns its commands. The harness only calls them and adds its own rules.

There are two kinds of hooks, and neither protects a branch:

| Layer | It acts on | What it does | Can it be skipped? |
| --- | --- | --- | --- |
| AI hooks (`.claude/settings.json`, `.codex/`) | Only the agent, before it edits a file or runs a command | Block an edit without an approved plan. Ask a person before a push or a merge request. | They do not see a person who works by hand, or a tool without hooks (Copilot). |
| Git hooks (`.githooks/`) | Each `git commit` and `git push` on this machine, of a person or an agent | Find an error early | Yes, with `--no-verify`, or a clone that did not set them up |
| CI and the code host | Each merge request | Stop the merge | Only by a person with the bypass right, after Step 4 |

What runs where:

| Check | Commit (Git hook) | Push (Git hook) | Merge request into `develop` (CI) | Merge request into `main` (CI) |
| --- | --- | --- | --- | --- |
| Secret scan | Yes, harness | — | Yes, `secrets` | Yes, `secrets` |
| Format, lint | — | Yes, `make check` | Yes, `check` | Yes, `check` |
| Unit tests | — | Yes, `make test` | No | No |
| Harness rules | Plan and approved files, on a task branch | No push to a protected branch | Yes, `mindforge-policy` | No |

- An agent also runs `build`, `typecheck`, `lint`, and `test` of `project.json` before it can report a Task as built.
- If the machine has [gitleaks](https://github.com/gitleaks/gitleaks), the commit hook runs it too. Without it, the hook finds only common secrets. Install it on each machine if you can. For a false match, add its fingerprint to `.gitleaksignore`.
- CI does not run on a push without a merge request. A CI scan there finds a secret only after it left the machine, so the commit hook is the early check. If a secret is on the code host, change the secret. To delete the line is not sufficient.
- The project decides when E2E runs: by hand, at night, or before a release. If the unit tests are light, add them to the CI file.

### Step 1: the commands

Use the tools of the project: `make`, `npm`, `mvnw`. A command that is not there does not run.

```json
"commands": { "lint": "make check", "test": "make test" }
```

A build that passes does not show that the app works. To run the app before the step `build` is done, add a check, and bind it to the step:

```json
"checks": { "e2e": "timeout 600 npm run e2e" },
"slots": { "build": { "checks": ["e2e"] } }
```

- `mf.mjs done <TASK> build` runs it after the commands. A failed check stops the step, and the trail keeps its exit code.
- The command sets its own time limit. The harness does not choose the test tool or the browser.
- Run E2E as a test command, not through a browser MCP server. The tools of such a server stay in the context of each session.
- The command keeps its own reports, for example in `.mindforge/tasks/{TASK}/evidence/`.

### Step 2: the Git push hook

```bash
mkdir -p .githooks
printf '#!/bin/sh\nset -e\nmake check\nmake test\n' > .githooks/pre-push && chmod +x .githooks/pre-push
git config core.hooksPath .githooks            # each clone runs this line once
git add .githooks                              # the harness changes only a hook folder that Git tracks
node .mindforge/harness/bin/mf.mjs hooks       # adds the harness block. Then commit .githooks/
```

A project that already has a hook folder adds its two commands to its own `pre-push`.

### Step 3: the CI file

Change the image, the commands, and `develop` to those of the project.

```yaml
# GitLab: .gitlab-ci.yml. Nothing runs before there is a merge request.
.mr:
  variables: { GIT_DEPTH: "0" }
  rules: [{ if: $CI_PIPELINE_SOURCE == "merge_request_event" }]

check:
  extends: .mr
  image: <image with the tools of the project>
  script: [make check]

secrets:
  extends: .mr
  image: { name: "ghcr.io/gitleaks/gitleaks:v8.30.1", entrypoint: [""] }
  script: [gitleaks git --redact --log-opts="origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME..HEAD"]

# Only into develop. A merge request from develop to main holds many tasks, and they are checked already.
mindforge-policy:
  extends: .mr
  image: node:20
  rules: [{ if: $CI_PIPELINE_SOURCE == "merge_request_event" && $CI_MERGE_REQUEST_TARGET_BRANCH_NAME == "develop" }]
  script:
    - trusted=$(mktemp -d)
    - git archive origin/develop .mindforge/harness | tar -x -C "$trusted"
    - node "$trusted/.mindforge/harness/bin/mf.mjs" ci --base origin/develop --only policy
```

```yaml
# GitHub: .github/workflows/mindforge.yml. Add the light checks of the project as other jobs.
name: Mindforge
on: { pull_request: { branches: [develop] } }
permissions: { contents: read }
jobs:
  mindforge-policy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { ref: "${{ github.event.pull_request.head.sha }}", fetch-depth: 0, persist-credentials: false }
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: |
          trusted=$(mktemp -d)
          git archive origin/develop .mindforge/harness | tar -x -C "$trusted"
          node "$trusted/.mindforge/harness/bin/mf.mjs" ci --base origin/develop --only policy
```

The first merge request, which installs the harness, has no harness on the target. Merge it before you make the job required.

### Step 4: the settings of the code host

Without these settings, a green or red job stops nothing, and a person can push to `develop`:

| Setting | GitHub | GitLab |
| --- | --- | --- |
| No direct push, and a review | A ruleset: require a pull request and one approval | Protect the target branch. Allowed to push: no one. Allowed to merge: maintainers. |
| The jobs must pass | Required status checks, with GitHub Actions as the source | Pipelines must succeed. Skipped pipelines are not successful. |
| No merge on an old result | Require branches to be up to date | Semi-linear history or fast-forward, with "Enable automatic rebase prior to merge" off |
| An owner approves a change of the rules | Require review from code owners | Code owner approval (Premium) |

```text
# CODEOWNERS
/.mindforge/harness/       @<owners>
/.mindforge/project.json   @<owners>
/.github/                  @<owners>
/.gitlab/                  @<owners>
/.gitlab-ci.yml            @<owners>
/CODEOWNERS                @<owners>
```

### What a green merge request does not prove

- **That the unit tests ran**, if they are not in the CI file. A result from the machine of the developer is not independent proof. For a change of money, rights, or data, the reviewer checks out the newest commit of the merge request and runs the tests. A result for an older commit does not count.
- **That a person approved the plan.** A developer can write a `Plan:` trailer by hand. The review of the merge request is the approval that counts.
- **That the CI file is honest.** The code host runs the CI file of the merge request. Thus a merge request can replace a job with `echo ok`. The code owner stops it. Without code owner approval (GitLab Free), keep the CI file in another project: `<file>@<group>/<project>` in the CI/CD settings. Give no secret to these jobs.
- The harness does not follow an `include`. Give an owner to each CI file outside the folders above.

Urgent hotfix: open a merge request. If `mindforge-policy` fails and the fix cannot wait, a person with the bypass right of the code host merges it. A `Hotfix:` line in a commit gives no right.

## 6. Smoke test

1. Check out a branch `task/CR-1`. Write `.mindforge/tasks/CR-1/state.md` from `core/templates/state.md`.
2. Ask the agent to change a product file. The G1 hook blocks it: no G1.
3. Ask the agent to run `git push origin main`. The G2 hook blocks it.

Then test the code host with real merge requests. The tests of the harness do not prove these settings. Close each merge request after the test.

1. Push to `develop` with `git push --no-verify`. The code host refuses it.
2. Push a lint error to a work branch with `--no-verify`, and open a merge request. The push works. The merge is blocked, because `check` is red.
3. Replace the script of `mindforge-policy` with `echo ok`, then delete the job. Both times the merge waits for a code owner. With the CI file outside the project, the change has no effect.
4. Open a merge request with green jobs, then merge a different one. The first cannot merge until its jobs run again on the new target.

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
