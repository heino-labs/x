---
id: TPL-MR
kind: template
artifact: merge request description (draft in .mindforge/tasks/<TASK>/mr.md)
written_in: evidence, deliver
version: 0.8.0
status: active
---

# <TASK>: <short title>

<!-- Risk Low or Medium: write only §Short. Risk High or Critical: write the full form below it. -->

## Short

- Builds: <…> · Risk: <level> · Rollback: <step>
- Decided: <point — choice — reason> \| none
- Checks: <command — exit code, from the trail> · Review: <n> findings, fixed <list> \| none
- Deferred: <file:line — defect> \| none
- Proposals: <lesson — check or rule — target> \| none

<!-- The full form starts here. -->

<!-- The durable record of the task. Remove secrets. Write in the manifest language. Keep codes and commands as they are. -->

## Task

- Task: <TASK> · Baseline: <baseline> · Mode: <NEW \| REWORK>
- Source: <link or "prompt">

## Summary

- Builds: <…>
- Touches: <…>
- Risk: <level> — <reason> · Rollback: <step>

## Decisions

<!-- Only a decision that changes behavior, data, or an interface, or that is hard to reverse. Do not copy the table of plan.md. -->

- <point>: <chosen> — <reason> — breaks when <fact or number>

## Traceability

| Reference | Code | Test | Status |
| --- | --- | --- | --- |
| <reference> | <file:line> | <T1> | DONE \| PARTIAL \| NOT_DONE \| UNPROVEN \| DEFERRED |

## Evidence

<!-- The exit codes of the trail. Git ignores it, so name each check here. -->

- Verdict: <READY \| NOT READY>
- Passed: <check names> · Coverage: <n>% against <floor>
- Failed or NOT RUN: <check — exit or reason> \| none
- Pre-existing failures: <check> \| none
- Review: <head SHA> · <n> findings · fixed: <list> · open: <list with the reason> \| none

## Deviations

- <item — reason>
- Shortcuts: <file:line — limit — when to upgrade> \| none

## Deferred

<!-- Defects that were there before this task, found in `review`. Do not fix them in this task. -->

- <file:line — defect> \| none

## Proposals

<!-- Changes to the project rules, the manifest, or the harness that this task showed (K-20, `deliver`). The person ticks each line to keep. After the merge, one commit applies the ticked lines. -->

- [ ] <source: comment link or file:line> → <rule line, or check command> → <target: AGENTS.md, <dir>/rules/…, or `checks`> \| none

## Not checked

- <what did not run, and the risk>

## Approvals

- G1: <the g1 line of state.md>
