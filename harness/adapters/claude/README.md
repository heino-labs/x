---
id: ADAPTER-CLAUDE
kind: adapter
version: 0.5.1
status: active
load: never-at-runtime
---

# Adapter: Claude Code

## Files

| Project file | From | Purpose |
| --- | --- | --- |
| `.claude/rules/mindforge-harness.md` | `claude-rules.md` | Points to the kernel. Claude Code loads it in each session, as `CLAUDE.md`. The harness owns the whole file, so the `CLAUDE.md` of the team stays as it is, also if a tool of the team writes it. An upgrade removes the old block from `CLAUDE.md`. |
| `.claude/settings.json` | `settings.harness.json` | The hooks and the permission rules. The keys of the team stay. |
| `.mcp.json` | `mcp.harness.json` | Only with the Mindforge source. The token stays in an environment variable. |
| `.claude/skills/mindforge-task/` | `../generic/skills/` | The start command `/mindforge-task`. |
| `.claude/agents/mf-reviewer.md` | `agents/` | Runs the job of the brief: `review` (Medium or more), or `requirements` (`accept`, High or more). |

## Gates

- G1: `PreToolUse` on `Edit|MultiEdit|Write|NotebookEdit` runs `hooks/g1-gate.mjs`. An edit through a shell command avoids it. The git hooks and the code host stay the hard stop.
- G2: `PreToolUse` on `Bash|mcp__.*|Skill` runs `hooks/g2-gate.mjs`. On `Skill` it only records the skill in the trail. It returns `ask` for a push or a write, and exit 2 for a force-push or a protected branch. It also exits 2 for a git command that skips the git hooks: `--no-verify`, `commit -n`, or `core.hooksPath`. The `deny` permission rules repeat the main cases, so they hold if the hook fails.
- Secret files: the `Read` deny rules cover the file tools and the shell commands that Claude Code recognizes, such as `cat`. They do not cover a script or `echo $(cat .env)`. For a stronger limit, turn on the sandbox and list the files in `sandbox.credentials`. The sandbox has no built-in list of secrets, and it does not run on native Windows.
- G1 words: `UserPromptSubmit` runs `hooks/human-turn.mjs`. It keeps the last message of the person for the task of the branch. `mf.mjs approve` writes G1 only if that full message is `approve` or `duyệt`, with or without `<TASK>`. The message must also be newer than `plan.md` and each plan file.
- Sub-agents: `SubagentStart` runs `hooks/subagent-start.mjs`. It gives each sub-agent the task code and its limits. It gives no lens text, so a review keeps its own method. The context of `SessionStart` does not reach a sub-agent.
- After edit: `PostToolUse` runs `hooks/after-edit.mjs`. It does nothing if the manifest has no `on_edit` command.

## Review

- The step `review` runs `mf-reviewer` with the job `review` (`core/flows/dev.md` §review). `mf.mjs next` decides if it runs: Medium risk or more, or a floor path. The full code review runs on the merge request.
- The skill `code-review` runs only if the person asks for it. In a terminal session, it runs as a background sub-agent with its own context. It takes a Git range. Without `--fix` or `--comment`, it does not edit or post.
- `security-review` is not used: security belongs to the build.

## Vendor facts

The harness depends on these facts of Claude Code. Before each release, check each row against its source and change the date. If a fact changed, fix the harness and add a test or a `doctor` check. Sources are pages of https://code.claude.com/docs/en/.

| Fact | Used by | Source | Checked |
| --- | --- | --- | --- |
| `PreToolUse` exit 2 blocks the call. The agent gets stderr. | G1, G2 | `hooks` | Docs 2026-12-18. Live: G1, G2 |
| A hook that fails lets the call go ahead, unless it has `"onFailure": "block"`. That needs version 2.1.295 or later. | G1, G2, `doctor` | `hooks` | Docs 2026-12-18 |
| `permissionDecision: "ask"` of a hook asks the person. | G2 | `hooks` | Docs 2026-12-18. Live |
| An `ask` rule asks also in `bypassPermissions` and auto mode. Deny comes before ask, and ask before allow. | `settings.json` rules | `permissions` | Docs 2026-12-18 |
| A Bash rule matches only the text of the command, so another spelling avoids it. | G2 hook | `permissions` | Docs 2026-12-18 |
| `SessionStart` gives `additionalContext`. Its `source` is `compact` after a compaction. | Session start | `hooks` | Docs 2026-12-18. Live |
| `SubagentStart` gives `additionalContext` to the sub-agent. | Sub-agent start | `hooks` | Docs 2026-12-18. Not live |
| The input of the `Skill` tool has the field `skill`. | Skill trail (G2 hook) | Tool schema of 2.1.352 | 2026-12-18. The matcher is not checked live |
| `code-review` takes a Git range. Without `--fix` or `--comment`, it does not edit or post. | Review when the person asks | `code-review-local` | Docs 2026-11-30. Not live |

## Features not used, and why

Checked against the Claude Code docs on 2026-11-26.

| Feature | Why not | What the harness does instead |
| --- | --- | --- |
| Plan mode for G1 | The plan goes to a file that the tool chooses, not to `plan.md`. Two plans drift. | G1 in the chat. Plan mode can show the summary if `plan.md` stays the source. |
| Agent teams (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`) | Experimental. A teammate shares context with the author, so the review loses its fresh context (C-07). | Run the skill `code-review`. |
| Auto memory | It keeps project facts on one machine, without a source. | The snippet keeps task facts in the task files. |
| Session task list | It lives only in the session. | `plan.md` stays the source. The task list can mirror it. |
| Advisor as the reviewer | The advisor reads the whole session, also the reasoning of the author. The review loses its fresh context (C-07). | The advisor does not replace `code-review` or `mf-reviewer`. |
