---
id: ADAPTER-CODEX
kind: adapter
version: 0.5.0
status: draft
load: never-at-runtime
---

# Adapter: Codex CLI

## Files

| Project file | From | Purpose |
| --- | --- | --- |
| `AGENTS.md` block | `agents-md-snippet.md` | Points to the kernel. |
| `.codex/hooks.json` | `hooks.json` | G1, G2, session start, and human turn. |
| `.codex/rules/mindforge.rules` | `rules/` | Forbids a force-push, a push to a protected branch, and a merge. Prompts before a push or a merge request. |
| `.codex/config.toml` | `config.harness.toml` | Only with the Mindforge source: the MCP server and `approval_mode = "prompt"` for its write tools. |
| `.agents/skills/mindforge-task/` | `../generic/skills/` | The start skill. |
| `.codex/agents/mf-reviewer.toml` | `../claude/agents/` | The jobs `review` and `requirements` of `mf-reviewer`, as for Claude Code. |

Codex loads `.codex/` only if the project is trusted (`projects."<path>".trust_level = "trusted"` in `~/.codex/config.toml`). Codex runs a new hook only after a person trusts it with `/hooks`.

## Gates

- The harness sets no top-level key. `approval_policy`, `sandbox_mode`, and the network setting stay as the team set them. An install before 0.4.0 wrote them. Remove them if the team did not choose them.
- G1: the hook reads each file of an `apply_patch` call.
- G1 words: `UserPromptSubmit` runs `hooks/human-turn.mjs`, as for Claude Code.
- G2: a Codex hook cannot ask. It denies the hard cases. The rules and the MCP `approval_mode` ask for the rest.
- Secret files: the harness sets no block. A team can deny reads in a Codex permission profile, for example `"**/*.env" = "deny"`. Add a pattern for names such as `.env.local`. Profiles are in beta, and Codex does not use them together with `sandbox_mode`. Read the Codex page on permissions first. Not checked live.

## Limits

- Host review: not used. `codex review` takes a base branch, but the docs do not say that an agent in a session can start it in its own context (https://learn.chatgpt.com/docs/cli/reference). The step `review` uses `mf-reviewer`. If a live check of `codex review` passes, name it in `agents-md-snippet.md`.

## Vendor facts

The harness depends on these facts of Codex CLI. Before each release, check each row against its source and change the date. If a fact changed, fix the harness and add a test or a `doctor` check.

| Fact | Used by | Source | Checked |
| --- | --- | --- | --- |
| `PreToolUse` can deny (exit 2, or `permissionDecision: "deny"`). It cannot ask. | G1, G2 | https://learn.chatgpt.com/codex/hooks | Docs 2026-12-18. Not live |
| Codex loads `.codex/` only for a trusted project, and runs a new hook only after `/hooks`. | Install, `doctor` | Same | Docs 2026-12-18 |
| A `prefix_rule` with `forbidden` or `prompt` stops or asks. The rules are experimental. | G2 | Codex rules docs | `doctor` runs `codex execpolicy check` |
| `UserPromptSubmit` and `SessionStart` give the hook input that `normalizeInput` reads. | G1 words, session start | https://learn.chatgpt.com/codex/hooks | Not live |

After an install, run `mf.mjs doctor`. Then check one G1 block and one G2 block in a real session.
