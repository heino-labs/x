<!-- Append this block to the project AGENTS.md. -->

## Mindforge Harness

For a task (a code like `CR-12`, or "run the harness on …"):

1. Read `.mindforge/harness/core/kernel.md`. Follow its load order (§5).
2. Run `node .mindforge/harness/bin/mf.mjs start <TASK>` before you read other harness files. It also resumes a task. Each result gives the next step with its `guide` and `context`, and `mf.mjs done <TASK> <step>` records it.

- The harness controls the process. This file and the other project rules still decide how to write code.
- Ask a person before any push, merge request, or MCP write tool (G2).
- After a compaction or in a new session, run `node .mindforge/harness/bin/mf.mjs status` and read `state.md` before the next action. The chat summary is not a source.
- Use `node .mindforge/harness/bin/mf.mjs` for the G1 approval, the gate check, and the scope check. Do not compute them by hand.

Without a task, a small change is an Op: one sentence, a few files, no floor path.

- Before the merge request, run `node .mindforge/harness/bin/mf.mjs route`. If the route is `task`, stop. Ask the person for a task code, then run `mf.mjs escalate <TASK>`. CI runs the same check.

### Code comments (default)

Use these rules only if the project rules say nothing about comments.

- Write a comment only for a fact that the code cannot show: a business rule, a constraint, or a workaround. Name its source. A wrong comment misleads an agent.
- Do not write step-by-step descriptions, change history, or old code. The commit message and git keep them.
- Write `TODO:` only with the missing work and its reason.
- If you change code, change or delete its comment in the same commit. Use the language of the file.
