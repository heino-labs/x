---
name: plan-check
description: Check a task plan for gaps, vague words, and conflicts before G1. Read-only. Use at the end of the step plan for risk High or Critical, and after each plan change.
---

# Plan check


Do not edit a file. Report the findings. The main session fixes them.

Read `plan.md`, and `proposal.md`, `specs/`, `design.md`, `tasks.md` if they exist, the project rules, and `.mindforge/custom/memory/decisions.md`.

| Kind | Look for |
| --- | --- |
| Coverage | A requirement or a scenario without a task or without a test row. A task without a requirement and without `tech:`. |
| Vague | A word without a number: fast, many, secure, robust, easy. A placeholder: TODO, ???, `<...>`. |
| Conflict | A task or a decision against a project rule, `decisions.md`, a scenario, or another decision. Two names for one thing. |
| Scope | Work outside `proposal.md` §What changes. A task file outside §Approved files. |
| Order | A task before a task that it needs. A group of one layer, or of tests or docs only. |
| Lens | A selected lens without a row in §Decisions, or without a test. |
| Design | New code that repeats code that exists (`file:line`). An abstraction without a reason of `solution-design` step 5. An extend without proof. A dependency from shared code to a feature. |

Severity:

- CRITICAL: a conflict with a project rule, or a requirement without a task.
- HIGH: another conflict, a vague point about security, data, or money, a scenario without a test, or work outside the scope.
- MEDIUM: two names for one thing, a wrong order.
- LOW: wording.

Report one table: ID, kind, severity, `file:line`, finding, fix. 30 rows or fewer. Then give the counts.
