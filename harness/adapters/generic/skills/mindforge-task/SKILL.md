---
name: mindforge-task
description: Run or resume one task through the Mindforge workflow, from the start to the review. Use when the user names a task code, gives a change request to deliver, or asks to resume a task.
---

# Mindforge task

1. Read `.mindforge/harness/core/kernel.md`. Follow its load order (§5): do not read other harness files first. If the user gave no task, ask for it.
2. Run `node .mindforge/harness/bin/mf.mjs start <TASK>`. It also resumes a task. Do each step by the `guide` and the `context` that `mf.mjs` gives, then run `mf.mjs done <TASK> <step>`.

Rules for this skill:

- Ask for G1 and G2 yourself. A sub-agent never asks.
- Run `node .mindforge/harness/bin/mf.mjs <command>` as one plain command from the project root.
