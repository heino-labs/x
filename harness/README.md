---
id: README
kind: meta
version: 0.15.0
status: active
load: never-at-runtime
---

# Mindforge Harness

The company workflow for AI coding tools: Claude Code, Codex CLI, and others. It runs on the machines of developers and testers. It needs no server.

- The tools plan, reason, split work, and run sub-agents. The harness does not do that again.
- The harness gives the order of the work, the gates, the evidence, and the triggers for each concern (lenses).
- The project keeps its own rules. The harness lists them and loads them by path and step.

| To | Read |
| --- | --- |
| Start with AI tools in the company | `ROLLOUT.md` |
| Install the harness in one project | `install.md` |
| Know why it is built this way | `ARCHITECTURE.md` §1.2 |
| Change a file of the harness | `SPEC.md` |

## Layers

| Layer | Folder | Owner |
| --- | --- | --- |
| 1 Core | `core/`: kernel, flows by role, profiles by project kind, task sources, lenses, templates | The company |
| 2 Packs | `packs/`: shared rules and skills by stack, role, or project kind | The company |
| 3 Project | `AGENTS.md`, `CLAUDE.md`, `rules/`, skills, and the manifest `.mindforge/project.json` | The project team |

`adapters/` connects the core to each tool. `hooks/` holds the shared hook scripts. `bin/` holds the CLI.

## Map

```text
harness/
├── core/
│   ├── kernel.md          rules for every role (loaded in each task)
│   ├── flows/             contract.md · dev.md
│   ├── profiles/          maintenance · migration · new
│   ├── sources/           prompt (default) · mindforge
│   ├── lenses/            README (router) · security · architecture · boundary · data-change · concurrency · load · design · integration · ui · stack
│   └── templates/         state · plan · change · finding · mr · decisions
├── core/contracts/        JSON schemas of the contracts (ARCHITECTURE §7)
├── core/workflows/        dev.json: the steps and gates of the dev flow as data
├── packs/                 README (format) · core (clarify, solution-design, plan-check, prove-check, unit-test)
├── hooks/                 g1-gate · g2-gate · session-start · human-turn · subagent-start · after-edit · lib · git/ (pre-commit, commit-msg, pre-push)
├── adapters/              claude · codex · copilot (agents and skills only) · generic
├── bin/                   mf.mjs (CLI, sync) · runtime.mjs (start, route, next, done, escalate, ci) · contracts.mjs (validator, resolver) · mf-install.mjs (install, upgrade, hooks, doctor)
├── tools/check.mjs        maintainer check of the text (not copied into projects)
├── tools/test-hooks.mjs   maintainer test of the gates in a temporary repository
├── ARCHITECTURE.md · SPEC.md · ROLLOUT.md · install.md · CHANGELOG.md · package.json
```

## Flow: dev

```text
start → plan: code map, clarify, risk, plan.md (High: proposal, specs, tasks, plan-check) → approve (G1)
→ build (done runs the project commands) → review (Medium or more) → accept, evidence (High or more) → deliver (G2 before each action)
steps and gates as data: core/workflows/dev.json
side flows: findings (WHAT questions) · resync (new baseline, moved target, review comments)
```

## In a project

```text
<repository>/
├── AGENTS.md                    a pointer block to the kernel (Codex)
├── .claude/ · .codex/ · .agents/ the files that each tool reads
└── .mindforge/
    ├── harness/                 a pinned copy of this folder (committed)
    ├── project.json             the registry: steps → skills, agents, rules, lenses, checks (committed)
    ├── custom/                  the project zone (committed). The harness does not write here.
    │   ├── skills/ agents/      project components. mf sync writes the tool copies
    │   ├── lenses/ context.md   project lenses and context
    │   └── memory/decisions.md  hard-to-reverse technical decisions
    └── tasks/<TASK>/            plan files (committed) · state.md, evidence/, mr.md, process.json, trail.jsonl (git-ignored)
```

## Status

Version 0.15.0. The gaps are in `ARCHITECTURE.md` §15.

| Gap | Effect | Plan |
| --- | --- | --- |
| The G1 hook covers file edit tools only | An edit through a shell command avoids it. | The git hooks and the code host protection stay the hard stop. |
| Codex hooks not checked live | `doctor` runs the hook scripts in Node only. | Check one G1 and one G2 block in a live session. |
| No hooks for Copilot | The adapter gives only the agents and the skills. Copilot CLI has a `preToolUse` hook that can deny a tool call, but the adapter does not register the gates yet. | Check the Copilot hook events in a live session, then register the hooks. |
| Flows `test` and `ba` not written | Only the dev role has a flow. | Write each one when a real project needs it (`core/flows/contract.md`). |
