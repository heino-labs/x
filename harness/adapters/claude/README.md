---
id: ADAPTER-CLAUDE
kind: adapter
version: 0.5.0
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
| `.claude/agents/mf-reviewer.md` | `agents/` | Checks if each requirement is done (`accept`). It is not a code review. |

## Gates

- G1: `PreToolUse` on `Edit|MultiEdit|Write|NotebookEdit` runs `hooks/g1-gate.mjs`. An edit through a shell command avoids it. The git hooks and the code host stay the hard stop.
- G2: `PreToolUse` on `Bash|mcp__.*` runs `hooks/g2-gate.mjs`. It returns `ask` for a push or a write, and exit 2 for a force-push or a protected branch. The `deny` permission rules repeat the main cases, so they hold if the hook fails.
- Secret files: the `Read` deny rules cover the file tools and the shell commands that Claude Code recognizes, such as `cat`. They do not cover a script or `echo $(cat .env)`. For a stronger limit, turn on the sandbox and list the files in `sandbox.credentials`. The sandbox has no built-in list of secrets, and it does not run on native Windows.
- G1 words: `UserPromptSubmit` runs `hooks/human-turn.mjs`. It keeps the last message of the person for the task of the branch. `mf.mjs approve` writes G1 only if that full message is `approve` or `duyệt`, with or without `<TASK>`, and it is newer than `plan.md` and each plan file.
- Sub-agents: `SubagentStart` runs `hooks/subagent-start.mjs`. It gives each sub-agent the task code and its limits. It gives no lens text, so a review keeps its own method. The context of `SessionStart` does not reach a sub-agent.
- After edit: `PostToolUse` runs `hooks/after-edit.mjs`. It does nothing if the manifest has no `on_edit` command.

## Review

Checked against the Claude Code docs on 2026-11-30 (https://code.claude.com/docs/en/code-review-local). Not checked live in a task.

- `code-review` is the only code review. `review` runs it only for High or Critical risk, or if the person asks. In a terminal session, it runs as a background sub-agent with its own context. Claude can start it, and it takes a Git range. Without `--fix` or `--comment`, it does not edit or post.
- If `code-review` is off or fails, use one sub-agent or a new session. Do not run both.
- `mf-reviewer` checks only the requirements. `security-review` is not used: security belongs to the build.

## Features not used, and why

Checked against the Claude Code docs on 2026-11-26.

| Feature | Why not | What the harness does instead |
| --- | --- | --- |
| Plan mode for G1 | The plan goes to a file that the tool chooses, not to `plan.md`. Two plans drift. | G1 in the chat. Plan mode can show the summary if `plan.md` stays the source. |
| Agent teams (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`) | Experimental. A teammate shares context with the author, so the review loses its fresh context (C-07). | Run the skill `code-review`. |
| Auto memory | It keeps project facts on one machine, without a source. | The snippet keeps task facts in the task files. |
| Session task list | It lives only in the session. | `plan.md` stays the source. The task list can mirror it. |
| Advisor as the reviewer | The advisor reads the whole session, also the reasoning of the author. The review loses its fresh context (C-07). | The advisor does not replace `code-review` or `mf-reviewer`. |
