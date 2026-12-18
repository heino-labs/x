<!-- The install writes this file to .claude/rules/. An upgrade replaces it. Do not edit it in a project. -->
<!-- It is a pointer, not an @import, so sessions without a task do not load the harness. -->

## Mindforge Harness

For a task (a code like `CR-12`, or "run the harness on …"), follow the harness:

- Read `.mindforge/harness/core/kernel.md`. Follow its load order (§5). The K and C codes below apply only here.
- Start: `/mindforge-task CR-12`, or say "Run the harness on CR-12". Resume: "Resume CR-12".
- During the task, do not save task facts or decisions to your own memory. They go to the task files.
- The step `review` uses `mf-reviewer`. If the person asks for a code review, run the skill `code-review` once with the range `<start>..<head>`, without `--fix` or `--comment`. The start is the merge base, or the end of a checked one-command commit.
- In a task, commit on `task/<TASK>` after each green step. Do not ask. Only G1 and actions that leave the machine need the person.
- The harness controls the process. This file and the other project rules still decide how to write code.

Without a task, a small change is an Op: one sentence, a few files, no floor path.

- Before the merge request, run `node .mindforge/harness/bin/mf.mjs route`. If the route is `task`, stop. Ask the person for a task code, then run `mf.mjs escalate <TASK>`. CI runs the same check.

### Code comments (default)

Use these rules only if the project rules say nothing about comments.

- Write a comment only for a fact that the code cannot show: a business rule, a constraint, or a workaround. Name its source. A wrong comment misleads an agent.
- Do not write step-by-step descriptions, change history, or old code. The commit message and git keep them.
- Write `TODO:` only with the missing work and its reason.
- If you change code, change or delete its comment in the same commit. Use the language of the file.
