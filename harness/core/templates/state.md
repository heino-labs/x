---
id: TPL-STATE
kind: template
artifact: .mindforge/tasks/<TASK>/state.md
written_in: every step
version: 1.0.0
status: active
---

# State — <TASK>

<!-- Local file. Git ignores it. Only the main session writes it. The plan is in plan.md. -->

## Header

| Key | Value |
| --- | --- |
| task | <TASK> |
| role | dev |
| source | prompt \| mindforge \| <other> |
| baseline | <DOC@v3 · sha256 of request.md · chat <ISO>> |
| mode | NEW \| REWORK \| RESUME \| RESYNC \| FEEDBACK |
| branch | <the task branch> |
| target | <target branch> |
| risk | Low \| Medium \| High \| Critical |
| lenses | <lens (signal)>, security, … |
| stage | <written by `mf.mjs done` and `return`> |
| g1 | <written by `mf.mjs approve`> |

## Rules

<!-- Only a conflict between two rules, and the answer of the person. -->

| File | Scope | Status |
| --- | --- | --- |

## Findings

| ID | Kind | Location | Status | Blocked steps |
| --- | --- | --- | --- | --- |

## Stops

| Time | Step | Cause | Options |
| --- | --- | --- | --- |
