---
id: TPL-CHANGE
kind: template
artifact: proposal.md, specs/<capability>/spec.md, design.md, tasks.md (in .mindforge/tasks/<TASK>/)
written_in: plan (risk High or Critical)
version: 0.4.0
status: active
---

# The change files of a task

<!-- The format follows OpenSpec. The files stay in the task folder. G1 binds them with plan.md. The scope limits are in plan.md §Goal only. -->

## proposal.md

```markdown
## Why
<2 sentences: the problem and for whom>
Crux: <the point that sends the solution the wrong way if it is wrong>

## What changes
- <behavior>

Capabilities: <capability> (new | changed)
```

## specs/<capability>/spec.md

```markdown
## ADDED Requirements        <!-- or MODIFIED, REMOVED. MODIFIED copies the full old requirement, then changes it. -->

### Requirement: <name>
The system SHALL <behavior>. Source: <spec reference | plan.md Q<n>>

#### Scenario: <name>
- WHEN <condition>
- THEN <expected result>
```

## design.md

Only if dev §design step 5 applies: Context (`file:line`) · Detail of a `plan.md` §Decisions row, under its ID · Risks and mitigation · Rollback.
The detail is an algorithm, a data shape, or steps. Do not repeat the chosen option, the reason, or the rejected option.

## tasks.md

```markdown
## 1. <group>
- [ ] 1.1 <action> — files: <paths> — for: <scenario | tech: reason> — check: <test or command>
```

A group is one slice that works end to end: its data, logic, and interface, and a check that shows it. Do not group by layer.
