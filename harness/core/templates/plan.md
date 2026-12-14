---
id: TPL-PLAN
kind: template
artifact: .mindforge/tasks/<TASK>/plan.md
written_in: plan, approve
version: 1.0.0
status: active
---

# Plan — <TASK>

<!-- G1 approves this file. The hash ignores checkboxes. Write for a person who has not opened the code. Keep it short. -->

## Goal

- Builds: <what the user gets, in business words>
- Out of scope: <what the spec asks and you leave out, with the reason \| none>

## Questions

<!-- Only `critical` HOW items. WHAT items go to a finding. Write the answer of the person with the exact words. If G1 comes with an `open` answer, the proposal holds. -->

| ID | Question | Options | Proposal | Answer |
| --- | --- | --- | --- | --- |
| Q1 | <question> | A) <…> B) <…> | A — <reason> | <exact words \| open> |

## Decisions

<!-- Widest effect first. Name a lens only if it shapes the decision. A lens that the project requires for a path must be here (L-11). `assumed` marks a reversible choice. -->

| Point | Lens | Chosen | Reason | Rejected (why) |
| --- | --- | --- | --- | --- |
| P1 | <lens, lens> | <option \| none> | <reason, evidence> | <only if more options are valid> |

## Impact

<!-- Only the rows that apply. If the risk is Low, only Q1. Q1 Code: callers, consumers, generated files. Q2 Data: schemas, migrations, stored data, caches. Q3 Interfaces: APIs, messages, files, and their consumers. Q4 Tests: the tests that cover it, the tests that break by intent. Q5 Docs. Q6 Release: order, rollback, irreversible effect, the signal of a failure. -->

| # | Answer | Evidence |
| --- | --- | --- |
| Q1 Code | <…> | <file:line> |

## Checks

<!-- New behavior: a failing test first. Changed behavior: change the test, see it fail. Defect: a test that shows it. Refactor: the tests pass before and after. Test logic with a condition, money, security, parsing, or a data write, not a trivial change. -->

- Tests to add: <scenario — level> \| none (`testing.new_tests` is <value>)
- Commands: <the commands of the manifest that prove it>

## Deferred

| Item | Reason |
| --- | --- |

## Approved files

<!-- One `<repo>/<path>` for each line: a file, a folder, or a glob. <repo> is a name from `repositories`. Include tests, migrations, and lock files. -->

- <repo>/<path>
